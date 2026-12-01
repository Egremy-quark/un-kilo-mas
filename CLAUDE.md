# Un Kilo Más · landing pública

Contexto para Claude Code. Léelo antes de tocar nada; también aplica `AGENTS.md`. Si algo aquí ya no es cierto, corrígelo en este archivo.

## Qué es

Sitio público de la marca de fitness de Alfredo (tecnología, vídeos) y Yohan (criterio: programas, nutrición, coaching).
Marketing, calculadoras y el formulario que crea la **cuenta de prueba gratis** en la plataforma.
La app con login es otro repo: `~/Desktop/unKiloMasAPP` (Next.js). Comparten el mismo Supabase y **ese repo es el dueño del esquema**: no crear tablas ni migraciones desde aquí.

- Producción: https://un-kilo-mas.vercel.app (proyecto Vercel `un-kilo-mas`, scope `egremyquarks-projects`)
- GitHub: `Egremy-quark/un-kilo-mas`. **GitHub no publica solo**; se publica con `npx vercel --prod --yes --scope egremyquarks-projects`.
- Supabase: proyecto `irclzeegviwleaxpjeay`. **Es la base de PRUEBAS** aunque en Supabase se llame «Egremy-quark's Project» (se decidió no renombrarlo). Todavía no existe la base de producción.

## Stack

Astro 7, 100 % estático (`output: 'static'`), sin servidor ni clave de servicio. `@supabase/supabase-js` solo en el navegador con la clave pública. Vitest + Playwright.

```bash
npm run dev        # o: astro dev --background (ver AGENTS.md)
npm test           # vitest: cálculos y cuenta
npm run build
npm run capturas   # build + playwright
```

## Dónde está cada cosa

- `src/config/sitio.ts`: **todo lo configurable y lo pendiente** (dominio, URL de la plataforma, Instagram, coaching, testimonios, calculadoras, aviso de privacidad, captcha). Lo que vale `[POR DEFINIR]` no se muestra.
- `src/datos/programa.ts`: Rutina 01 «Base articular» (casa, sin equipo) y Rutina 02 (gimnasio). Programa de principiantes de Yohan.
- `src/pages/`: `index.astro` (portada, calculadoras 1RM / proteína / calorías), `coaching.astro`, `privacidad.astro`.
- `src/components/`: secciones de la portada (Hero, TresPasos, Testimonios, Comparativa, QuienEsYohan, Preguntas, FormularioRutina…).
- `src/lib/cuenta.ts`: crea la cuenta de prueba con `signInWithOtp` (enlace mágico). No manda rol ni plan; la plataforma los asigna.
- `src/lib/calculos.ts`: fórmulas de las calculadoras (con pruebas).
- `boceto/`: diseño aprobado. `capturas/`: las de la raíz ya están en git (salida de Playwright, 14 y 15 nov). `antes/`, `despues/` y las copias del boceto se quedan en la máquina: la carpeta está en `.gitignore` para no subir más. `antes/` y `despues/` no se regeneran con `npm run capturas`.

## Estado (30 nov 2026)

El formulario **todavía no envía**. Solo envía cuando se cumplen las tres:
1. `correo.activo = true` (hoy `false`),
2. el aviso de privacidad no tiene `[POR DEFINIR]` (hoy está todo pendiente),
3. `urlPlataforma` es una URL `https://` (hoy `[POR DEFINIR]`; la app vive en https://un-kilo-mas-app.vercel.app).

También pendientes: dominio, Instagram de la marca, certificado de Yohan, cupo, precio y WhatsApp del coaching. Turnstile preparado y apagado. Los testimonios publicados están marcados como autorizados.

`supabase/migrations/20261114180000_app_trackeo.sql` es el trackeo viejo, ya reemplazado por el esquema de la plataforma. No aplicarlo.

## Reglas para trabajar aquí

- Mantener el sitio estático. Nada de clave de servicio ni rutas de servidor.
- Textos en español de México. No publicar datos de Yohan (historia, certificado, foto) que él no haya aprobado.
- Coincidir con el boceto aprobado; movimiento suave y respetar el ritmo en celular.
- Nada a producción sin el OK de Alfredo, aunque `AGENTS.md` diga publicar tras cada cambio.
