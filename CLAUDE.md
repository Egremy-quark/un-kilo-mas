# Un Kilo Más · landing pública

Contexto para Claude Code. Léelo antes de tocar nada; también aplica `AGENTS.md`. Si algo aquí ya no es cierto, corrígelo en este archivo.

## Qué es

Sitio público de la marca de fitness de Alfredo (tecnología, vídeos) y Yohan (criterio: programas, nutrición, coaching).
Marketing, calculadoras y el formulario que crea la **cuenta de prueba gratis** en la plataforma.
La app con login es otro repo: `~/Desktop/unKiloMasAPP` (Next.js). Comparten el mismo Supabase y **ese repo es el dueño del esquema**: no crear tablas ni migraciones desde aquí.

- Producción: https://www.unkilomas.com (proyecto Vercel `un-kilo-mas`, scope `egremyquarks-projects`; unkilomas.com redirige a www con 308 y `un-kilo-mas.vercel.app` sigue apuntando al mismo sitio). La app vive en https://app.unkilomas.com (proyecto `un-kilo-mas-app`).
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

- `src/config/sitio.ts`: **todo lo configurable y lo pendiente** (dominio, URL de la plataforma, Instagram, canal de vídeos, coaching, testimonios, calculadoras, aviso de privacidad, captcha). Lo que vale `[POR DEFINIR]` no se muestra.
  - `canalVideos.tiktok`: usuario (sin @) del canal propio de «Aprende con Papoi y Youssef». El canal todavía no existe; al ponerlo, `Videos.astro` muestra «Síguelos en TikTok @usuario» antes del Instagram de la marca.
  - `dominio` va con `www.`; como texto al visitante se usa `dominioVisible()` («unkilomas.com»). `astro.config.mjs` (`site`) debe llevar el mismo dominio.
- `src/datos/programa.ts`: Rutina 01 «Base articular» (casa, sin equipo) y Rutina 02 (gimnasio). Programa de principiantes de Yohan.
- `src/pages/`: `index.astro` (portada, calculadoras 1RM / proteína / calorías), `coaching.astro`, `privacidad.astro`.
- `src/components/`: secciones de la portada (Hero, TresPasos, Testimonios, RamaRutina con AppMuestra, Comparativa, Planes, CoachingBloque, QuienEsYohan, Preguntas, FormularioRutina…).
- `src/lib/cuenta.ts`: crea la cuenta de prueba con `signInWithOtp` (enlace mágico). No manda rol ni plan; la plataforma los asigna.
- `src/lib/captcha.ts`: Cloudflare Turnstile del formulario (script, widget, mensajes). Apagado; ver «Captcha (Turnstile)».
- `src/lib/calculos.ts`: fórmulas de las calculadoras (con pruebas).
- `.vercelignore`: hace que Vercel no lea `.gitignore`; lo que no deba subirse va también ahí.
- `boceto/`: diseño aprobado. `capturas/`: las de la raíz ya están en git (salida de Playwright, 14 y 15 nov). `antes/`, `despues/` y las copias del boceto se quedan en la máquina: la carpeta está en `.gitignore` para no subir más. `antes/` y `despues/` no se regeneran con `npm run capturas`.

## Estado (4 dic 2026)

**Página 404 y sitemap (4 dic 2026), sin publicar:** `src/pages/404.astro` (Papoi «se equivocó de pasillo», botón al inicio y enlaces a la prueba gratis y al coaching) y `src/pages/sitemap.xml.ts` (lista fija de `/`, `/coaching` y `/privacidad`: si se añade una página, va ahí). `public/robots.txt` apunta al sitemap.

**Publicado el 4 dic 2026** en https://www.unkilomas.com desde `main` (commit `06f4543`, mismo contenido que la rama `movimiento`): movimiento suave, personajes nuevos de Papoi y Youssef, capturas de la app nueva con forma de celular y la foto HD de Yohan en el hero (ya aprobada por Yohan). Registro abierto, Turnstile apagado.

**Regla: siempre se publica desde `main`.** Primero fusionar la rama en `main`, correr `npm test` y `npm run build`, y después `npx vercel --prod`. Nunca publicar desde una rama.

