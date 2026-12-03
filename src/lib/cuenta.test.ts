import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  avisoPrivacidadListo,
  capturaCorreoVisible,
  dominioVisible,
  seccionesAvisoVisibles,
  sitio,
  urlPlataformaLista,
} from '../config/sitio';
import {
  correoValido,
  crearCuentaPrueba,
  guardarLeadCalculadora,
  MENSAJE_AVISO,
  MENSAJE_CORREO,
  MENSAJE_CUENTA,
  MENSAJE_ERROR,
  MENSAJE_EXITO,
  MENSAJE_LIMITE,
  MENSAJE_RESPUESTAS,
  MENSAJE_WHATSAPP,
} from './cuenta';

const { otp, insert, origen } = vi.hoisted(() => ({
  otp: vi.fn(),
  insert: vi.fn(),
  origen: vi.fn(() => ({})),
}));

vi.mock('./origen', () => ({ leerOrigen: origen }));

vi.mock('./supabase-cliente', () => ({
  supabaseNavegadorListo: () => true,
  supabaseNavegador: () => ({
    auth: { signInWithOtp: otp },
    from: () => ({ insert }),
  }),
}));

describe('cuenta de prueba', () => {
  afterEach(() => {
    otp.mockReset();
    insert.mockReset();
    origen.mockReset();
    origen.mockReturnValue({});
  });

  it('rechaza un correo inválido sin llamar a Supabase', async () => {
    const resultado = await crearCuentaPrueba({
      correo: 'no-es-correo',
      aviso: true,
      trampa: '',
    });
    expect(correoValido('no-es-correo')).toBe(false);
    expect(resultado.ok).toBe(false);
    expect(resultado.mensaje).toBe(MENSAJE_CORREO);
    expect(otp).not.toHaveBeenCalled();
  });

  it('pide el aviso de privacidad', async () => {
    const resultado = await crearCuentaPrueba({
      correo: 'ana@correo.com',
      aviso: false,
      trampa: '',
    });
    expect(resultado.mensaje).toBe(MENSAJE_AVISO);
    expect(otp).not.toHaveBeenCalled();
  });

  it('si la trampa viene llena, finge éxito y no envía', async () => {
    const resultado = await crearCuentaPrueba({
      correo: 'ana@correo.com',
      aviso: true,
      trampa: 'bot',
    });
    expect(resultado).toEqual({ ok: true, mensaje: MENSAJE_CUENTA });
    expect(otp).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it('manda el enlace mágico sin rol ni plan', async () => {
    otp.mockResolvedValue({ error: null });
    const resultado = await crearCuentaPrueba({
      correo: 'ana@correo.com',
      aviso: true,
      trampa: '',
    });
    expect(resultado).toEqual({ ok: true, mensaje: MENSAJE_CUENTA });
    expect(MENSAJE_CUENTA).toBe('Revisa tu correo: te mandamos el enlace para entrar.');
    expect(otp).toHaveBeenCalledTimes(1);
    const argumento = otp.mock.calls[0]?.[0] as {
      email: string;
      options: { emailRedirectTo: string; data: Record<string, unknown>; captchaToken?: string };
    };
    expect(argumento.email).toBe('ana@correo.com');
    expect(argumento.options.emailRedirectTo).toBe('https://app.unkilomas.com/bienvenida');
    expect(argumento.options.data.acepta_aviso).toBe(true);
    expect(argumento.options.data).not.toHaveProperty('rol');
    expect(argumento.options.data).not.toHaveProperty('plan');
    expect(argumento.options.captchaToken).toBeUndefined();
  });

  it('traduce el límite de envíos y el resto de errores', async () => {
    otp.mockResolvedValue({ error: { status: 429, message: 'rate' } });
    expect((await crearCuentaPrueba({ correo: 'ana@correo.com', aviso: true, trampa: '' })).mensaje).toBe(
      MENSAJE_LIMITE,
    );
    otp.mockResolvedValue({ error: { status: 500, message: 'boom' } });
    expect((await crearCuentaPrueba({ correo: 'ana@correo.com', aviso: true, trampa: '' })).mensaje).toBe(
      MENSAJE_ERROR,
    );
  });

  it('inserta el lead de una calculadora sin .select()', async () => {
    insert.mockResolvedValue({ error: null });
    const resultado = await guardarLeadCalculadora('ana@correo.com', '1rm');
    expect(resultado.ok).toBe(true);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ correo: 'ana@correo.com', origen: 'calculadora-1rm' }),
    );
    expect(insert.mock.results[0]?.value).not.toHaveProperty('select');
  });
});

