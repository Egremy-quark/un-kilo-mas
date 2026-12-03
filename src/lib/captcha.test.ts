import { afterEach, describe, expect, it, vi } from 'vitest';
import { captchaListo, sitio } from '../config/sitio';
import {
  crearControlCaptcha,
  MENSAJE_CAPTCHA_ERROR,
  MENSAJE_CAPTCHA_ESPERA,
  MENSAJE_CAPTCHA_EXPIRADO,
  mensajeCaptcha,
  tamanoWidget,
  URL_TURNSTILE,
  urlScriptCaptcha,
  type OpcionesTurnstile,
} from './captcha';
import { crearCuentaPrueba, MENSAJE_CUENTA } from './cuenta';

/** Claves de prueba oficiales de Turnstile (siempre pasan). Solo para pruebas: nunca en sitio.ts. */
const SITEKEY_PRUEBA = '1x00000000000000000000AA';
const TOKEN_PRUEBA = 'XXXX.DUMMY.TOKEN.XXXX';

const { otp, insert } = vi.hoisted(() => ({ otp: vi.fn(), insert: vi.fn() }));

vi.mock('./origen', () => ({ leerOrigen: () => ({}) }));
vi.mock('./supabase-cliente', () => ({
  supabaseNavegadorListo: () => true,
  supabaseNavegador: () => ({
    auth: { signInWithOtp: otp },
    from: () => ({ insert }),
  }),
}));

const original = { ...sitio.captcha };

function encenderCaptcha(): void {
  sitio.captcha.activo = true;
  sitio.captcha.siteKey = SITEKEY_PRUEBA;
}

afterEach(() => {
  Object.assign(sitio.captcha, original);
  otp.mockReset();
  insert.mockReset();
});

describe('captcha apagado (como está hoy)', () => {
  it('sitio.ts no trae clave ni interruptor, y nunca una clave de prueba', () => {
    expect(sitio.captcha).toEqual({ activo: false, siteKey: '[POR DEFINIR]' });
    expect(captchaListo()).toBe(false);
  });

  it('hacen falta las dos cosas: interruptor y siteKey', () => {
    expect(captchaListo({ activo: true, siteKey: '[POR DEFINIR]' })).toBe(false);
    expect(captchaListo({ activo: true, siteKey: '  ' })).toBe(false);
    expect(captchaListo({ activo: false, siteKey: SITEKEY_PRUEBA })).toBe(false);
    expect(captchaListo({ activo: true, siteKey: SITEKEY_PRUEBA })).toBe(true);
  });

  it('sin siteKey no se carga el script de Turnstile', () => {
    expect(urlScriptCaptcha()).toBeNull();
    expect(urlScriptCaptcha({ activo: true, siteKey: '[POR DEFINIR]' })).toBeNull();
    expect(urlScriptCaptcha({ activo: false, siteKey: SITEKEY_PRUEBA })).toBeNull();
  });

  it('sin siteKey no se manda captchaToken, aunque llegue uno', async () => {
    otp.mockResolvedValue({ error: null });
    sitio.captcha.activo = true;
    const resultado = await crearCuentaPrueba({
      correo: 'ana@correo.com',
      aviso: true,
      trampa: '',
      captchaToken: TOKEN_PRUEBA,
    });
    expect(resultado).toEqual({ ok: true, mensaje: MENSAJE_CUENTA });
    const argumento = otp.mock.calls[0]?.[0] as { options: Record<string, unknown> };
    expect(argumento.options).not.toHaveProperty('captchaToken');
  });
});

describe('captcha listo', () => {
  it('carga el script oficial', () => {
    expect(urlScriptCaptcha({ activo: true, siteKey: SITEKEY_PRUEBA })).toBe(URL_TURNSTILE);
    expect(URL_TURNSTILE.startsWith('https://challenges.cloudflare.com/turnstile/v0/api.js')).toBe(true);
  });

  it('cuenta.ts manda captchaToken a signInWithOtp', async () => {
    encenderCaptcha();
    otp.mockResolvedValue({ error: null });
    const resultado = await crearCuentaPrueba({
      correo: 'ana@correo.com',
      aviso: true,
      trampa: '',
      captchaToken: TOKEN_PRUEBA,
    });
    expect(resultado).toEqual({ ok: true, mensaje: MENSAJE_CUENTA });
    const argumento = otp.mock.calls[0]?.[0] as { options: { captchaToken?: string } };
    expect(argumento.options.captchaToken).toBe(TOKEN_PRUEBA);
  });

  it('sin token no se envía nada: ni lead ni cuenta', async () => {
    encenderCaptcha();
    const resultado = await crearCuentaPrueba({
      correo: 'ana@correo.com',
      aviso: true,
      trampa: '',
      respuestas: { objetivo: 'ganar_musculo', experiencia: 'nunca', lugar: 'casa' },
    });
    expect(resultado).toEqual({ ok: false, mensaje: MENSAJE_CAPTCHA_ESPERA });
    expect(insert).not.toHaveBeenCalled();
    expect(otp).not.toHaveBeenCalled();
  });
});

