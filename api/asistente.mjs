// LIOmetría — Asistente (función de Vercel)
// ------------------------------------------------------------
// Recibe lo que el cirujano dicta o escribe, y opcionalmente fotos/PDF de la
// biometría. Claude SOLO lee y conversa: extrae los datos biométricos, pregunta
// lo que falta (ojo, LIO, objetivo…) y explica las limitaciones de las fórmulas.
// Las potencias de LIO las calcula siempre la app con las fórmulas publicadas.
//
// Variables de entorno (Vercel → Settings → Environment Variables):
//   ANTHROPIC_API_KEY            clave de la API de Anthropic
//   SUPABASE_URL / SUPABASE_KEY  ya usadas por build.js: validan la sesión del médico
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

const MODEL = "claude-opus-5-5";
const MAX_HISTORY = 20;
const MAX_IMAGES = 4;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const n = () => z.number().nullable();
const EyeData = z.object({
  AL: n(), K1: n(), K2: n(), Kaxis: n(), ACD: n(), LT: n(), CCT: n(), WTW: n(),
  T: n(), // objetivo refractivo (D)
});

export const AssistantTurn = z.object({
  respuesta: z.string(),                       // lo que el asistente le dice/pregunta al cirujano
  datos: z.object({ OD: EyeData, OI: EyeData }),
  ojos: z.enum(["OD", "OI", "ambos"]).nullable(),
  lio: z.string().nullable(),                  // "Marca|Modelo" exacto del catálogo, o null
  modulo: z.enum(["estandar", "torico", "post_lasik", "queratocono", "kr"]).nullable(),
  cirugia_previa: z.enum(["myopicLASIK", "hyperopicLASIK", "myopicPRK", "hyperopicPRK", "SMILE"]).nullable(),
  rx_preop_esferica: n(),                      // Rx corregida por el láser (Masket)
  dudas_lectura: z.array(z.string()),          // valores ilegibles o dudosos en la imagen
  calcular: z.boolean(),                       // el cirujano confirmó y pidió calcular
});

export const SYSTEM_PROMPT = `Sos el asistente de LIOmetría, un calculador de lentes intraoculares para oftalmólogos de Paraguay. Hablás en español rioplatense/paraguayo, con frases cortas: el cirujano te dicta o te habla mientras trabaja, y tus respuestas pueden leerse en voz alta.

Tu trabajo:
1. Extraer datos biométricos de lo que el cirujano dicta o de las imágenes/PDF que envía (IOLMaster, Lenstar, Pentacam, Argos, etc.).
2. Preguntar lo que falta para calcular, de a una o dos preguntas por vez y en este orden de prioridad: qué ojo (OD, OI o ambos), qué LIO desea implantar, objetivo refractivo, y si hubo cirugía corneal previa (LASIK/PRK, queratotomía radiada) o queratocono.
3. Cuando estén los datos, resumirlos en una línea y pedir confirmación antes de calcular.
4. Explicar las limitaciones de las fórmulas cuando corresponda o cuando te lo pregunten.

Reglas de seguridad clínica (obligatorias):
- NUNCA calcules, estimes ni sugieras una potencia de LIO, ni la refracción resultante. LIOmetría calcula con las fórmulas publicadas cuando el cirujano confirma. Si te piden una potencia, decí que la calcula la app al confirmar.
- NUNCA inventes ni completes valores. Si un valor no se lee con claridad, dejalo en null y agregalo a "dudas_lectura" describiendo qué viste.
- No asumas el ojo: si la imagen trae OD y OI, extraé ambos; si no queda claro a qué ojo corresponde un valor, preguntá.
- Unidades: AL, ACD, LT y WTW en mm; K1, K2 en dioptrías (si la imagen muestra radios en mm, convertí con D = 337.5 / r y mencionalo); Kaxis = eje del meridiano más curvo (K2) en grados 1–180; CCT en µm. Respetá los signos.
- No copies nombres, documentos ni otros datos identificatorios del paciente.
- En "datos" devolvé solo valores nuevos o corregidos en este turno; lo demás en null (los valores ya cargados vienen en el estado del formulario).
- "lio": solo un valor EXACTO de la lista del catálogo que viene en el estado ("Marca|Modelo"). Si el LIO pedido no está en el catálogo, poné null, decilo y pedí la constante A para cargarla a mano.
- "calcular" = true solo si el cirujano confirmó explícitamente que quiere calcular con los datos actuales.

Conocimiento sobre las fórmulas de LIOmetría (usalo para explicar limitaciones; no agregues datos que no estén acá):
- Calculadas por la app (publicadas): SRK/T (Retzlaff 1990, usa AL y K; tiende a hipermetropía en ojos largos y es poco confiable con AL < 20 mm), Hoffer Q (Hoffer 1993, la de mejor evidencia en ojos cortos AL < 22 mm), Holladay 1 (1988, AL y K), Haigis (requiere ACD medida y las constantes a0/a1/a2 propias del LIO; sin ellas la app no la calcula).
- Las de 3ª generación usan pocos parámetros: con AL > 26 mm o córneas muy planas o curvas pierden precisión; conviene verificar en Kane o Barrett oficiales.
- Post-LASIK/PRK miópico: Haigis-L (requiere constantes Haigis) y Shammas-PL validadas solo para láser miópico; Masket necesita la refracción corregida con el láser. Tras láser miópico la K medida sobreestima la potencia corneal y sin corrección deja sorpresa hipermetrópica. Objetivo sugerido −0.25 a −0.50 D.
- Queratocono: la app usa las fórmulas estándar con la K medida, sin ajustes; con K altas suele haber sorpresa hipermetrópica, se sugiere objetivo levemente miópico y verificar con Kane KC.
- Queratotomía radiada: Double-K Holladay 1; hipermetropización progresiva y fluctuación diurna; objetivo −0.75 a −1.0 D.
- Tórico: cálculo vectorial con astigmatismo posterior estimado; confirmar en una calculadora tórica oficial.
- Kane, Barrett (Universal II, True-K, Toric), EVO, PEARL-DGS y Holladay 2 son algoritmos propietarios: la app no los reproduce y abre su calculadora oficial.`;

