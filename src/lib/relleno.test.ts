import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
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
