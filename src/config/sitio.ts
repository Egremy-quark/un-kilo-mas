export interface PreguntaFiltro {
  id: string;
  etiqueta: string;
  tipo: 'opciones' | 'texto';
  opciones?: string[];
}

export interface SeccionPrivacidad {
  id: string;
  titulo: string;
  texto: string;
}

export interface Testimonio {
  nombre: string;
  perfil: string;
  texto: string;
  tiempo: string;
  foto: string;
  autorizado: boolean;
}

export interface Sitio {
  nombre: string;
  /** Dominio canónico, con «www.» (unkilomas.com redirige a www). Como texto se muestra con `dominioVisible()`. */
  dominio: string;
  /** Subdominio de la plataforma. Mientras sea [POR DEFINIR], no hay «Entrar» ni envío. */
  urlPlataforma: string;
  instagramMarca: string;
  /** Canal propio de «Aprende con Papoi y Youssef». Usuario sin @. Mientras sea [POR DEFINIR], no hay enlace. */
  canalVideos: {
    tiktok: string;
  };
  yohan: {
    /** Usuario de TikTok, sin @. Se muestra antes que Instagram. Si vale [POR DEFINIR], no se muestra. */
    tiktok: string;
    instagram: string;
    /** Quién lo certifica. Mientras sea [POR DEFINIR], el sitio no dice «certificado». */
    certificado: string;
    historia: {
      titulo: string;
      parrafos: string[];
      aprobadaPorYohan: boolean;
    };
  };
  correo: {
    activo: boolean;
  };
  nutricion: {
    activo: boolean;
  };
  mostrarHojaDeRuta: boolean;
  programa: {
    rutina02Nombre: string;
  };
  testimonios: Testimonio[];
  /**
   * Precios en pesos mexicanos. Son los mismos de la plataforma
   * (unKiloMasAPP/src/config/plataforma.ts): si cambian allá, se cambian aquí.
   */
  planes: {
    prueba: { dias: number };
    rutaMensual: { precio: number; mesesAprox: number };
    rutaCompleta: { precio: number };
    coaching: { precio: number };
  };
  coaching: {
    /** Lugares disponibles. Mientras sea [POR DEFINIR], no se muestra. El precio va en `planes`. */
    cupo: string;
    /** Número con código de país, solo dígitos. Mientras sea placeholder, WhatsApp queda desactivado. */
    whatsapp: string;
    incluye: {
      programas: string;
      mesociclos: string;
      nutricion: string;
      tecnica: string;
    };
    preguntasFiltro: PreguntaFiltro[];
  };
  calculadoras: {
    mostrarTablaCargas: boolean;
    porcentajesCargas: number[];
    mostrarObjetivosCalorias: boolean;
    proteina: {
      minimo: number;
      maximo: number;
      comidaMexicana: string;
    };
  };
  privacidad: {
    secciones: SeccionPrivacidad[];
  };
  captcha: {
    /** Cloudflare Turnstile. Solo cuenta si además hay `siteKey`: ver `captchaListo()`. */
    activo: boolean;
    /** Clave PÚBLICA del sitio en Turnstile. La secreta nunca va aquí: se pone en Supabase. */
    siteKey: string;
  };
}

