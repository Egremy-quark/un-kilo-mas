import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const ANCHOS = [
  { nombre: '375', width: 375, height: 812 },
  { nombre: '390', width: 390, height: 844 },
  { nombre: '1280', width: 1280, height: 900 },
  { nombre: '1440', width: 1440, height: 900 },
] as const;

async function listo(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(
    () =>
      Promise.race([
        document.fonts.ready,
        new Promise((resolver) => {
          window.setTimeout(resolver, 4000);
        }),
      ]),
  );
}

/**
 * Las fotos van con carga diferida y, en escritorio, las secciones entran al asomarse.
 * Antes de una captura de página completa se recorre la página, como haría una persona,
 * y se comprueba que ninguna imagen quedó sin cargar.
 */
async function cargarTodo(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(async () => {
    const pausa = (ms: number) => new Promise((resolver) => window.setTimeout(resolver, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(window.innerHeight * 0.6)) {
      window.scrollTo(0, y);
      await pausa(60);
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await Promise.all(
      Array.from(document.images).map((imagen) => {
        imagen.loading = 'eager';
        return imagen.complete
          ? null
          : new Promise((resolver) => {
              imagen.addEventListener('load', resolver, { once: true });
              imagen.addEventListener('error', resolver, { once: true });
            });
      }),
    );
    window.scrollTo(0, 0);
    await pausa(450);
  });
  const rotas = await page.evaluate(() =>
    Array.from(document.images)
      .filter((imagen) => !imagen.getAttribute('src') || imagen.naturalWidth === 0)
      .map((imagen) => imagen.getAttribute('src') ?? '(sin src)'),
  );
  expect(rotas, 'imágenes sin cargar').toEqual([]);
}

test.beforeAll(async () => {
  await mkdir('capturas', { recursive: true });
});

test('páginas y calculadoras con resultado', async ({ page }) => {
  test.setTimeout(180_000);
  for (const vista of ANCHOS) {
    await page.setViewportSize({ width: vista.width, height: vista.height });
    await page.goto('/');
    await listo(page);
    await expect(page).toHaveTitle(/Llega al gym/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('sabiendo qué hacer');
    await expect(page.getByRole('link', { name: 'Empieza gratis' }).first()).toBeVisible();
    await expect(page.getByText('[Se activa cuando esté el aviso de privacidad]')).toBeHidden();
    await expect(page.locator('main')).not.toContainText(/\[POR DEFINIR\]|\[CONTENIDO POR YOHAN\]|\[Duración/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await cargarTodo(page);
    // «Así se ve la app» va antes del cuestionario y sus tres pantallas se ven.
    await expect(page.locator('.app-marco img')).toHaveCount(3);
    expect(
      await page.evaluate(() => {
        const app = document.querySelector('.app-muestra');
        const form = document.getElementById('form-correo');
        return Boolean(app && form && app.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING);
      }),
    ).toBe(true);
    await expect(page.locator('#coaching')).not.toContainText('MXN');
    await page.screenshot({ path: `capturas/inicio-${vista.nombre}.png`, fullPage: true });
  }

  for (const vista of ANCHOS) {
    await page.setViewportSize({ width: vista.width, height: vista.height });
    await page.goto('/#1rm');
    await listo(page);
    await page.locator('#peso-1rm').fill('100');
    await page.locator('#reps-1rm').fill('5');
    await page.locator('#form-1rm').getByRole('button', { name: 'Calcular' }).click();
    await expect(page.locator('#resultado-cifra')).toHaveAttribute('data-valor', '115');
    await expect(page.locator('#resultado-unidad')).toHaveText('kg');
    await expect(page.locator('#resultado-explicacion')).toContainText('Epley y Brzycki');
    await expect(page.locator('#resultado-vivo')).toContainText(
      'Promedio 114.6 kg, redondeado a 115 kg para poder cargarlo',
    );
    await page.screenshot({ path: `capturas/1rm-${vista.nombre}.png`, fullPage: true });
  }

  const descarga1rm = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Compartir resultado' }).click();
  await (await descarga1rm).saveAs('capturas/tarjeta-1rm.png');

  for (const vista of ANCHOS) {
    await page.setViewportSize({ width: vista.width, height: vista.height });
    await page.goto('/#proteina');
    await listo(page);
    await page.locator('#peso-proteina').fill('80');
    await page.locator('#form-proteina').getByRole('radio', { name: 'Mantener' }).check();
    await page.locator('#form-proteina').getByRole('button', { name: 'Calcular' }).click();
    await expect(page.locator('#resultado-cifra')).toHaveAttribute('data-valor', '130');
    await expect(page.locator('#resultado-vivo')).toContainText('Entre 130 y 175 g al día');
    await page.screenshot({ path: `capturas/proteina-${vista.nombre}.png`, fullPage: true });
  }

  const descargaProteina = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Compartir resultado' }).click();
  await (await descargaProteina).saveAs('capturas/tarjeta-proteina.png');

  for (const vista of ANCHOS) {
    await page.setViewportSize({ width: vista.width, height: vista.height });
    await page.goto('/#calorias');
    await listo(page);
    const form = page.locator('#form-calorias');
    await form.getByRole('radio', { name: 'Hombre' }).check();
    await page.locator('#edad').fill('30');
    await page.locator('#peso-calorias').fill('80');
    await page.locator('#estatura').fill('175');
    await page.locator('#actividad').selectOption('moderado');
    await form.getByRole('button', { name: 'Calcular' }).click();
    await expect(page.locator('#resultado-cifra')).toHaveAttribute('data-valor', '2710');
    await expect(page.locator('#resultado-unidad')).toHaveText('kcal');
    await page.screenshot({ path: `capturas/calorias-${vista.nombre}.png`, fullPage: true });
  }

  const descargaCalorias = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Compartir resultado' }).click();
  await (await descargaCalorias).saveAs('capturas/tarjeta-calorias.png');

  for (const vista of ANCHOS) {
    await page.setViewportSize({ width: vista.width, height: vista.height });
    await page.goto('/coaching');
    await listo(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Yohan');
    // Sin WhatsApp del coaching no hay formulario que no lleve a nada: va la prueba gratis.
    await expect(page.locator('#filtro')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Empieza con la prueba gratis' })).toHaveAttribute('href', '/#empieza');
    await expect(page.getByRole('link', { name: /TikTok de Yohan/ })).toBeVisible();
    await cargarTodo(page);
    await page.screenshot({ path: `capturas/coaching-${vista.nombre}.png`, fullPage: true });
  }

  for (const vista of ANCHOS) {
    await page.setViewportSize({ width: vista.width, height: vista.height });
    await page.goto('/privacidad');
    await listo(page);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('privacidad');
    await cargarTodo(page);
    await page.screenshot({ path: `capturas/privacidad-${vista.nombre}.png`, fullPage: true });
  }
});

/** Nada de la cabecera se sale de la pantalla ni se encima. */
async function sinDesbordeCabecera(page: import('@playwright/test').Page): Promise<void> {
  const problemas = await page.evaluate(() => {
    const visibles = Array.from(document.querySelectorAll<HTMLElement>('.cabecera-interior > *, .cabecera-nav > a'))
      .filter((nodo) => !nodo.classList.contains('cabecera-nav') && nodo.getClientRects().length > 0)
      .map((nodo) => ({ texto: nodo.textContent?.trim() || nodo.className, caja: nodo.getBoundingClientRect() }));
    const fuera = visibles.filter((v) => v.caja.left < 0 || v.caja.right > window.innerWidth + 0.5).map((v) => v.texto);
    const encimados: string[] = [];
    visibles.forEach((a, i) => {
      visibles.slice(i + 1).forEach((b) => {
        if (a.caja.left < b.caja.right - 0.5 && b.caja.left < a.caja.right - 0.5) encimados.push(`${a.texto} / ${b.texto}`);
      });
    });
    return [...fuera, ...encimados];
  });
  expect(problemas, 'cabecera encimada o fuera de pantalla').toEqual([]);
}

const FINAL = 'Revisa tu correo: te mandamos el enlace para entrar.';
const PRONTO = 'El registro abre muy pronto.';

test('formulario y cabecera a 390 y 1440', async ({ page }) => {
  for (const vista of [
    { nombre: '390', width: 390, height: 844 },
    { nombre: '1440', width: 1440, height: 900 },
  ] as const) {
    await page.setViewportSize({ width: vista.width, height: vista.height });
    await page.goto('/');
    await listo(page);
    // «Entrar» lleva a la plataforma: en la cabecera desde 960 px y en el pie en celular.
    const entrar = page.locator(vista.width >= 960 ? '.cabecera-entrar' : '.pie-entrar');
    await expect(entrar).toBeVisible();
    await expect(entrar).toHaveText('Entrar');
    await expect(entrar).toHaveAttribute('href', 'https://app.unkilomas.com/entrar');
    await expect(page.locator(vista.width >= 960 ? '.pie-entrar' : '.cabecera-entrar')).toBeHidden();
    await sinDesbordeCabecera(page);
    await page.locator('.cabecera').screenshot({ path: `capturas/cabecera-con-entrar-${vista.nombre}.png` });
    await page.locator('.pie').screenshot({ path: `capturas/pie-con-entrar-${vista.nombre}.png` });

    // Cuestionario: una pregunta por pantalla, barra de avance y «Atrás».
    const form = page.locator('#form-correo');
    const atras = form.getByRole('button', { name: 'Atrás' });
    const sinDesborde = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await form.scrollIntoViewIfNeeded();

    await expect(form.locator('#pasos-texto')).toHaveText('1 de 4');
    await expect(form.getByText('¿Qué buscas?')).toBeVisible();
    await expect(atras).toBeHidden();
    await expect(form.locator('select')).toHaveCount(0);
    await form.screenshot({ path: `capturas/formulario-paso-1-${vista.nombre}.png` });
    await form.getByRole('button', { name: 'Ganar músculo' }).click();

    await expect(form.locator('#pasos-texto')).toHaveText('2 de 4');
    await expect(form.getByText('¿Cuánto llevas entrenando?')).toBeVisible();
    await expect(atras).toBeVisible();
    await sinDesborde();
    await form.screenshot({ path: `capturas/formulario-paso-2-${vista.nombre}.png` });

    // «Atrás» conserva la respuesta y deja cambiarla.
    await atras.click();
    await expect(form.locator('#pasos-texto')).toHaveText('1 de 4');
    await expect(form.getByRole('button', { name: 'Ganar músculo' })).toHaveAttribute('aria-pressed', 'true');
    await form.getByRole('button', { name: 'Bajar grasa' }).click();
    await form.getByRole('button', { name: 'Nunca he entrenado' }).click();

    await expect(form.locator('#pasos-texto')).toHaveText('3 de 4');
    await expect(form.getByText('¿Dónde vas a empezar?')).toBeVisible();
    await sinDesborde();
    await form.screenshot({ path: `capturas/formulario-paso-3-${vista.nombre}.png` });
    await form.getByRole('button', { name: 'En casa' }).click();

    await expect(form.locator('#pasos-texto')).toHaveText('4 de 4');
    await expect(form.getByLabel('Correo')).toBeVisible();
    await expect(form.getByLabel(/WhatsApp/)).toBeVisible();
    await expect(form.getByText('Para avisarte de tu rutina.')).toBeVisible();
    await sinDesborde();
    // Captcha apagado: ni script ni widget.
    await expect(page.locator('script[src*="challenges.cloudflare.com"]')).toHaveCount(0);
    await expect(page.locator('#captcha-widget')).toHaveCount(0);
    // El hueco del widget (.captcha) da los 300 px del tamaño flexible sin salirse de la tarjeta.
    const hueco = await page.evaluate(() => {
      const boton = document.getElementById('paso-enviar')!;
      const prueba = document.createElement('div');
      prueba.className = 'captcha';
      boton.before(prueba);
      const caja = prueba.getBoundingClientRect();
      const tarjeta = document.getElementById('form-correo')!.getBoundingClientRect();
      prueba.remove();
      return { ancho: caja.width, dentro: caja.left >= tarjeta.left && caja.right <= tarjeta.right };
    });
    expect(hueco.ancho).toBeGreaterThanOrEqual(300);
    expect(hueco.dentro).toBe(true);
    await sinDesborde();
    await form.screenshot({ path: `capturas/formulario-paso-4-${vista.nombre}.png` });

    // Validaciones del último paso.
    const estado = form.locator('#cuenta-estado');
    await form.getByRole('button', { name: 'Empieza gratis' }).click();
    await expect(estado).toHaveText('Escribe un correo válido, por ejemplo ana@correo.com.');
    await form.getByLabel('Correo').fill('ana@correo.com');
    await form.getByLabel(/WhatsApp/).fill('12345');
    await form.getByRole('button', { name: 'Empieza gratis' }).click();
    await expect(estado).toHaveText('Escribe tu WhatsApp con 10 dígitos, o déjalo vacío.');
    await form.screenshot({ path: `capturas/formulario-error-${vista.nombre}.png` });
    await form.getByLabel(/WhatsApp/).fill('55 1234 5678');
    await form.getByRole('button', { name: 'Empieza gratis' }).click();
    await expect(estado).toHaveText('Para enviarlo, acepta el aviso de privacidad.');
    await form.getByRole('checkbox').check();

    // El registro sigue apagado (CLAUDE.md, «Estado»): no se envía nada a Supabase.
    const peticiones: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('supabase')) peticiones.push(r.url());
    });
    await form.getByRole('button', { name: 'Empieza gratis' }).click();
    await expect(estado).toHaveText(PRONTO);
    expect(peticiones).toEqual([]);

    // Mensaje final, como se verá con el registro encendido.
    await page.evaluate((texto) => {
      document.getElementById('form-correo')?.classList.add('form-rutina-enviado');
      const nodo = document.getElementById('cuenta-estado');
      if (nodo) {
        nodo.classList.remove('estado-error');
        nodo.textContent = texto;
      }
    }, FINAL);
    await form.screenshot({ path: `capturas/formulario-exito-${vista.nombre}.png` });
  }
});