**Registro abierto el 4 dic 2026** (tarea L5): domicilio del responsable puesto en el aviso (Privada de la Tercera Norte 2040, col. Santos, Tuxtla Gutiérrez, Chiapas, C.P. 29040), `correo.activo = true`, aviso completo con «Responsable» visible. El formulario ya envía: `signInWithOtp` con regreso a `app.unkilomas.com/bienvenida` y lead con respuestas y UTM. **Turnstile sigue apagado** (`captcha.activo = false`): activarlo rompería el login de la app, así que se hace junto con la app (ver «Captcha (Turnstile)»). La prueba con registro real la hace Alfredo con su correo; las pruebas automáticas no envían nada. Antes, el 3 dic 2026, se publicó desde `main` (commit `cad3b93`) con el registro cerrado. Los «sin publicar» de abajo son de cuando se hizo cada tarea.

Tarea L1 hecha (landing lista para el tráfico del TikTok de Yohan), **sin publicar**:

- **Nada de relleno a la vista.** Lo pendiente se oculta con `datoListo()` de `src/lib/pendiente.ts` (el dato o el renglón entero). `src/lib/relleno.test.ts` compila el sitio y falla si el HTML trae `[POR DEFINIR]`, `[CONTENIDO POR YOHAN]` o `[Duración`, o si dice «certificado» con el certificado pendiente.
- **Planes y precios** (`Planes.astro`, antes de «Entrena con Yohan»): prueba gratis 30 días, Ruta +1 $200 MXN al mes, Ruta +1 completa $1,400 MXN, Coaching $2,000 MXN al mes. Los precios viven en `sitio.planes` y son copia de `unKiloMasAPP/src/config/plataforma.ts`: si cambian allá, cambiarlos aquí.
- **Capturas de la app** (`AppMuestra.astro`, dentro de la Rutina gratis y **antes** del cuestionario): capturas de la app nueva puestas el 4 dic 2026 en `src/assets/app/` (`inicio.png`, `serie.png`, `avance.png`; 780 × 1688, a 2x de 390 × 844, con datos de muestra). Salen de `~/Desktop/UnKiloMas-Marca/capturas-app/nuevas/`, ya revisadas: no se recortan ni se retocan. Cada una se ve como pantalla de celular (`.app-marco`: esquinas de 28 px, línea de 1 px y sombra suave, sin dibujar un teléfono) y en escritorio no pasa de 300 px de ancho.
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
- Pendiente: «Aprende con Papoi y Youssef» sigue sin enlace hasta que exista el canal propio (`sitio.canalVideos.tiktok`).
- Capturas de antes y después en `capturas/diseno-antes/` y `capturas/diseno-despues/` (locales, fuera de git).

Tarea L3 hecha (todo listo para abrir el registro salvo dos cosas), **sin publicar**:

- **Dominio y plataforma puestos:** `dominio = 'www.unkilomas.com'` y `urlPlataforma = 'https://app.unkilomas.com'`. La canónica y Open Graph salen en `https://www.unkilomas.com` (`Base.astro` usa el dominio de `sitio.ts`; `relleno.test.ts` lo revisa). Con la URL lista ya se ve «Entrar» → `https://app.unkilomas.com/entrar`: en la cabecera desde 960 px y en el pie en celular. El enlace mágico regresa a `/bienvenida`. Las dos rutas existen en el repo de la app.
- **Aviso de privacidad redactado** en `sitio.privacidad.secciones` (textos de Alfredo, última actualización 4 dic 2026). Se publican cinco secciones; «Responsable» no se ve porque su domicilio sigue en `[POR DEFINIR]` a propósito, y arriba va la nota «Estamos terminando este aviso». `cuenta.test.ts` demuestra que al poner el domicilio la sección aparece y `avisoPrivacidadListo()` da `true`.
- Si se cambia algo del registro (datos que guarda el formulario, proveedores, medición), revisar que el aviso siga diciendo la verdad.

El formulario **ya envía** (desde L5). Si el domicilio vuelve a `[POR DEFINIR]` o `correo.activo` a `false`, se cierra solo y dice «El registro abre muy pronto.».

También pendientes: canal de vídeos, Instagram de la marca, certificado de Yohan, cupo y WhatsApp del coaching, textos de «Qué incluye» del coaching. Turnstile preparado y apagado (ver «Captcha (Turnstile)»). Los testimonios publicados están marcados como autorizados.

- **Foto del hero:** usa `src/assets/yohan-hero-hd.png` (mejorada con IA el 4 dic 2026, recortada arriba de las rodillas porque la IA deformó letras en rodilleras y cinturón). Ya aprobada por Yohan y publicada. `yohan-gym.jpg` sigue en el repo sin uso.

## Rediseño (publicado el 3 dic 2026)

