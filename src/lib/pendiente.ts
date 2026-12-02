const MARCAS = ['[POR DEFINIR]', '[CONTENIDO POR YOHAN]'] as const;

export function esPendiente(valor: string | null | undefined): boolean {
  if (!valor) return false;
  return MARCAS.some((marca) => valor.includes(marca));
}

/**
 * El dato si ya está definido; si no, null. Lo pendiente nunca se pinta:
 * `const cupo = datoListo(sitio.coaching.cupo)` y luego `{cupo && <p>{cupo}</p>}`.
 */
export function datoListo(valor: string | null | undefined): string | null {
  if (!valor || !valor.trim() || esPendiente(valor)) return null;
  return valor;
}
