import { describe, expect, it } from 'vitest';
import {
  PREGUNTAS,
  TOTAL_PASOS,
  atras,
  estadoInicial,
  filaLead,
  hayAtras,
  limpiarWhatsApp,
  pasoPendiente,
  porcentajeAvance,
  responder,
  textoAvance,
} from './cuestionario';

describe('pasos del cuestionario', () => {
  it('son 4: tres preguntas y el correo', () => {
    expect(TOTAL_PASOS).toBe(4);
    expect(PREGUNTAS.map((p) => p.pregunta)).toEqual([
      '¿Qué buscas?',
      '¿Cuánto llevas entrenando?',
      '¿Dónde vas a empezar?',
    ]);
    expect(PREGUNTAS.map((p) => p.opciones.map((o) => o.texto))).toEqual([
      ['Bajar grasa', 'Ganar músculo', 'Más fuerza', 'Sentirme mejor'],
      ['Nunca he entrenado', 'Menos de 6 meses', 'Más de 6 meses'],
      ['En casa', 'En el gym'],
    ]);
  });

  it('los valores son los que acepta la tabla leads', () => {
    expect(PREGUNTAS.map((p) => [p.clave, p.opciones.map((o) => o.valor)])).toEqual([
      ['objetivo', ['bajar_grasa', 'ganar_musculo', 'fuerza', 'salud']],
      ['experiencia', ['nunca', 'menos_6_meses', '6_meses_mas']],
      ['lugar', ['casa', 'gym']],
    ]);
  });

  it('empieza en el paso 1, sin respuestas y sin «Atrás»', () => {
    const inicio = estadoInicial();
    expect(inicio).toEqual({ paso: 1, respuestas: { objetivo: null, experiencia: null, lugar: null } });
    expect(hayAtras(inicio)).toBe(false);
    expect(pasoPendiente(inicio.respuestas)).toBe(1);
  });

  it('cada respuesta avanza un paso hasta llegar al correo', () => {
    let estado = estadoInicial();
    estado = responder(estado, 'objetivo', 'fuerza');
    expect(estado.paso).toBe(2);
    estado = responder(estado, 'experiencia', 'nunca');
    expect(estado.paso).toBe(3);
    expect(pasoPendiente(estado.respuestas)).toBe(3);
    estado = responder(estado, 'lugar', 'casa');
    expect(estado.paso).toBe(4);
    expect(estado.respuestas).toEqual({ objetivo: 'fuerza', experiencia: 'nunca', lugar: 'casa' });
    expect(pasoPendiente(estado.respuestas)).toBeNull();
  });

  it('un valor que no existe no avanza ni se guarda', () => {
    const estado = responder(estadoInicial(), 'objetivo', 'volar');
    expect(estado).toEqual(estadoInicial());
  });

  it('«Atrás» regresa un paso, conserva las respuestas y deja cambiarlas', () => {
    let estado = responder(responder(estadoInicial(), 'objetivo', 'fuerza'), 'experiencia', 'nunca');
    expect(hayAtras(estado)).toBe(true);
    estado = atras(estado);
    expect(estado.paso).toBe(2);
    expect(estado.respuestas.experiencia).toBe('nunca');
    estado = atras(atras(estado));
    expect(estado.paso).toBe(1);
    estado = responder(estado, 'objetivo', 'salud');
    expect(estado.paso).toBe(2);
    expect(estado.respuestas).toEqual({ objetivo: 'salud', experiencia: 'nunca', lugar: null });
  });

  it('la barra dice «1 de 4» … «4 de 4»', () => {
    expect([1, 2, 3, 4].map(textoAvance)).toEqual(['1 de 4', '2 de 4', '3 de 4', '4 de 4']);
    expect([1, 2, 3, 4].map(porcentajeAvance)).toEqual([25, 50, 75, 100]);
  });
});

describe('WhatsApp opcional', () => {
  it('vacío es válido y se guarda como null', () => {
    expect(limpiarWhatsApp('')).toEqual({ ok: true, valor: null });
    expect(limpiarWhatsApp('   ')).toEqual({ ok: true, valor: null });
  });

  it('se guardan solo los dígitos, de 10 a 15', () => {
    expect(limpiarWhatsApp('5512345678')).toEqual({ ok: true, valor: '5512345678' });
    expect(limpiarWhatsApp('55 1234-5678')).toEqual({ ok: true, valor: '5512345678' });
    expect(limpiarWhatsApp('+52 (55) 1234 5678')).toEqual({ ok: true, valor: '525512345678' });
  });

  it('rechaza números cortos, largos o con letras', () => {
    expect(limpiarWhatsApp('123456789').ok).toBe(false);
    expect(limpiarWhatsApp('1234567890123456').ok).toBe(false);
    expect(limpiarWhatsApp('mi número').ok).toBe(false);
    expect(limpiarWhatsApp('55123456ab').ok).toBe(false);
  });
});

describe('fila del lead', () => {
  const respuestas = { objetivo: 'bajar_grasa', experiencia: 'menos_6_meses', lugar: 'gym' };

  it('lleva correo, respuestas, WhatsApp y los cuatro UTM', () => {
    expect(
      filaLead({
        correo: 'ana@correo.com',
        respuestas,
        whatsapp: '5512345678',
        utm: { utm_source: 'tiktok', utm_medium: 'bio', utm_campaign: 'yohan', utm_content: 'video-3' },
      }),
    ).toEqual({
      correo: 'ana@correo.com',
      origen: 'prueba-gratis',
      aviso_aceptado: true,
      objetivo: 'bajar_grasa',
      experiencia: 'menos_6_meses',
      lugar: 'gym',
      whatsapp: '5512345678',
      utm_source: 'tiktok',
      utm_medium: 'bio',
      utm_campaign: 'yohan',
      utm_content: 'video-3',
    });
  });

  it('recorta cada UTM a 80 caracteres, el máximo de la tabla', () => {
    const fila = filaLead({
      correo: 'ana@correo.com',
      respuestas,
      whatsapp: null,
      utm: { utm_campaign: 'x'.repeat(120), utm_source: 'tiktok' },
    });
    expect(fila.utm_campaign).toBe('x'.repeat(80));
    expect(fila.utm_source).toBe('tiktok');
  });

  it('sin UTM ni WhatsApp manda null, no cadenas vacías', () => {
    const fila = filaLead({ correo: 'ana@correo.com', respuestas, whatsapp: null, utm: {} });
    expect(fila.whatsapp).toBeNull();
    expect([fila.utm_source, fila.utm_medium, fila.utm_campaign, fila.utm_content]).toEqual([null, null, null, null]);
  });
});
