// LIOmetría — lectura de refracción postoperatoria desde una foto del autorrefractómetro.
// Reemplaza la llamada directa desde el navegador (que no tenía clave y fallaba).
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { MODEL, IMAGE_TYPES, handleAI, parsedOrError } from "./_lib.mjs";

const Rx = z.object({ sph: z.number().nullable(), cyl: z.number().nullable(), axis: z.number().int().nullable() });
export const Refraccion = z.object({ OD: Rx, OI: Rx, dudas: z.array(z.string()) });

export const PROMPT = `Esta imagen es de un autorrefractómetro, refractómetro computarizado o una receta de refracción. Extraé la refracción de cada ojo.
- sph y cyl en dioptrías, respetando el signo tal como aparece; axis en grados enteros 1–180.
- Si hay varias mediciones del mismo ojo, usá el promedio o valor representativo que imprime el equipo (suele estar marcado como AVG o <R>/<L>).
- Si un dato no se lee con claridad, dejalo en null y describilo en "dudas". No inventes valores.
- Si aparece solo un ojo, el otro va todo en null.`;

export async function runRefraccion(client, body) {
  const f = body.file;
  if (!f || typeof f.data !== "string" || !IMAGE_TYPES.has(f.media_type)) return { error: "Imagen no válida." };
  const message = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 2048,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(Refraccion) },
    messages: [{
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: f.media_type, data: f.data } },
        { type: "text", text: PROMPT },
      ],
    }],
  });
  return parsedOrError(message, "No se pudo leer la imagen completa. Probá con otra foto.") ||
    { refraccion: message.parsed_output };
}

export const POST = (request) => handleAI(request, runRefraccion);
