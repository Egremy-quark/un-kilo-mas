import { crearCuentaPrueba, MENSAJE_AVISO, MENSAJE_CORREO, MENSAJE_WHATSAPP, correoValido } from '../lib/cuenta';
import {
  atras,
  estadoInicial,
  hayAtras,
  limpiarWhatsApp,
  pasoPendiente,
  porcentajeAvance,
  responder,
  textoAvance,
  type ClavePregunta,
  type EstadoCuestionario,
} from '../lib/cuestionario';
import { crearControlCaptcha, mensajeCaptcha, type ControlCaptcha, type Turnstile } from '../lib/captcha';
import { medir } from '../lib/medicion';

/** Lo que ve quien termina el cuestionario mientras el registro sigue apagado (ver CLAUDE.md, «Estado»). */
const MENSAJE_PRONTO = 'El registro abre muy pronto.';

export function iniciarRutina(): void {
  const form = document.getElementById('form-correo');
  const estadoNodo = document.getElementById('cuenta-estado');
  if (!(form instanceof HTMLFormElement) || !estadoNodo) return;
  const activo = form.dataset.activo === 'true';
  const pasos = Array.from(form.querySelectorAll<HTMLFieldSetElement>('.paso'));
  const barra = document.getElementById('pasos-barra');
  const relleno = document.getElementById('pasos-relleno');
  const texto = document.getElementById('pasos-texto');
  const botonAtras = document.getElementById('paso-atras');
  const enviar = document.querySelector<HTMLButtonElement>('#paso-enviar');
  let estado: EstadoCuestionario = estadoInicial();
  let enviando = false;
  const captcha = prepararCaptcha();

  function avisar(mensaje: string, error: boolean): void {
    estadoNodo!.classList.toggle('estado-error', error);
    estadoNodo!.textContent = mensaje;
  }

  function pintar(enfocar: boolean): void {
    for (const paso of pasos) {
      const visible = Number(paso.dataset.paso) === estado.paso;
      paso.hidden = !visible;
      if (visible && enfocar) paso.querySelector<HTMLElement>('legend')?.focus({ preventScroll: true });
    }
    for (const opcion of form!.querySelectorAll<HTMLButtonElement>('.paso-opcion')) {
      const clave = opcion.dataset.clave as ClavePregunta;
      opcion.setAttribute('aria-pressed', String(estado.respuestas[clave] === opcion.dataset.valor));
    }
    barra?.setAttribute('aria-valuenow', String(estado.paso));
    barra?.setAttribute('aria-valuetext', textoAvance(estado.paso));
    if (relleno) relleno.style.width = `${porcentajeAvance(estado.paso)}%`;
    if (texto) texto.textContent = textoAvance(estado.paso);
    if (botonAtras) botonAtras.hidden = !hayAtras(estado);
    // El widget se pinta al llegar al paso del correo, ya visible, para que tome bien el ancho.
    if (estado.paso === pasos.length) captcha?.mostrar();
  }

  form.addEventListener('click', (evento) => {
    const opcion = (evento.target as HTMLElement).closest<HTMLButtonElement>('.paso-opcion');
    if (!opcion || enviando) return;
    estado = responder(estado, opcion.dataset.clave as ClavePregunta, opcion.dataset.valor ?? '');
    avisar('', false);
    pintar(true);
  });

  botonAtras?.addEventListener('click', () => {
    if (enviando) return;
    estado = atras(estado);
    avisar('', false);
    pintar(true);
  });

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (enviando) return;
    const correo = document.querySelector<HTMLInputElement>('#correo');
    const whatsapp = document.querySelector<HTMLInputElement>('#whatsapp');
    const aviso = document.querySelector<HTMLInputElement>('#aviso-privacidad');
    const trampa = document.querySelector<HTMLInputElement>('[name="empresa"]');
    if (!correo || !aviso) return;

    // Enter en el correo con una pregunta sin contestar: se regresa a esa pregunta.
    const pendiente = pasoPendiente(estado.respuestas);
    if (pendiente !== null) {
      estado = { ...estado, paso: pendiente };
      pintar(true);
      return;
    }
    if (!correoValido(correo.value)) {
      avisar(MENSAJE_CORREO, true);
      correo.focus();
      return;
    }
    if (!limpiarWhatsApp(whatsapp?.value ?? '').ok) {
      avisar(MENSAJE_WHATSAPP, true);
      whatsapp?.focus();
      return;
    }
    if (!aviso.checked) {
      avisar(MENSAJE_AVISO, true);
      aviso.focus();
      return;
    }
    if (!activo) {
      avisar(MENSAJE_PRONTO, false);
      return;
    }

    // Sin token de Turnstile (cargando, falló o caducó) no se envía, y se dice por qué.
    const faltaCaptcha = captcha ? mensajeCaptcha(captcha.control.estado()) : null;
    if (faltaCaptcha) {
      avisar(faltaCaptcha, true);
      return;
    }
    const captchaToken = captcha?.control.token();

    enviando = true;
    if (enviar) {
      enviar.disabled = true;
      enviar.textContent = 'Enviando…';
    }
    avisar('', false);
    void crearCuentaPrueba({
      correo: correo.value.trim(),
      aviso: true,
      trampa: trampa?.value ?? '',
      captchaToken,
      respuestas: estado.respuestas,
      whatsapp: whatsapp?.value ?? '',
    }).then((respuesta) => {
      enviando = false;
      // Cada token sirve una sola vez: salga bien o mal, se pide otro.
      captcha?.control.reiniciar();
      avisar(respuesta.mensaje, !respuesta.ok);
      if (respuesta.ok) {
        // Listo: la tarjeta se queda solo con el mensaje final.
        form.classList.add('form-rutina-enviado');
        medir('correo_enviado', { calculadora: 'rutina' });
        return;
      }
      if (enviar) {
        enviar.disabled = false;
        enviar.textContent = 'Empieza gratis';
      }
    });
  });

  pintar(false);
}

/** Solo existe si el HTML trae el widget, es decir, si `captchaListo()` era true al compilar. */
function prepararCaptcha(): { control: ControlCaptcha; mostrar: () => void } | null {
  const contenedor = document.getElementById('captcha-widget');
  const campo = document.querySelector<HTMLInputElement>('[name="captchaToken"]');
  const script = document.getElementById('captcha-script');
  if (!contenedor || !campo) return null;
  const control = crearControlCaptcha({ siteKey: contenedor.dataset.sitekey ?? '', contenedor, campo });
  const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
  let pedido = false;
  return {
    control,
    mostrar() {
      if (pedido) return;
      pedido = true;
      if (turnstile() || !script) {
        control.montar(turnstile());
        return;
      }
      script.addEventListener('load', () => control.montar(turnstile()), { once: true });
      script.addEventListener('error', () => control.fallar(), { once: true });
    },
  };
}