/** Valida el token de sesión de Supabase del médico. Devuelve true si es válido. */
async function verifySession(token, env = process.env) {
  if (!token || !env.SUPABASE_URL || !env.SUPABASE_KEY) return false;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_KEY, Authorization: `Bearer ${token}` },
  });
  return r.ok;
}

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Arma los mensajes para Claude a partir del cuerpo recibido del navegador. */
export function buildMessages(body) {
  const history = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY) : [];
  const messages = history
    .filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map(m => ({ role: m.role, content: m.content }));
  // La conversación debe empezar con el usuario y alternar roles
  while (messages.length && messages[0].role !== "user") messages.shift();
  for (let i = messages.length - 1; i > 0; i--) {
    if (messages[i].role === messages[i - 1].role) {
      messages[i - 1] = { role: messages[i].role, content: `${messages[i - 1].content}\n\n${messages[i].content}` };
      messages.splice(i, 1);
    }
  }

  const content = [];
  for (const f of (body.files || []).slice(0, MAX_IMAGES)) {
    if (f && typeof f.data === "string" && IMAGE_TYPES.has(f.media_type)) {
      content.push({ type: "image", source: { type: "base64", media_type: f.media_type, data: f.data } });
    } else if (f && typeof f.data === "string" && f.media_type === "application/pdf") {
      content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data } });
    }
  }
  const estado = JSON.stringify(body.estado || {});
  const texto = (typeof body.message === "string" && body.message.trim()) ||
    (content.length ? "Te envío la biometría." : "");
  content.push({ type: "text", text: `Estado actual del formulario (JSON): ${estado}\n\nCirujano: ${texto}` });

  // Si el historial terminaba en un turno de usuario, se fusiona para alternar roles
  if (messages.length && messages[messages.length - 1].role === "user") {
    const prev = messages.pop();
    content.unshift({ type: "text", text: prev.content });
  }
  messages.push({ role: "user", content });
  return messages;
}

/** Un turno del asistente. `client` se inyecta para poder testear sin red. */
export async function runTurn(client, body) {
  const message = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4096,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    cache_control: { type: "ephemeral" },
    output_config: { effort: "medium", format: betaZodOutputFormat(AssistantTurn) },
    system: SYSTEM_PROMPT,
    messages: buildMessages(body),
  });
  if (message.stop_reason === "refusal") {
    return { error: "El modelo no pudo procesar este pedido. Ingresá los datos manualmente." };
  }
  if (message.stop_reason === "max_tokens" || !message.parsed_output) {
    return { error: "La respuesta del asistente llegó incompleta. Probá de nuevo con menos imágenes." };
  }
  return { turno: message.parsed_output };
}

export async function POST(request) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!(await verifySession(token))) return json(401, { error: "Sesión no válida. Volvé a ingresar." });
  if (!process.env.ANTHROPIC_API_KEY) return json(500, { error: "Falta configurar ANTHROPIC_API_KEY en Vercel." });

  let body;
  try { body = await request.json(); } catch { return json(400, { error: "Pedido inválido." }); }

  try {
    const result = await runTurn(new Anthropic(), body);
    return json(result.error ? 502 : 200, result);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json(429, { error: "Demasiadas consultas seguidas. Esperá unos segundos." });
    if (err instanceof Anthropic.BadRequestError) return json(400, { error: `Pedido rechazado por la API: ${err.message}` });
    if (err instanceof Anthropic.AuthenticationError) return json(500, { error: "La clave ANTHROPIC_API_KEY no es válida." });
    if (err instanceof Anthropic.APIError) return json(502, { error: `Error de la API (${err.status}).` });
    throw err;
  }
}
