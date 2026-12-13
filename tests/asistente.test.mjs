// Tests de la función del asistente (sin red: el cliente de Anthropic se simula).
// Ejecutar con:  npm test
import test from "node:test";
import assert from "node:assert";
import { buildMessages, runTurn, AssistantTurn, SYSTEM_PROMPT, POST } from "../api/asistente.mjs";

const emptyEye = { AL: null, K1: null, K2: null, Kaxis: null, ACD: null, LT: null, CCT: null, WTW: null, T: null };
const sampleTurn = {
  respuesta: "Leí AL 23.45 mm en OD. ¿Qué LIO vas a implantar?",
  datos: { OD: { ...emptyEye, AL: 23.45, K1: 43.1, K2: 44.0, Kaxis: 92 }, OI: emptyEye },
  ojos: "OD", lio: null, modulo: null, cirugia_previa: null, rx_preop_esferica: null,
  dudas_lectura: [], calcular: false,
};

function fakeClient(reply) {
  const calls = [];
  return { calls, beta: { messages: { parse: async (params) => { calls.push(params); return reply; } } } };
}

test("buildMessages: empieza con usuario, alterna roles y agrega estado + imágenes", () => {
  const msgs = buildMessages({
    history: [
      { role: "assistant", content: "Hola, ¿qué ojo?" },
      { role: "user", content: "ojo derecho" },
      { role: "assistant", content: "ok" },
      { role: "assistant", content: "[Resultados de LIOmetría] ..." },
    ],
    message: "AL 23.45",
    files: [
      { media_type: "image/jpeg", data: "AAAA" },
      { media_type: "application/pdf", data: "BBBB" },
      { media_type: "text/html", data: "<script>" },
    ],
    estado: { ojos: "OD" },
  });
  assert.strictEqual(msgs[0].role, "user");
  for (let i = 1; i < msgs.length; i++) assert.notStrictEqual(msgs[i].role, msgs[i - 1].role);
  const last = msgs.at(-1);
  assert.deepStrictEqual(last.content.map(c => c.type), ["image", "document", "text"]);
  assert.match(last.content.at(-1).text, /"ojos":"OD"/);
  assert.match(last.content.at(-1).text, /Cirujano: AL 23\.45/);
});

test("runTurn: usa Haiku 5.5, salida estructurada y el prompt fijo, sin fallbacks", async () => {
  const c = fakeClient({ stop_reason: "end_turn", parsed_output: sampleTurn });
  const out = await runTurn(c, { message: "AL 23.45", history: [] });
  assert.deepStrictEqual(out.turno, sampleTurn);
  const p = c.calls[0];
  assert.strictEqual(p.model, "claude-haiku-5-5");
  assert.strictEqual(p.fallbacks, undefined); // Haiku 5.5 no admite fallbacks
  assert.strictEqual(p.betas, undefined);
  assert.strictEqual(p.output_config.effort, "high");
  assert.strictEqual(p.system, SYSTEM_PROMPT);
  assert.ok(p.output_config.format, "debe pedir JSON con esquema");
});

test("runTurn: rechazo o respuesta truncada devuelven error, no datos", async () => {
  let out = await runTurn(fakeClient({ stop_reason: "refusal", parsed_output: null }), { message: "x" });
  assert.ok(out.error && !out.turno);
  out = await runTurn(fakeClient({ stop_reason: "max_tokens", parsed_output: null }), { message: "x" });
  assert.ok(out.error && !out.turno);
});

test("El esquema rechaza campos inventados y acepta un turno válido", () => {
  assert.ok(AssistantTurn.safeParse(sampleTurn).success);
  assert.ok(!AssistantTurn.safeParse({ ...sampleTurn, ojos: "derecho" }).success);
});

test("El prompt prohíbe calcular potencias e inventar valores", () => {
  assert.match(SYSTEM_PROMPT, /NUNCA calcules, estimes ni sugieras una potencia/);
  assert.match(SYSTEM_PROMPT, /NUNCA inventes/);
});

test("POST sin sesión válida responde 401", async () => {
  const res = await POST(new Request("http://x/api/asistente", { method: "POST", body: "{}" }));
  assert.strictEqual(res.status, 401);
});