- Publicado en https://www.unkilomas.com desde `main`, commit `a146c60`, con el OK de Alfredo. El registro sigue cerrado.
- Estilo de cartel: portada lima con Yohan (`src/assets/yohan-gym.jpg`, recorte de `yohan-hoy.jpg`), títulos de un solo color (ya sin palabra resaltada), esquinas rectas, sin tarjetas. **Única excepción a las esquinas rectas:** las capturas de «Así se ve la app» (`.app-marco`), redondeadas como pantalla de celular. Los textos, enlaces y formularios no cambiaron.
- Colores, letras y espacios son tokens en `:root` de `global.css`. Botón principal: tinta sobre claro, lima sobre oscuro. Los estilos de «Revisión de diseño» y D2 de arriba ya no aplican.
- Se quitó el CSS de componentes que ninguna página usa (Router, Quiénes somos, Guía, Fuentes); sus `.astro` siguen ahí sin estilos.
- `calculadoras.ts` llamaba a `pintarSiguiente1rm`, que no existía, al fallar un cálculo. Se quitó la llamada.

## Movimiento (publicado el 4 dic 2026; la rama `movimiento` ya está en `main`)

- `src/scripts/movimiento.ts` + bloque «Movimiento» de `global.css`. Un script en línea de `Base.astro` pone `.js` en `<html>`; sin JS todo se ve.
- Hero: una entrada de 700 ms (foto 1.04 → 1 y texto sube 8 px). Al hacer scroll solo aparecen los títulos de `SECCIONES_CON_TITULO`; Yohan, testimonios, planes, formulario, aviso médico y `/coaching` quedan quietos.
- Personajes nuevos en `src/assets/personajes/` (SVG de la marca, sin tocar). Comparativa: Papoi en colapso tiembla dos veces al entrar; el lado «Con Un Kilo Más» va en hueso con línea negra (ya no lima). Videos: `papoi-y-youssef-juntos` en línea; Youssef (`#youssef-ojos`) parpadea cada 4 s solo con la sección en pantalla. `figuras/Papoi.astro` y `Youssef.astro` siguen ahí sin usarse.
- Resultado de calculadoras: cuenta en 400 ms (`contarHasta`). Botones: cambio de color sin transición.
- Con `prefers-reduced-motion: reduce` no hay ninguna animación ni transición.

## Captcha (Turnstile)

Tarea L4 hecha, **apagado y sin publicar**. Con `captchaListo()` en `false` (hoy) no hay script ni widget y el formulario se comporta igual que antes; `relleno.test.ts` lo revisa en el HTML.

Cómo se enciende, en este orden:

a. **Antes, en Supabase:** activar el CAPTCHA (Authentication → Attack Protection, proveedor Turnstile) con la **Secret Key**. Las dos cosas van juntas: si la landing manda token y Supabase no lo espera, lo rechaza; y si Supabase lo exige y la landing no lo manda, rechaza todos los registros. **Ojo:** ese CAPTCHA aplica a todo el inicio de sesión del proyecto, y la app (`/entrar`, `/recuperar`) hoy no manda token: hay que ponerle Turnstile a la app antes, o su login deja de funcionar.
b. `sitio.captcha.siteKey`: la clave **pública** del sitio en Turnstile (la secreta nunca va en este repo). En Cloudflare, el widget debe permitir el dominio `www.unkilomas.com`.
c. `sitio.captcha.activo = true`.

Qué pasa encendido: `FormularioRutina.astro` carga `https://challenges.cloudflare.com/turnstile/v0/api.js` (async, defer, solo en la portada) y el widget sale en el paso del correo, en español, tema oscuro y tamaño flexible (compacto si la tarjeta no da 300 px). El token va al campo oculto `captchaToken` y de ahí a `signInWithOtp`. Sin token (cargando, falló o caducó) el botón no envía y dice por qué; después de cada intento el widget se reinicia. Las claves de prueba de Turnstile solo se usan en `captcha.test.ts`. Probado el 3 dic 2026 con la clave de prueba en una compilación temporal: el widget cabe a 375, 390 y 1440 px.

Al encenderlo, agregar Cloudflare a «Con quién se comparten» del aviso de privacidad.

`supabase/migrations/20261114180000_app_trackeo.sql` es el trackeo viejo, ya reemplazado por el esquema de la plataforma. No aplicarlo.

## Reglas para trabajar aquí

- Mantener el sitio estático. Nada de clave de servicio ni rutas de servidor.
- Textos en español de México. No publicar datos de Yohan (historia, certificado, foto) que él no haya aprobado.
- Coincidir con el boceto aprobado; movimiento suave y respetar el ritmo en celular.
- Nada a producción sin el OK de Alfredo, aunque `AGENTS.md` diga publicar tras cada cambio.
