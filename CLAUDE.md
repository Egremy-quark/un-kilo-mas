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
npm test           # vitest: cálculos, cuenta, cuestionario, UTM y relleno (este último compila el sitio)
npm run build
npm run capturas   # build + playwright
```

## Dónde está cada cosa

- `src/config/sitio.ts`: **todo lo configurable y lo pendiente** (dominio, URL de la plataforma, Instagram, coaching, testimonios, calculadoras, aviso de privacidad, captcha). Lo que vale `[POR DEFINIR]` no se muestra.
- `src/datos/programa.ts`: Rutina 01 «Base articular» (casa, sin equipo) y Rutina 02 (gimnasio). Programa de principiantes de Yohan.
- `src/pages/`: `index.astro` (portada, calculadoras 1RM / proteína / calorías), `coaching.astro`, `privacidad.astro`.
- `src/components/`: secciones de la portada (Hero, TresPasos, Testimonios, RamaRutina con AppMuestra, Comparativa, Planes, CoachingBloque, QuienEsYohan, Preguntas, FormularioRutina…).
- `src/lib/cuenta.ts`: crea la cuenta de prueba con `signInWithOtp` (enlace mágico). No manda rol ni plan; la plataforma los asigna.
- `src/lib/calculos.ts`: fórmulas de las calculadoras (con pruebas).
- `boceto/`: diseño aprobado. `capturas/`: las de la raíz ya están en git (salida de Playwright, 14 y 15 nov). `antes/`, `despues/` y las copias del boceto se quedan en la máquina: la carpeta está en `.gitignore` para no subir más. `antes/` y `despues/` no se regeneran con `npm run capturas`.

## Estado (2 dic 2026)

Tarea L1 hecha (landing lista para el tráfico del TikTok de Yohan), **sin publicar**:

- **Nada de relleno a la vista.** Lo pendiente se oculta con `datoListo()` de `src/lib/pendiente.ts` (el dato o el renglón entero). `src/lib/relleno.test.ts` compila el sitio y falla si el HTML trae `[POR DEFINIR]`, `[CONTENIDO POR YOHAN]` o `[Duración`, o si dice «certificado» con el certificado pendiente.
- **Planes y precios** (`Planes.astro`, antes de «Entrena con Yohan»): prueba gratis 30 días, Ruta +1 $200 MXN al mes, Ruta +1 completa $1,400 MXN, Coaching $2,000 MXN al mes. Los precios viven en `sitio.planes` y son copia de `unKiloMasAPP/src/config/plataforma.ts`: si cambian allá, cambiarlos aquí.
- **Capturas de la app** (`AppMuestra.astro`, dentro de la Rutina gratis y **antes** del cuestionario): recortes en `src/assets/app/` sacados de `unKiloMasAPP/capturas/recorrido/`, sin nombre ni correo. **Pendiente: volver a recortarlas después de la T18d de la app**: `serie.png` muestra «Objetivo: 8 × 3 @ 80%» y «5 REPS», que es justo lo que T18d corrige.
- `/coaching`: mientras `coaching.whatsapp` sea `[POR DEFINIR]` no se muestra el formulario «Antes de escribir»; va el botón «Empieza con la prueba gratis» → `/#rutina`. Con WhatsApp válido el formulario vuelve solo. El precio del coaching sale en «Planes y precios» y en `/coaching`, ya no en el bloque «Entrena con Yohan» de la portada.
- Las fotos llevan carga diferida: `npm run capturas` recorre cada página antes de la captura completa y falla si una imagen no cargó. `relleno.test.ts` falla si hay `<img>` sin `src`, un archivo de imagen que no exista o un marco de foto vacío.
- **TikTok**: `sitio.yohan.tiktok = 'yohantrainer'` (https://www.tiktok.com/@yohantrainer). Sale antes que Instagram en Hero, Quién es Yohan y pie.
- «El camino» se fusionó en «Un camino, tres pasos»; `Camino.astro` se borró.
- El sello de `/coaching` usa la foto aprobada de Yohan (la del Hero); ya no hay círculo «Foto de Yohan». `relleno.test.ts` también lo revisa.

Tarea L2 hecha (cuestionario antes de crear la cuenta), **sin publicar**:

- El formulario «Tu primer mes gratis» va por pasos dentro de la misma tarjeta: ¿Qué buscas? → ¿Cuánto llevas entrenando? → ¿Dónde vas a empezar? → correo, WhatsApp opcional y aviso. Barra «1 de 4» y «Atrás». Preguntas, valores y pasos en `src/lib/cuestionario.ts`; la pantalla en `FormularioRutina.astro` y `src/scripts/rutina.ts`.
- Al enviar, `crearCuentaPrueba` (`src/lib/cuenta.ts`) inserta primero el lead en `leads` (origen `prueba-gratis`, respuestas, WhatsApp solo dígitos, los cuatro UTM recortados a 80) y después llama a `signInWithOtp` como antes. Si el lead falla, la cuenta se crea igual. Mensaje final: «Revisa tu correo: te mandamos el enlace para entrar.»
- Los UTM se guardan en `sessionStorage` en la primera visita (`src/lib/origen.ts`).
- **Base de datos:** la migración `20261202220254_leads_cuestionario` (repo de la app) ya está aplicada en Supabase: `leads` tiene `objetivo`, `experiencia`, `lugar` y `whatsapp` con sus `check`. Probado el 2 dic 2026 con la clave pública y sin crear cuenta: el insert con respuestas entra, un valor fuera de lista se rechaza y el anónimo no puede leer. Quedó una fila de prueba con el correo `prueba-l2-landing@example.com`.
- El disparador de la plataforma ya inserta un lead sin respuestas al crear el usuario, así que cada registro deja dos filas en `leads`. Pendiente decidir si se deja así.

Revisión de diseño hecha (rama `diseno-landing`), **sin publicar**:

- Los botones «Empieza gratis» llevan a `#empieza`, un ancla dentro de la tarjeta del cuestionario (`FormularioRutina.astro`). `#rutina` sigue siendo la sección completa y solo lo usa el menú de escritorio.
- Bajo el botón del hero va «3 preguntas y tu correo · 30 días gratis en la app» (sale de `TOTAL_PASOS` y `sitio.planes.prueba.dias`).
- Las calculadoras bajaron: ahora van después de «Quién es Yohan». En celular «Un camino, tres pasos» es compacto y «Quién es Yohan» pone el título antes de la foto.
- El resaltado lima de los títulos se pinta detrás del texto (`isolation` + `z-index: -1`) para no tapar el renglón de arriba. Los ajustes están al final de `secciones.css`, bajo «Revisión de diseño».
- `/coaching`: botón «Empieza gratis» y «Ver precio» arriba, párrafos de la historia separados y fotos «Al inicio / Hoy» cuadradas.
- Tarea D2: en `/coaching` a menos de 960 px van primero el título, la bajada y los botones, y después la tarjeta de Yohan (`.coaching-cabeza` invierte el orden solo en celular; escritorio queda igual). El paso 1 de «Un camino, tres pasos» dice «Desde cero, sin equipo y a tu ritmo. Aquí nadie da por hecho que ya sabes.» para no repetir a «La Rutina gratis». La comparativa usa una sola lista de 5 filas (`filas` en `Comparativa.astro`) en celular y escritorio, con «Técnica» incluida.
- Pendiente: «Aprende con Papoi y Youssef» sigue sin enlace (falta saber dónde se publican esos vídeos).
- Capturas de antes y después en `capturas/diseno-antes/` y `capturas/diseno-despues/` (locales, fuera de git).

El formulario **todavía no envía**: con el registro apagado, los pasos funcionan y al final dice «El registro abre muy pronto.» sin mandar nada. Solo envía cuando se cumplen las tres:
1. `correo.activo = true` (hoy `false`),
2. el aviso de privacidad no tiene `[POR DEFINIR]` (hoy está todo pendiente),
3. `urlPlataforma` es una URL `https://` (hoy `[POR DEFINIR]`; la app vive en https://un-kilo-mas-app.vercel.app).

También pendientes: dominio, Instagram de la marca, certificado de Yohan, cupo y WhatsApp del coaching, textos de «Qué incluye» del coaching. Turnstile preparado y apagado. Los testimonios publicados están marcados como autorizados.

`supabase/migrations/20261114180000_app_trackeo.sql` es el trackeo viejo, ya reemplazado por el esquema de la plataforma. No aplicarlo.

## Reglas para trabajar aquí

- Mantener el sitio estático. Nada de clave de servicio ni rutas de servidor.
- Textos en español de México. No publicar datos de Yohan (historia, certificado, foto) que él no haya aprobado.
- Coincidir con el boceto aprobado; movimiento suave y respetar el ritmo en celular.
- Nada a producción sin el OK de Alfredo, aunque `AGENTS.md` diga publicar tras cada cambio.
