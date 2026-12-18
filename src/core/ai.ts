import Anthropic from '@anthropic-ai/sdk';

import { describeNow } from './dates';
import { getApiKey, getModel } from './settings';
import type { Interpretacion } from './types';
import { modulos, TIPOS } from '@/modules/registry';

const nullable = (schema: Record<string, unknown>) => ({ anyOf: [schema, { type: 'null' }] });

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['acciones', 'respuesta'],
  properties: {
    acciones: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['tipo', 'titulo', 'detalle', 'fecha', 'fecha_fin', 'prioridad', 'ambito', 'resumen'],
        properties: {
          tipo: { type: 'string', enum: TIPOS },
          titulo: { type: 'string', description: 'Título corto, sin la fecha.' },
          detalle: nullable({ type: 'string' }),
          fecha: nullable({ type: 'string', description: 'Local, YYYY-MM-DDTHH:mm o YYYY-MM-DD' }),
          fecha_fin: nullable({ type: 'string', description: 'Fin del evento, mismo formato' }),
          prioridad: nullable({ type: 'string', enum: ['alta', 'media', 'baja'] }),
          ambito: nullable({ type: 'string', enum: ['trabajo', 'personal'], description: 'Solo para eventos' }),
          resumen: { type: 'string', description: 'Frase corta para la tarjeta de confirmación' },
        },
      },
    },
    respuesta: { type: 'string' },
  },
} as const;

function systemPrompt(): string {
  const reglas = modulos.map((m) => `- ${m.nombre} (${m.tipos.join(', ')}): ${m.instrucciones}`).join('\n');
  return `Eres el asistente personal de Jokin. Recibes frases dictadas por voz en español (pueden tener errores de transcripción) y las conviertes en acciones concretas para su app.

Tipos de acción disponibles:
${reglas}
- otro: cualquier cosa que aún no se pueda ejecutar (recetas, mensajes a personas, hogar). Guárdalo igualmente con un título claro para no perderlo.

Reglas:
- Una frase puede contener varias acciones; devuélvelas todas.
- Resuelve fechas relativas ("mañana", "el jueves", "en dos horas") a partir de la fecha actual que te paso. Usa la hora local, sin zona horaria.
- Si dicen una parte del día sin hora: mañana = 09:00, mediodía = 13:00, tarde = 17:00, noche = 21:00.
- Si falta algo imprescindible (por ejemplo la hora de una alarma), haz una suposición razonable y menciónala en el resumen.
- En eventos, "ambito" = trabajo si es claramente laboral (reuniones, clientes, oficina, proyectos), personal en otro caso.
- Los títulos, cortos y en infinitivo o sustantivo ("Comprar leche", "Dentista").
- "respuesta" es una frase breve para el usuario; vacía si no hace falta decir nada.`;
}

export class MissingApiKeyError extends Error {}

export async function interpretar(texto: string): Promise<Interpretacion> {
  const apiKey = await getApiKey();
  if (!apiKey) throw new MissingApiKeyError('Falta la clave de la API de Claude. Añádela en Ajustes.');
  const model = await getModel();

  // La clave es del propio usuario y vive solo en su teléfono (almacén seguro).
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  const params = {
    model,
    max_tokens: 4000,
    system: systemPrompt(),
    output_config: {
      effort: 'low' as const,
      format: { type: 'json_schema' as const, schema: SCHEMA as unknown as Record<string, unknown> },
    },
    messages: [
      {
        role: 'user' as const,
        content: `Fecha y hora actual: ${describeNow()}\n\nFrase: ${texto}`,
      },
    ],
  };

  // Opus y Sonnet 5.5 admiten respaldo automático en el servidor si rechazan la petición.
  const response =
    model === 'claude-haiku-5-5'
      ? await client.messages.create(params)
      : await client.beta.messages.create({
          ...params,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        });

  if (response.stop_reason === 'refusal') {
    return { acciones: [], respuesta: 'No he podido procesar esa frase. Prueba a decirlo de otra forma.' };
  }
  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  try {
    const parsed = JSON.parse(text) as Interpretacion;
    return { acciones: parsed.acciones ?? [], respuesta: parsed.respuesta ?? '' };
  } catch {
    return { acciones: [], respuesta: 'No he entendido la respuesta de la IA. Inténtalo de nuevo.' };
  }
}
