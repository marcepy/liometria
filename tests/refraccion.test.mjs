// Tests de la lectura de refracción postop (sin red: el cliente de Anthropic se simula).
import test from "node:test";
import assert from "node:assert";
import { runRefraccion, Refraccion, POST } from "../api/refraccion.mjs";

function fakeClient(reply) {
  const calls = [];
  return { calls, beta: { messages: { parse: async (p) => { calls.push(p); return reply; } } } };
}
const rx = { OD: { sph: -0.25, cyl: -0.5, axis: 90 }, OI: { sph: null, cyl: null, axis: null }, dudas: [] };

test("runRefraccion: envía la imagen y devuelve la refracción parseada", async () => {
  const c = fakeClient({ stop_reason: "end_turn", parsed_output: rx });
  const out = await runRefraccion(c, { file: { media_type: "image/jpeg", data: "AAAA" } });
  assert.deepStrictEqual(out, { refraccion: rx });
  const p = c.calls[0];
  assert.deepStrictEqual(p.messages[0].content.map(x => x.type), ["image", "text"]);
  assert.strictEqual(p.model, "claude-haiku-5-5");
  assert.strictEqual(p.fallbacks, undefined);
});

test("runRefraccion: rechaza archivos que no son imagen sin llamar a la API", async () => {
  const c = fakeClient(null);
  const out = await runRefraccion(c, { file: { media_type: "text/html", data: "<x>" } });
  assert.ok(out.error);
  assert.strictEqual(c.calls.length, 0);
});

test("runRefraccion: rechazo del modelo → error legible", async () => {
  const out = await runRefraccion(fakeClient({ stop_reason: "refusal", parsed_output: null }),
    { file: { media_type: "image/png", data: "AAAA" } });
  assert.match(out.error, /manualmente/);
});

test("Refraccion: el esquema valida eje entero", () => {
  assert.ok(Refraccion.safeParse(rx).success);
  assert.ok(!Refraccion.safeParse({ ...rx, OD: { ...rx.OD, axis: 90.5 } }).success);
});

test("POST /api/refraccion sin sesión → 401", async () => {
  const r = await POST(new Request("http://x/api/refraccion", { method: "POST", body: "{}" }));
  assert.strictEqual(r.status, 401);
});

import { ping } from "../api/keepalive.mjs";

test("keepalive: consulta Supabase con la clave pública y falla si no responde OK", async () => {
  const env = { SUPABASE_URL: "https://p.supabase.co", SUPABASE_KEY: "k" };
  let url;
  assert.strictEqual(await ping(env, async (u) => { url = u; return { ok: true, status: 200 }; }), 200);
  assert.match(url, /\/rest\/v1\/medicos\?select=id&limit=1$/);
  await assert.rejects(ping(env, async () => ({ ok: false, status: 503 })), /503/);
  await assert.rejects(ping({}, async () => ({ ok: true })), /Faltan/);
});
