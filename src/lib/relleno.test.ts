import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { formatearPrecio } from './formato';
import { datoListo, esPendiente } from './pendiente';

/** Textos de relleno que nunca deben llegar al HTML publicado. */
const RELLENO = ['[POR DEFINIR]', '[CONTENIDO POR YOHAN]', '[Duración', 'Foto de Yohan'] as const;

function archivosHtml(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosHtml(ruta);
    return entrada.name.endsWith('.html') ? [ruta] : [];
  });
}

describe('lo pendiente se oculta', () => {
  it('datoListo devuelve null para lo pendiente o vacío y el dato cuando ya existe', () => {
    expect(datoListo('[POR DEFINIR]')).toBeNull();
    expect(datoListo('[CONTENIDO POR YOHAN]')).toBeNull();
    expect(datoListo('')).toBeNull();
    expect(datoListo(null)).toBeNull();
    expect(datoListo('yohantrainer')).toBe('yohantrainer');
    expect(esPendiente('Cupo: [POR DEFINIR]')).toBe(true);
  });

  it('los precios llevan coma de miles', () => {
    expect(formatearPrecio(200)).toBe('$200 MXN');
    expect(formatearPrecio(1400)).toBe('$1,400 MXN');
    expect(formatearPrecio(2000)).toBe('$2,000 MXN');
  });
});

