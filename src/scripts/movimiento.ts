// Movimiento de la portada. El CSS solo oculta lo que este script marca, así que sin JS todo se ve.
// Secciones cuyo título aparece al hacer scroll; las demás (Yohan, testimonios, planes, formulario, aviso) quedan quietas.
const SECCIONES_CON_TITULO = ['#que-es', '#rutina', '#comparativa', '#calculadoras', '#videos', '#preguntas', '.cierre'];

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function iniciarMovimiento(): void {
  document.documentElement.classList.add('js');
  if (quieto()) return;

  const titulos = SECCIONES_CON_TITULO.map((selector) => document.querySelector(`${selector} h2`))
    .filter((titulo): titulo is HTMLElement => titulo instanceof HTMLElement)
    .filter((titulo) => titulo.getBoundingClientRect().top >= window.innerHeight);

  const alEntrar = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        entrada.target.classList.add('es-visible');
        alEntrar.unobserve(entrada.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  for (const titulo of titulos) {
    titulo.classList.add('titulo-entra');
    alEntrar.observe(titulo);
  }

  // Papoi tiembla dos veces cuando entra en pantalla, una sola vez.
  const papoi = new IntersectionObserver(
    (entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        entrada.target.classList.add('tiembla');
        papoi.unobserve(entrada.target);
      }
    },
    { threshold: 0.6 },
  );
  for (const figura of document.querySelectorAll('.comparativa-papoi')) papoi.observe(figura);

  // Youssef parpadea solo mientras «Aprende con Papoi y Youssef» está en pantalla.
  const videos = document.getElementById('videos');
  if (videos) {
    new IntersectionObserver((entradas) => {
      for (const entrada of entradas) entrada.target.classList.toggle('en-pantalla', entrada.isIntersecting);
    }).observe(videos);
  }
}

/** Escribe `texto` en `nodo` contando desde 0 en 400 ms. Solo cuenta números simples; lo demás se escribe tal cual. */
export function contarHasta(nodo: HTMLElement, texto: string, formatear: (valor: number) => string): void {
  const limpio = texto.replace(/[^\d.-]/g, '');
  const destino = Number(limpio);
  const decimales = limpio.split('.')[1]?.length ?? 0;
  if (quieto() || !limpio || !Number.isFinite(destino) || destino <= 0) {
    nodo.textContent = texto;
    return;
  }
  const inicio = performance.now();
  const turno = String(inicio);
  nodo.dataset.conteo = turno;
  const paso = (ahora: number) => {
    if (nodo.dataset.conteo !== turno) return; // empezó otro conteo
    const avance = Math.min((ahora - inicio) / 400, 1);
    const suave = 1 - (1 - avance) ** 3;
    nodo.textContent = avance < 1 ? formatear(Number((destino * suave).toFixed(decimales))) : texto;
    if (avance < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}
