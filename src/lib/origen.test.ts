import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { capturarOrigen, leerOrigen } from './origen';

function navegador(busqueda: string, almacen: Map<string, string>): void {
  vi.stubGlobal('window', { location: { search: busqueda } });
  vi.stubGlobal('sessionStorage', {
    getItem: (llave: string) => almacen.get(llave) ?? null,
    setItem: (llave: string, valor: string) => void almacen.set(llave, valor),
  });
}

describe('UTM de la URL', () => {
  let almacen: Map<string, string>;
  beforeEach(() => {
    almacen = new Map();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('guarda los cuatro UTM con los que llegó la visita', () => {
    navegador('?utm_source=tiktok&utm_medium=bio&utm_campaign=yohan&utm_content=video-3', almacen);
    capturarOrigen();
    expect(leerOrigen()).toEqual({
      utm_source: 'tiktok',
      utm_medium: 'bio',
      utm_campaign: 'yohan',
      utm_content: 'video-3',
    });
  });

  it('se conservan al cambiar de página dentro del sitio', () => {
    navegador('?utm_source=tiktok&utm_campaign=yohan', almacen);
    capturarOrigen();
    navegador('', almacen);
    capturarOrigen();
    expect(leerOrigen()).toEqual({ utm_source: 'tiktok', utm_campaign: 'yohan' });
  });

  it('una segunda URL con UTM no pisa el origen de la primera visita', () => {
    navegador('?utm_source=tiktok', almacen);
    capturarOrigen();
    navegador('?utm_source=instagram', almacen);
    capturarOrigen();
    expect(leerOrigen()).toEqual({ utm_source: 'tiktok' });
  });

  it('ignora parámetros que no son UTM y los vacíos', () => {
    navegador('?ref=amigo&utm_source=&utm_medium=bio', almacen);
    capturarOrigen();
    expect(leerOrigen()).toEqual({ utm_medium: 'bio' });
  });

  it('sin UTM, o si sessionStorage falla, no hay origen ni error', () => {
    navegador('', almacen);
    capturarOrigen();
    expect(leerOrigen()).toEqual({});
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('modo privado');
      },
      setItem: () => {
        throw new Error('modo privado');
      },
    });
    vi.stubGlobal('window', { location: { search: '?utm_source=tiktok' } });
    expect(() => capturarOrigen()).not.toThrow();
    expect(leerOrigen()).toEqual({});
  });
});
