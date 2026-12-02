/**
 * Cuestionario de «Tu primer mes gratis»: 3 preguntas y, al final, el correo.
 * Los valores son los mismos que los `check` de la tabla `leads` (migración `leads_cuestionario`
 * del repo de la app, que es el dueño del esquema). Si cambian allá, cambiarlos aquí.
 */
import type { OrigenTrafico } from './origen';

export const PREGUNTAS = [
  {
    clave: 'objetivo',
    pregunta: '¿Qué buscas?',
    opciones: [
      { valor: 'bajar_grasa', texto: 'Bajar grasa' },
      { valor: 'ganar_musculo', texto: 'Ganar músculo' },
      { valor: 'fuerza', texto: 'Más fuerza' },
      { valor: 'salud', texto: 'Sentirme mejor' },
    ],
  },
  {
    clave: 'experiencia',
    pregunta: '¿Cuánto llevas entrenando?',
    opciones: [
      { valor: 'nunca', texto: 'Nunca he entrenado' },
      { valor: 'menos_6_meses', texto: 'Menos de 6 meses' },
      { valor: '6_meses_mas', texto: 'Más de 6 meses' },
    ],
  },
  {
    clave: 'lugar',
    pregunta: '¿Dónde vas a empezar?',
    opciones: [
      { valor: 'casa', texto: 'En casa' },
      { valor: 'gym', texto: 'En el gym' },
    ],
  },
] as const;

export type ClavePregunta = (typeof PREGUNTAS)[number]['clave'];

/** Las 3 preguntas más el paso del correo. */
export const TOTAL_PASOS = PREGUNTAS.length + 1;

export interface Respuestas {
  objetivo: string | null;
  experiencia: string | null;
  lugar: string | null;
}

export interface EstadoCuestionario {
  /** De 1 a TOTAL_PASOS. */
  paso: number;
  respuestas: Respuestas;
}

export function estadoInicial(): EstadoCuestionario {
  return { paso: 1, respuestas: { objetivo: null, experiencia: null, lugar: null } };
}

export function valorValido(clave: ClavePregunta, valor: string): boolean {
  const pregunta = PREGUNTAS.find((p) => p.clave === clave);
  return Boolean(pregunta?.opciones.some((o) => o.valor === valor));
}

/** Guarda la respuesta del paso actual y pasa al siguiente. Un valor que no existe no cambia nada. */
export function responder(estado: EstadoCuestionario, clave: ClavePregunta, valor: string): EstadoCuestionario {
  if (!valorValido(clave, valor)) return estado;
  const indice = PREGUNTAS.findIndex((p) => p.clave === clave);
  return {
    paso: Math.min(indice + 2, TOTAL_PASOS),
    respuestas: { ...estado.respuestas, [clave]: valor },
  };
}

/** «Atrás» conserva lo ya contestado. En el paso 1 no hace nada. */
export function atras(estado: EstadoCuestionario): EstadoCuestionario {
  return { ...estado, paso: Math.max(1, estado.paso - 1) };
}

export function hayAtras(estado: EstadoCuestionario): boolean {
  return estado.paso > 1;
}

export function textoAvance(paso: number): string {
  return `${paso} de ${TOTAL_PASOS}`;
}

export function porcentajeAvance(paso: number): number {
  return Math.round((paso / TOTAL_PASOS) * 100);
}

/** Primer paso con pregunta sin contestar, o `null` si ya están las tres. */
export function pasoPendiente(respuestas: Respuestas): number | null {
  const indice = PREGUNTAS.findIndex((p) => !respuestas[p.clave]);
  return indice === -1 ? null : indice + 1;
}

/**
 * WhatsApp opcional. Se guardan solo los dígitos (se quitan espacios, guiones, paréntesis y «+»).
 * Vacío es válido y se guarda como `null`; con número, deben ser de 10 a 15 dígitos.
 */
export function limpiarWhatsApp(texto: string): { ok: true; valor: string | null } | { ok: false } {
  const crudo = texto.trim();
  if (!crudo) return { ok: true, valor: null };
  if (!/^[\d\s()+.-]+$/.test(crudo)) return { ok: false };
  const digitos = crudo.replace(/\D/g, '');
  if (digitos.length < 10 || digitos.length > 15) return { ok: false };
  return { ok: true, valor: digitos };
}

/** Fila de `leads` del cuestionario: correo, respuestas, WhatsApp y los UTM con los que llegó. */
export function filaLead(datos: {
  correo: string;
  respuestas: Respuestas;
  whatsapp: string | null;
  utm: OrigenTrafico;
}): Record<string, string | boolean | null> {
  return {
    correo: datos.correo,
    origen: 'prueba-gratis',
    aviso_aceptado: true,
    objetivo: datos.respuestas.objetivo,
    experiencia: datos.respuestas.experiencia,
    lugar: datos.respuestas.lugar,
    whatsapp: datos.whatsapp,
    utm_source: utmCorto(datos.utm.utm_source),
    utm_medium: utmCorto(datos.utm.utm_medium),
    utm_campaign: utmCorto(datos.utm.utm_campaign),
    utm_content: utmCorto(datos.utm.utm_content),
  };
}

/** La tabla `leads` rechaza un UTM de más de 80 caracteres: se recorta para no perder el lead. */
function utmCorto(valor: string | undefined): string | null {
  return valor ? valor.slice(0, 80) : null;
}