/** Único lugar para el nombre de trabajo y para todo lo que aún no está decidido. */
export const sitio: Sitio = {
  nombre: 'Un Kilo Más',
  dominio: 'www.unkilomas.com',
  urlPlataforma: 'https://app.unkilomas.com',
  instagramMarca: '[POR DEFINIR]',
  canalVideos: {
    tiktok: '[POR DEFINIR]',
  },
  yohan: {
    tiktok: 'yohantrainer',
    instagram: 'yohantrainer',
    certificado: '[POR DEFINIR]',
    historia: {
      titulo: '¿Quién soy yo para enseñarte a entrenar?',
      aprobadaPorYohan: true,
      parrafos: [
        'Mi propia rata de laboratorio. Empecé a entrenar a los 15 años, en un pueblito donde no tenía quién me enseñara. Tuve que aprender por mi cuenta a entrenar y a alimentarme, mientras luchaba con mi tendencia a subir de peso.',
        'Después entré a estudiar una ingeniería que odiaba y me quitaba todo el día. Como tampoco veía los resultados que quería, decidí estudiar Entrenamiento Deportivo al mismo tiempo. ¡Fue una locura! Estudiaba dos carreras, entrenaba y aprendía muchísimo sobre lo que más me apasionaba. Pero, sobre todo, aprendí algo fundamental: cómo adaptar el entrenamiento a mi vida, y no mi vida al entrenamiento. Hoy, esa es una de las bases de mi trabajo.',
        'Al terminar ambas carreras me metí a estudiar Nutrición. En esa etapa me preparé a mí mismo y a otros atletas para competir en culturismo natural, sin dejar de lado nuestras vidas. Hoy me dedico a enseñar a entrenar y a alimentarse. Y aunque parezca que vivo en el gimnasio, ¡a mí nadie me paga por hacer mis entrenamientos! Así que sigo haciendo lo mismo que aprendí desde adolescente: organizar mi vida y la de mis atletas para que el entrenamiento sea algo que podamos mantener durante años, sin renunciar a todo lo demás.',
      ],
    },
  },
  /**
   * Mientras sea false, o falte urlPlataforma, o el aviso tenga [POR DEFINIR],
   * el formulario se ve pero no envía. En México no se recogen correos sin aviso.
   */
  correo: {
    activo: true,
  },
  nutricion: {
    activo: false,
  },
  mostrarHojaDeRuta: false,
  programa: {
    rutina02Nombre: 'Aprender a moverse',
  },
  testimonios: [
    {
      nombre: 'Janeth',
      perfil: 'Madre de 6 hijos',
      texto: 'Entrena 3 veces por semana y es muy disciplinada con su alimentación.',
      tiempo: 'Llevamos 6 años entrenando juntos.',
      foto: 'janeth.jpg',
      autorizado: true,
    },
    {
      nombre: 'Erick',
      perfil: 'Contador',
      texto: 'Contador por la tarde, atleta por la noche.',
      tiempo: 'Llevamos 5 años entrenando juntos.',
      foto: 'erick.jpg',
      autorizado: true,
    },
    {
      nombre: 'Jimena',
      perfil: 'Maestra de tiempo completo',
      texto: 'Entrena 3 veces por semana, 4 en vacaciones.',
      tiempo: 'Su cambio, en menos de un año.',
      foto: 'jimena.jpg',
      autorizado: true,
    },
    {
      nombre: 'Deisy',
      perfil: 'Mamá y cosmetóloga',
      texto: 'Va al gym 4 veces por semana.',
      tiempo: 'Llevamos 5 años entrenando juntos.',
      foto: 'deisy.jpg',
      autorizado: true,
    },
    {
      nombre: 'Luz',
      perfil: 'Trabaja sentada en un consultorio todo el día',
      texto: 'Muy temprano, 3 veces por semana, se vuelve una diosa de las pesas.',
      tiempo: 'Llevamos 4 años entrenando juntos.',
      foto: 'luz.jpg',
      autorizado: true,
    },
    {
      nombre: 'César',
      perfil: 'Profesor de primaria',
      texto: 'Por la tarde, 4 veces por semana, se convierte en un monstruo de las pesas.',
      tiempo: 'Llevamos 5 años entrenando juntos.',
      foto: 'cesar.jpg',
      autorizado: true,
    },
  ],
  planes: {
    prueba: { dias: 30 },
    rutaMensual: { precio: 200, mesesAprox: 8 },
    rutaCompleta: { precio: 1400 },
    coaching: { precio: 2000 },
  },
  coaching: {
    cupo: '[POR DEFINIR]',
    whatsapp: '[POR DEFINIR]',
    incluye: {
      programas: '[CONTENIDO POR YOHAN]',
      mesociclos: '[CONTENIDO POR YOHAN]',
      nutricion: '[CONTENIDO POR YOHAN]',
      tecnica: '[CONTENIDO POR YOHAN]',
    },
    preguntasFiltro: [
      {
        id: 'dias',
        etiqueta: '¿Cuántos días a la semana puedes entrenar?',
        tipo: 'opciones',
        opciones: ['2', '3', '4', '5 o más'],
      },
      {
        id: 'experiencia',
        etiqueta: '¿Cuál es tu experiencia entrenando?',
        tipo: 'opciones',
        opciones: ['Empiezo desde cero', 'Llevo unos meses', 'Llevo más de un año'],
      },
      {
        id: 'objetivo',
        etiqueta: '¿Qué quieres lograr?',
        tipo: 'texto',
      },
      {
        id: 'lesiones',
        etiqueta: '¿Tienes alguna lesión o molestia?',
        tipo: 'texto',
      },
      {
        id: 'ciudad',
        etiqueta: '¿En qué ciudad estás?',
        tipo: 'texto',
      },
    ],
  },
  calculadoras: {
    mostrarTablaCargas: true,
    porcentajesCargas: [70, 75, 80, 85],
    mostrarObjetivosCalorias: false,
    proteina: {
      minimo: 1.6,
      maximo: 2.2,
      comidaMexicana: '[CONTENIDO POR YOHAN]',
    },
  },
  /**
   * Aviso de privacidad. Si el domicilio vuelve a [POR DEFINIR],
   * «Responsable» se oculta y el formulario deja de enviar.
   */
  privacidad: {
    secciones: [
      {
        id: 'responsable',
        titulo: 'Responsable',
        texto:
          'Alfredo Egremy Elias es el responsable de tus datos personales en Un Kilo Más (unkilomas.com y app.unkilomas.com). Domicilio: Privada de la Tercera Norte 2040, colonia Santos, Tuxtla Gutiérrez, Chiapas, C.P. 29040. Para cualquier tema de privacidad escribe a hola@unkilomas.com.',
      },
      {
        id: 'datos',
        titulo: 'Datos que se recogen',
        texto:
          'Cuando te registras a la prueba gratis te pedimos tu correo electrónico y, si quieres, tu WhatsApp. También guardamos tus respuestas del cuestionario (qué buscas, cuánto llevas entrenando y dónde vas a empezar) y desde qué enlace llegaste, por ejemplo el perfil de TikTok de Yohan. No pedimos datos sensibles. Las calculadoras funcionan en tu navegador: lo que escribes en ellas no se guarda. Un Kilo Más es para mayores de 18 años.',
      },
      {
        id: 'finalidades',
        titulo: 'Para qué se usan',
        texto:
          'Necesarias, sin ellas no podemos darte el servicio: crear tu cuenta de prueba, mandarte el enlace para entrar a la app y recomendarte por dónde empezar según tus respuestas. Adicionales, a las que puedes negarte: escribirte por correo o WhatsApp sobre el coaching y novedades de Un Kilo Más, y saber desde qué redes llega la gente para mejorar el contenido. Si no quieres las adicionales, escríbenos a hola@unkilomas.com; eso no afecta tu cuenta.',
      },
      {
        id: 'transferencias',
        titulo: 'Con quién se comparten',
        texto:
          'No vendemos ni cedemos tus datos. Los ve solo el equipo de Un Kilo Más (Alfredo y Yohan). Para que el sitio y la app funcionen usamos proveedores que los guardan o procesan por nuestra cuenta: Supabase (base de datos y cuentas), Resend (envío de correos) y Vercel (alojamiento). Algunos de sus servidores están fuera de México.',
      },
      {
        id: 'arco',
        titulo: 'Derechos ARCO',
        texto:
          'Puedes pedir acceder a tus datos, corregirlos, cancelarlos u oponerte a su uso, y también revocar tu consentimiento. Escribe a hola@unkilomas.com con tu nombre, el correo con el que te registraste y lo que necesitas. Te respondemos en un máximo de 20 días hábiles. Si crees que no atendimos bien tu solicitud, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno.',
      },
      {
        id: 'cambios',
        titulo: 'Cambios a este aviso',
        texto:
          'Si cambiamos este aviso, publicaremos la versión nueva en unkilomas.com/privacidad con su fecha. Última actualización: 4 de diciembre de 2026.',
      },
    ],
  },
  captcha: {
    activo: false,
    siteKey: '[POR DEFINIR]',
  },
};