describe('cuestionario antes de crear la cuenta', () => {
  afterEach(() => {
    otp.mockReset();
    insert.mockReset();
    origen.mockReset();
    origen.mockReturnValue({});
  });

  const respuestas = { objetivo: 'ganar_musculo', experiencia: 'nunca', lugar: 'casa' };
  const base = { correo: ' Ana@Correo.com ', aviso: true, trampa: '', respuestas };
  const utm = { utm_source: 'tiktok', utm_medium: 'bio', utm_campaign: 'yohan', utm_content: 'video-3' };

  it('guarda el lead con respuestas, WhatsApp y UTM, y después crea la cuenta', async () => {
    origen.mockReturnValue(utm);
    const orden: string[] = [];
    insert.mockImplementation(async () => {
      orden.push('lead');
      return { error: null };
    });
    otp.mockImplementation(async () => {
      orden.push('cuenta');
      return { error: null };
    });
    const resultado = await crearCuentaPrueba({ ...base, whatsapp: '55 1234 5678' });
    expect(resultado).toEqual({ ok: true, mensaje: MENSAJE_CUENTA });
    expect(orden).toEqual(['lead', 'cuenta']);
    expect(insert).toHaveBeenCalledWith({
      correo: 'ana@correo.com',
      origen: 'prueba-gratis',
      aviso_aceptado: true,
      objetivo: 'ganar_musculo',
      experiencia: 'nunca',
      lugar: 'casa',
      whatsapp: '5512345678',
      ...utm,
    });
    // Sin .select(): el anónimo no puede leer leads.
    expect(insert.mock.results[0]?.value).not.toHaveProperty('select');
    const argumento = otp.mock.calls[0]?.[0] as { email: string; options: { data: Record<string, unknown> } };
    expect(argumento.email).toBe('ana@correo.com');
    expect(argumento.options.data).toMatchObject(utm);
    expect(argumento.options.data).not.toHaveProperty('rol');
    expect(argumento.options.data).not.toHaveProperty('plan');
  });

  it('si el lead falla, la cuenta se crea igual', async () => {
    otp.mockResolvedValue({ error: null });
    insert.mockResolvedValue({ error: { message: 'no existe la columna' } });
    expect(await crearCuentaPrueba(base)).toEqual({ ok: true, mensaje: MENSAJE_CUENTA });
    expect(otp).toHaveBeenCalledTimes(1);

    insert.mockRejectedValue(new Error('sin red'));
    expect(await crearCuentaPrueba(base)).toEqual({ ok: true, mensaje: MENSAJE_CUENTA });
    expect(otp).toHaveBeenCalledTimes(2);
  });

  it('sin WhatsApp manda null', async () => {
    otp.mockResolvedValue({ error: null });
    insert.mockResolvedValue({ error: null });
    await crearCuentaPrueba(base);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ whatsapp: null, utm_source: null }));
  });

  it('un WhatsApp mal escrito o una pregunta sin contestar no envían nada', async () => {
    expect((await crearCuentaPrueba({ ...base, whatsapp: '12345' })).mensaje).toBe(MENSAJE_WHATSAPP);
    expect(
      (await crearCuentaPrueba({ ...base, respuestas: { ...respuestas, lugar: null } })).mensaje,
    ).toBe(MENSAJE_RESPUESTAS);
    expect(insert).not.toHaveBeenCalled();
    expect(otp).not.toHaveBeenCalled();
  });

  it('sin respuestas (uso anterior) no inserta lead', async () => {
    otp.mockResolvedValue({ error: null });
    await crearCuentaPrueba({ correo: 'ana@correo.com', aviso: true, trampa: '' });
    expect(insert).not.toHaveBeenCalled();
  });
});

describe('interruptores', () => {
  it('la plataforma ya tiene URL, pero el formulario no envía con correo.activo apagado', () => {
    expect(sitio.urlPlataforma).toBe('https://app.unkilomas.com');
    expect(urlPlataformaLista()).toBe(true);
    expect(sitio.correo.activo).toBe(false);
    expect(sitio.captcha.activo).toBe(false);
    expect(capturaCorreoVisible()).toBe(false);
  });

  it('el dominio canónico lleva www y al visitante se le muestra sin www', () => {
    expect(sitio.dominio).toBe('www.unkilomas.com');
    expect(dominioVisible()).toBe('unkilomas.com');
  });
});

describe('aviso de privacidad', () => {
  const secciones = sitio.privacidad.secciones;
  const ids = ['responsable', 'datos', 'finalidades', 'transferencias', 'arco', 'cambios'];

  it('hoy solo falta el domicilio: «Responsable» no se muestra y el aviso no está listo', () => {
    expect(secciones.map((seccion) => seccion.id)).toEqual(ids);
    const pendientes = secciones.filter((seccion) => seccion.texto.includes('[POR DEFINIR]'));
    expect(pendientes.map((seccion) => seccion.id)).toEqual(['responsable']);
    expect(pendientes[0]?.texto).toContain('Domicilio: [POR DEFINIR].');
    expect(seccionesAvisoVisibles().map((seccion) => seccion.id)).toEqual(ids.slice(1));
    expect(avisoPrivacidadListo()).toBe(false);
  });

  it('al poner el domicilio, «Responsable» aparece y el aviso queda listo', () => {
    const conDomicilio = secciones.map((seccion) => ({
      ...seccion,
      texto: seccion.texto.replace('[POR DEFINIR]', 'Calle Ejemplo 1, Ciudad de México'),
    }));
    expect(seccionesAvisoVisibles(conDomicilio).map((seccion) => seccion.id)).toEqual(ids);
    expect(avisoPrivacidadListo(conDomicilio)).toBe(true);
  });

  it('con el domicilio puesto, lo único que falta para enviar es correo.activo', () => {
    const original = secciones[0]!.texto;
    try {
      secciones[0]!.texto = original.replace('[POR DEFINIR]', 'Calle Ejemplo 1, Ciudad de México');
      expect(avisoPrivacidadListo()).toBe(true);
      expect(capturaCorreoVisible()).toBe(false);
      sitio.correo.activo = true;
      expect(capturaCorreoVisible()).toBe(true);
    } finally {
      secciones[0]!.texto = original;
      sitio.correo.activo = false;
    }
    expect(capturaCorreoVisible()).toBe(false);
  });
});
