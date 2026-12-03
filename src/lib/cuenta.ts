import { captchaListo, sitio } from '../config/sitio';
import { MENSAJE_CAPTCHA_ESPERA } from './captcha';
import { filaLead, limpiarWhatsApp, pasoPendiente, type Respuestas } from './cuestionario';
import { leerOrigen } from './origen';
import { supabaseNavegador, supabaseNavegadorListo } from './supabase-cliente';

export const MENSAJE_EXITO =
  'Listo. Revisa tu correo y toca el enlace para entrar. Si no lo ves, busca en no deseados.';
/** Mensaje final de «Tu primer mes gratis». */
export const MENSAJE_CUENTA = 'Revisa tu correo: te mandamos el enlace para entrar.';
export const MENSAJE_LIMITE =
  'Ya te mandamos un enlace hace poco. Revisa tu correo o inténtalo en unos minutos.';
export const MENSAJE_ERROR = 'No pudimos crear tu cuenta. Inténtalo de nuevo en un momento.';
export const MENSAJE_CORREO = 'Escribe un correo válido, por ejemplo ana@correo.com.';
export const MENSAJE_AVISO = 'Para enviarlo, acepta el aviso de privacidad.';
export const MENSAJE_WHATSAPP = 'Escribe tu WhatsApp con 10 dígitos, o déjalo vacío.';
export const MENSAJE_RESPUESTAS = 'Te falta contestar una pregunta.';

const CORREO_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RespuestaCuenta {
  ok: boolean;
  mensaje: string;
}

export function correoValido(correo: string): boolean {
  return CORREO_OK.test(correo.trim());
}

/**
 * Crea la cuenta de prueba en la plataforma con un enlace mágico.
 * No manda rol ni plan: el disparador de la plataforma asigna el perfil.
 * Con `respuestas`, antes guarda el lead del cuestionario. Si el lead falla, la cuenta se crea igual.
 */
export async function crearCuentaPrueba(opciones: {
  correo: string;
  aviso: boolean;
  trampa: string;
  captchaToken?: string;
  respuestas?: Respuestas;
  whatsapp?: string;
}): Promise<RespuestaCuenta> {
  const correo = opciones.correo.trim().toLowerCase();
  if (!correoValido(correo)) {
    return { ok: false, mensaje: MENSAJE_CORREO };
  }
  if (opciones.respuestas && pasoPendiente(opciones.respuestas) !== null) {
    return { ok: false, mensaje: MENSAJE_RESPUESTAS };
  }
  const whatsapp = limpiarWhatsApp(opciones.whatsapp ?? '');
  if (!whatsapp.ok) {
    return { ok: false, mensaje: MENSAJE_WHATSAPP };
  }
  if (!opciones.aviso) {
    return { ok: false, mensaje: MENSAJE_AVISO };
  }
  if (opciones.trampa.trim()) {
    return { ok: true, mensaje: MENSAJE_CUENTA };
  }
  if (!supabaseNavegadorListo()) {
    return { ok: false, mensaje: MENSAJE_ERROR };
  }
  // Con captcha encendido, Supabase rechaza el registro sin token: ni se intenta.
  const captchaToken = captchaListo() ? (opciones.captchaToken ?? '').trim() : '';
  if (captchaListo() && !captchaToken) {
    return { ok: false, mensaje: MENSAJE_CAPTCHA_ESPERA };
  }

  const utm = leerOrigen();
  if (opciones.respuestas) {
    await guardarLeadCuestionario(
      filaLead({ correo, respuestas: opciones.respuestas, whatsapp: whatsapp.valor, utm }),
    );
  }

  const data: Record<string, string | boolean> = {
    acepta_aviso: true,
  };
  if (utm.utm_source) data.utm_source = utm.utm_source;
  if (utm.utm_medium) data.utm_medium = utm.utm_medium;
  if (utm.utm_campaign) data.utm_campaign = utm.utm_campaign;
  if (utm.utm_content) data.utm_content = utm.utm_content;

  const destino = `${sitio.urlPlataforma.replace(/\/$/, '')}/bienvenida`;
  const extra = captchaToken ? { captchaToken } : {};

  const { error } = await supabaseNavegador().auth.signInWithOtp({
    email: correo,
    options: {
      emailRedirectTo: destino,
      data,
      ...extra,
    },
  });

  if (!error) return { ok: true, mensaje: MENSAJE_CUENTA };
  if (error.status === 429) return { ok: false, mensaje: MENSAJE_LIMITE };
  return { ok: false, mensaje: MENSAJE_ERROR };
}

/**
 * Inserta el lead del cuestionario. Sin .select(): el anónimo no puede leer.
 * Nunca lanza ni detiene el registro: devuelve `false` si no se pudo guardar.
 */
async function guardarLeadCuestionario(fila: Record<string, string | boolean | null>): Promise<boolean> {
  try {
    const { error } = await supabaseNavegador().from('leads').insert(fila);
    return !error;
  } catch {
    return false;
  }
}

/** Si una calculadora pide correo, inserta el lead. Sin .select(): el anónimo no puede leer. */
export async function guardarLeadCalculadora(
  correo: string,
  nombre: '1rm' | 'proteina' | 'calorias',
): Promise<RespuestaCuenta> {
  const limpio = correo.trim().toLowerCase();
  if (!correoValido(limpio)) {
    return { ok: false, mensaje: MENSAJE_CORREO };
  }
  if (!supabaseNavegadorListo()) {
    return { ok: false, mensaje: MENSAJE_ERROR };
  }
  const utm = leerOrigen();
  const { error } = await supabaseNavegador().from('leads').insert({
    correo: limpio,
    origen: `calculadora-${nombre}`,
    utm_source: utm.utm_source ?? null,
    utm_medium: utm.utm_medium ?? null,
    utm_campaign: utm.utm_campaign ?? null,
    utm_content: utm.utm_content ?? null,
    aviso_aceptado: true,
  });
  if (error) return { ok: false, mensaje: MENSAJE_ERROR };
  return { ok: true, mensaje: MENSAJE_EXITO };
}