/** El dominio como se le muestra al visitante: sin «www.». */
export function dominioVisible(dominio: string = sitio.dominio): string {
  return dominio.replace(/^https?:\/\//, '').replace(/^www\./, '');
}

const seccionPendiente = (seccion: SeccionPrivacidad) => seccion.texto.includes('[POR DEFINIR]');

/** Las secciones del aviso que se publican: las que ya no traen nada pendiente. */
export function seccionesAvisoVisibles(
  secciones: SeccionPrivacidad[] = sitio.privacidad.secciones,
): SeccionPrivacidad[] {
  return secciones.filter((seccion) => seccion.texto.trim() && !seccionPendiente(seccion));
}

export function avisoPrivacidadListo(secciones: SeccionPrivacidad[] = sitio.privacidad.secciones): boolean {
  return !secciones.some(seccionPendiente);
}

export function urlPlataformaLista(): boolean {
  return !sitio.urlPlataforma.includes('[POR DEFINIR]') && /^https:\/\//.test(sitio.urlPlataforma);
}

/** El formulario envía solo con interruptor, aviso listo y URL de la plataforma. */
export function capturaCorreoVisible(): boolean {
  return sitio.correo.activo && avisoPrivacidadListo() && urlPlataformaLista();
}

/** Con esto en true se carga Turnstile, se muestra el widget y signInWithOtp manda captchaToken. */
export function captchaListo(captcha: Sitio['captcha'] = sitio.captcha): boolean {
  const clave = captcha.siteKey.trim();
  return captcha.activo && clave.length > 0 && !clave.includes('[POR DEFINIR]');
}

export function testimoniosAutorizados(): Testimonio[] {
  return sitio.testimonios.filter((item) => item.autorizado);
}