describe('widget de Turnstile', () => {
  function montar(ancho = 302) {
    const campo = { value: '' };
    const contenedor = { clientWidth: ancho };
    let opciones: OpcionesTurnstile | undefined;
    const turnstile = {
      render: vi.fn((_contenedor: unknown, o: OpcionesTurnstile) => {
        opciones = o;
        return 'widget-1';
      }),
      reset: vi.fn(),
    };
    const control = crearControlCaptcha({ siteKey: SITEKEY_PRUEBA, contenedor, campo });
    control.montar(turnstile);
    return { campo, contenedor, control, turnstile, opciones: opciones! };
  }

  it('se pinta con la siteKey, en español, tema oscuro y tamaño flexible', () => {
    const { turnstile, contenedor, opciones, control } = montar();
    expect(turnstile.render).toHaveBeenCalledTimes(1);
    expect(turnstile.render.mock.calls[0]?.[0]).toBe(contenedor);
    expect(opciones).toMatchObject({
      sitekey: SITEKEY_PRUEBA,
      language: 'es',
      theme: 'dark',
      size: 'flexible',
    });
    // Una sola vez, aunque se vuelva al paso del correo.
    control.montar(turnstile);
    expect(turnstile.render).toHaveBeenCalledTimes(1);
  });

  it('a 390 px cabe el flexible; si la tarjeta mide menos de 300 px, va el compacto', () => {
    expect(tamanoWidget(302)).toBe('flexible');
    expect(tamanoWidget(300)).toBe('flexible');
    expect(tamanoWidget(287)).toBe('compact');
    expect(montar(287).opciones.size).toBe('compact');
  });

  it('el token llega al campo captchaToken', () => {
    const { campo, control, opciones } = montar();
    expect(control.estado()).toBe('cargando');
    expect(control.token()).toBe('');
    expect(mensajeCaptcha(control.estado())).toBe(MENSAJE_CAPTCHA_ESPERA);
    opciones.callback(TOKEN_PRUEBA);
    expect(campo.value).toBe(TOKEN_PRUEBA);
    expect(control.token()).toBe(TOKEN_PRUEBA);
    expect(mensajeCaptcha(control.estado())).toBeNull();
  });

  it('si falla o caduca, se borra el token y se dice qué pasó', () => {
    const { campo, control, opciones } = montar();
    opciones.callback(TOKEN_PRUEBA);
    opciones['expired-callback']();
    expect(campo.value).toBe('');
    expect(control.token()).toBe('');
    expect(mensajeCaptcha(control.estado())).toBe(MENSAJE_CAPTCHA_EXPIRADO);
    opciones.callback(TOKEN_PRUEBA);
    opciones['error-callback']();
    expect(campo.value).toBe('');
    expect(mensajeCaptcha(control.estado())).toBe(MENSAJE_CAPTCHA_ERROR);
  });

  it('después de un intento de envío se reinicia: el token usado ya no sirve', () => {
    const { campo, control, opciones, turnstile } = montar();
    opciones.callback(TOKEN_PRUEBA);
    control.reiniciar();
    expect(turnstile.reset).toHaveBeenCalledWith('widget-1');
    expect(campo.value).toBe('');
    expect(control.token()).toBe('');
    expect(mensajeCaptcha(control.estado())).toBe(MENSAJE_CAPTCHA_ESPERA);
    opciones.callback('otro-token');
    expect(control.token()).toBe('otro-token');
  });

  it('si el script de Turnstile no cargó, queda en error y no hay token', () => {
    const campo = { value: '' };
    const control = crearControlCaptcha({ siteKey: SITEKEY_PRUEBA, contenedor: {}, campo });
    control.montar(undefined);
    expect(mensajeCaptcha(control.estado())).toBe(MENSAJE_CAPTCHA_ERROR);
    control.fallar();
    expect(control.token()).toBe('');
  });
});
