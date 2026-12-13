// LIOmetría — mantiene activo el proyecto de Supabase.
// El plan gratuito de Supabase pausa el proyecto tras 7 días sin actividad y
// entonces nadie puede ingresar. Esta función privada (solo la invoca el
// programador de Vercel, ver "schedules" en vercel.json) hace una consulta
// mínima cada 2 días para que el proyecto no se pause.
import { handleSchedule } from "@vercel/schedules";

export async function ping(env = process.env, fetchFn = fetch) {
  if (!env.SUPABASE_URL || !env.SUPABASE_KEY) throw new Error("Faltan SUPABASE_URL / SUPABASE_KEY");
  const r = await fetchFn(`${env.SUPABASE_URL}/rest/v1/medicos?select=id&limit=1`, {
    headers: { apikey: env.SUPABASE_KEY, Authorization: `Bearer ${env.SUPABASE_KEY}` },
  });
  if (!r.ok) throw new Error(`Supabase respondió ${r.status}`);
  return r.status;
}

export const POST = handleSchedule(async (metadata) => {
  const status = await ping();
  console.log(`[keepalive] ${metadata.executionId}: Supabase OK (${status})`);
});
