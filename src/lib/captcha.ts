import { captchaListo, sitio, type Sitio } from '../config/sitio';

/**
 * Cloudflare Turnstile en «Tu primer mes gratis». Cómo se enciende: CLAUDE.md, «Captcha».
 * Aquí solo va la clave pública (siteKey); la secreta vive en Supabase.
 */
export const URL_TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export const MENSAJE_CAPTCHA_ESPERA = 'Espera un momento: estamos comprobando que no eres un robot.';
export const MENSAJE_CAPTCHA_ERROR =
  'No pudimos comprobar que no eres un robot. Recarga la página e inténtalo de nuevo.';
export const MENSAJE_CAPTCHA_EXPIRADO = 'La comprobación caducó. Espera un momento y vuelve a intentarlo.';

/** La URL del script oficial, o null mientras el captcha no esté listo: entonces no se carga nada. */
export function urlScriptCaptcha(captcha: Sitio['captcha'] = sitio.captcha): string | null {
  return captchaListo(captcha) ? URL_TURNSTILE : null;
}

/** «flexible» necesita 300 px; en tarjetas más angostas (celulares de 375) va el compacto. */
export function tamanoWidget(anchoDisponible: number): 'flexible' | 'compact' {
  return anchoDisponible > 0 && anchoDisponible < 300 ? 'compact' : 'flexible';
}

export type EstadoCaptcha = 'cargando' | 'listo' | 'error' | 'expirado';

/** Lo que se le dice a quien intenta enviar sin token; null si ya hay token. */
export function mensajeCaptcha(estado: EstadoCaptcha): string | null {
  if (estado === 'listo') return null;
  if (estado === 'error') return MENSAJE_CAPTCHA_ERROR;
  if (estado === 'expirado') return MENSAJE_CAPTCHA_EXPIRADO;
  return MENSAJE_CAPTCHA_ESPERA;
}

export interface OpcionesTurnstile {
  sitekey: string;
  language: string;
  theme: 'dark' | 'light' | 'auto';
  size: 'flexible' | 'compact' | 'normal';
  callback: (token: string) => void;
  'error-callback': () => boolean;
  'expired-callback': () => void;
  'timeout-callback': () => void;
}

/** Lo que se usa de `window.turnstile`. */
export interface Turnstile {
  render(contenedor: unknown, opciones: OpcionesTurnstile): string | null | undefined;
  reset(widget?: string): void;
}

export interface ControlCaptcha {
  /** Pinta el widget (una sola vez). Sin `turnstile`, el script no cargó: queda en error. */
  montar(turnstile: Turnstile | undefined): void;
  estado(): EstadoCaptcha;
  token(): string;
  /** Cada token sirve una sola vez: se llama después de cada intento de envío. */
  reiniciar(): void;
  /** El script de Turnstile no cargó (sin red o bloqueado). */
  fallar(): void;
}

/**
 * Lleva el token de Turnstile al campo oculto `captchaToken` y recuerda por qué no hay token.
 * No toca el DOM directamente, para poder probarlo sin navegador.
 */
export function crearControlCaptcha(opciones: {
  siteKey: string;
  contenedor: { clientWidth?: number };
  campo: { value: string };
}): ControlCaptcha {
  const { siteKey, contenedor, campo } = opciones;
  let estado: EstadoCaptcha = 'cargando';
  let api: Turnstile | undefined;
  let widget: string | undefined;
  let montado = false;

  function poner(nuevo: EstadoCaptcha, token = ''): void {
    estado = nuevo;
    campo.value = token;
  }

  return {
    montar(turnstile) {
      if (montado) return;
      if (!turnstile) {
        poner('error');
        return;
      }
      montado = true;
      api = turnstile;
      try {
        widget =
          turnstile.render(contenedor, {
            sitekey: siteKey,
            language: 'es',
            theme: 'dark',
            size: tamanoWidget(contenedor.clientWidth ?? 0),
            callback: (token) => poner(token ? 'listo' : 'error', token),
            'error-callback': () => {
              poner('error');
              return true;
            },
            'expired-callback': () => poner('expirado'),
            'timeout-callback': () => poner('expirado'),
          }) ?? undefined;
      } catch {
        poner('error');
      }
    },
    estado: () => estado,
    token: () => (estado === 'listo' ? campo.value : ''),
    reiniciar() {
      if (!api || !montado) return;
      poner('cargando');
      try {
        api.reset(widget);
      } catch {
        poner('error');
      }
    },
    fallar() {
      if (estado !== 'listo') poner('error');
    },
  };
}