describe('HTML del build', () => {
  let salida = '';
  let paginas: string[] = [];

  beforeAll(() => {
    salida = mkdtempSync(join(tmpdir(), 'unkilomas-build-'));
    execFileSync(join('node_modules', '.bin', 'astro'), ['build', '--outDir', salida, '--silent'], {
      stdio: 'pipe',
    });
    paginas = archivosHtml(salida);
  }, 180_000);

  afterAll(() => {
    if (salida) rmSync(salida, { recursive: true, force: true });
  });

  it('revisa la portada, /coaching y /privacidad', () => {
    const rutas = paginas.map((pagina) => relative(salida, pagina).split('\\').join('/'));
    expect(rutas).toEqual(expect.arrayContaining(['index.html', 'coaching/index.html', 'privacidad/index.html']));
  });

  it('/coaching muestra la foto de Yohan, no un círculo de relleno', () => {
    const html = readFileSync(join(salida, 'coaching', 'index.html'), 'utf8');
    expect(html).not.toContain('Foto de Yohan');
    expect(html).not.toContain('foto-leyenda');
    expect(html).toMatch(/<span class="foto">\s*<img[^>]+yohan-hoy[^>]+\.webp/);
  });

  it('toda <img> tiene src y su archivo existe en el build', () => {
    const problemas: string[] = [];
    for (const pagina of paginas) {
      const html = readFileSync(pagina, 'utf8');
      for (const etiqueta of html.match(/<img\b[^>]*>/g) ?? []) {
        const src = /\ssrc="([^"]*)"/.exec(etiqueta)?.[1] ?? '';
        if (!src.trim()) {
          problemas.push(`${relative(salida, pagina)}: <img> sin src`);
          continue;
        }
        if (!src.startsWith('/')) continue;
        const archivo = join(salida, decodeURIComponent(src.split('?')[0] ?? ''));
        if (!existsSync(archivo) || statSync(archivo).size === 0) {
          problemas.push(`${relative(salida, pagina)}: falta ${src}`);
        }
      }
    }
    expect(problemas).toEqual([]);
  });

  it('ningún marco de foto queda vacío', () => {
    // Cada marco debe abrir directamente con su <img src="…">.
    const MARCOS = ['app-marco', 'yohan-marco', 'hero-sello', 'testimonio-foto', 'foto'];
    const vacios: string[] = [];
    let marcosVistos = 0;
    for (const pagina of paginas) {
      const html = readFileSync(pagina, 'utf8');
      for (const marco of MARCOS) {
        const abre = new RegExp(`<[a-z]+\\b[^>]*\\sclass="(?:[^"]*\\s)?${marco}(?:\\s[^"]*)?"[^>]*>`, 'g');
        for (const hallazgo of html.matchAll(abre)) {
          marcosVistos += 1;
          const sigue = html.slice((hallazgo.index ?? 0) + hallazgo[0].length);
          if (!/^\s*(?:<!--[\s\S]*?-->\s*)*<img\b[^>]*\ssrc="[^"]+"/.test(sigue)) {
            vacios.push(`${relative(salida, pagina)}: .${marco}`);
          }
        }
      }
    }
    expect(vacios).toEqual([]);
    // Hero, Quién es Yohan, tres pantallas de la app, sello de /coaching y testimonios.
    expect(marcosVistos).toBeGreaterThanOrEqual(8);
  });

  it('las tres pantallas de la app salen antes del cuestionario', () => {
    const html = readFileSync(join(salida, 'index.html'), 'utf8');
    expect(html.match(/class="app-marco"/g)).toHaveLength(3);
    expect(html.indexOf('class="app-muestra"')).toBeGreaterThan(-1);
    expect(html.indexOf('class="app-muestra"')).toBeLessThan(html.indexOf('id="form-correo"'));
  });

  it('sin WhatsApp del coaching, /coaching no muestra el formulario previo', async () => {
    const { sitio } = await import('../config/sitio');
    if (/^\d{8,15}$/.test(sitio.coaching.whatsapp)) return;
    const html = readFileSync(join(salida, 'coaching', 'index.html'), 'utf8');
    expect(html).not.toContain('id="filtro"');
    expect(html).not.toContain('aparece el botón para escribirle');
    expect(html).toContain('Empieza con la prueba gratis');
  });

  it('la canónica y Open Graph apuntan a https://www.unkilomas.com', () => {
    for (const [archivo, ruta] of [
      ['index.html', '/'],
      ['coaching/index.html', '/coaching/'],
      ['privacidad/index.html', '/privacidad/'],
    ] as const) {
      const html = readFileSync(join(salida, archivo), 'utf8');
      const url = `https://www.unkilomas.com${ruta}`;
      expect(html).toContain(`<link rel="canonical" href="${url}">`);
      expect(html).toContain(`<meta property="og:url" content="${url}">`);
      expect(html).toContain('<meta property="og:image" content="https://www.unkilomas.com/og.png">');
      expect(html).not.toContain('vercel.app');
    }
  });

  it('«Entrar» lleva a la plataforma y el aviso publica lo redactado, con «Responsable» y su domicilio', () => {
    const portada = readFileSync(join(salida, 'index.html'), 'utf8');
    expect(portada).toContain('href="https://app.unkilomas.com/entrar"');
    const aviso = readFileSync(join(salida, 'privacidad', 'index.html'), 'utf8');
    for (const id of ['responsable', 'datos', 'finalidades', 'transferencias', 'arco', 'cambios']) {
      expect(aviso).toContain(`<h2 id="${id}">`);
    }
    expect(aviso).toContain('Privada de la Tercera Norte 2040');
    expect(aviso).not.toContain('Estamos terminando este aviso');
  });

  it('sin canal de vídeos, «Aprende con Papoi y Youssef» no enlaza a TikTok', async () => {
    const { sitio } = await import('../config/sitio');
    const portada = readFileSync(join(salida, 'index.html'), 'utf8');
    if (datoListo(sitio.canalVideos.tiktok)) {
      expect(portada).toContain(`Síguelos en TikTok @${sitio.canalVideos.tiktok}`);
    } else {
      expect(portada).not.toContain('Síguelos en TikTok');
    }
  });

  it('con el captcha apagado no hay script ni widget de Turnstile en ninguna página', async () => {
    const { captchaListo } = await import('../config/sitio');
    if (captchaListo()) return;
    for (const pagina of paginas) {
      const html = readFileSync(pagina, 'utf8');
      expect(html).not.toContain('challenges.cloudflare.com');
      expect(html).not.toContain('captcha-widget');
      expect(html).not.toContain('captchaToken');
    }
  });

  it('no contiene textos de relleno', () => {
    const hallazgos = paginas.flatMap((pagina) => {
      const html = readFileSync(pagina, 'utf8');
      return RELLENO.filter((texto) => html.includes(texto)).map(
        (texto) => `${relative(salida, pagina)}: ${texto}`,
      );
    });
    expect(hallazgos).toEqual([]);
  });

  it('no dice «certificado» mientras el certificado de Yohan esté pendiente', async () => {
    const { sitio } = await import('../config/sitio');
    if (datoListo(sitio.yohan.certificado)) return;
    const conCertificado = paginas.filter((pagina) => /certificad/i.test(readFileSync(pagina, 'utf8')));
    expect(conCertificado.map((pagina) => relative(salida, pagina))).toEqual([]);
  });
});
