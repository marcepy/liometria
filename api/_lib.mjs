// Helpers compartidos por las funciones de /api (el "_" evita que Vercel lo publique como ruta).
import Anthropic from "@anthropic-ai/sdk";

// Haiku 5.5: el modelo más económico, suficiente para leer biometría y conversar.
// No admite respaldo automático del lado del servidor (no enviar "fallbacks").
export const MODEL = "claude-haiku-5-5";
export const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

/** Valida el token de sesión de Supabase del médico. Devuelve true si es válido. */
export async function verifySession(token, env = process.env) {
  if (!token || !env.SUPABASE_URL || !env.SUPABASE_KEY) return false;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_KEY, Authorization: `Bearer ${token}` },
  });
  return r.ok;
}

export function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/**
 * Envoltorio común: sesión válida, clave configurada, cuerpo JSON y errores de la API
 * traducidos al español. `run(client, body)` devuelve { error } o el resultado.
 */
export async function handleAI(request, run) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!(await verifySession(token))) return json(401, { error: "Sesión no válida. Volvé a ingresar." });
  if (!process.env.ANTHROPIC_API_KEY) return json(500, { error: "Falta configurar ANTHROPIC_API_KEY en Vercel." });

  let body;
  try { body = await request.json(); } catch { return json(400, { error: "Pedido inválido." }); }

  try {
    const result = await run(new Anthropic(), body);
    return json(result.error ? 502 : 200, result);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json(429, { error: "Demasiadas consultas seguidas. Esperá unos segundos." });
    if (err instanceof Anthropic.BadRequestError) return json(400, { error: `Pedido rechazado por la API: ${err.message}` });
    if (err instanceof Anthropic.AuthenticationError) return json(500, { error: "La clave ANTHROPIC_API_KEY no es válida." });
    if (err instanceof Anthropic.APIError) return json(502, { error: `Error de la API (${err.status}).` });
    throw err;
  }
}

/** Resultado común de un parse: rechazo o respuesta incompleta → { error }. */
export function parsedOrError(message, incompleteMsg) {
  if (message.stop_reason === "refusal") {
    return { error: "El modelo no pudo procesar este pedido. Ingresá los datos manualmente." };
  }
  if (message.stop_reason === "max_tokens" || !message.parsed_output) return { error: incompleteMsg };
  return null;
}
