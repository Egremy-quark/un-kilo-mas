import { describe, expect, it } from 'vitest';
import { exigirSupabasePublico } from './entorno';

describe('variables de Supabase en el build', () => {
  const ok = { PUBLIC_SUPABASE_URL: 'https://x.supabase.co', PUBLIC_SUPABASE_ANON_KEY: 'k' };
  it('falla con registro abierto y variables faltantes', () => {
    expect(() => exigirSupabasePublico(true, {})).toThrow(/Falta PUBLIC_SUPABASE_URL o PUBLIC_SUPABASE_ANON_KEY/);
    expect(() => exigirSupabasePublico(true, { PUBLIC_SUPABASE_URL: 'https://x' })).toThrow();
  });
  it('pasa con variables, o con el registro cerrado', () => {
    expect(() => exigirSupabasePublico(true, ok)).not.toThrow();
    expect(() => exigirSupabasePublico(false, {})).not.toThrow();
  });
});
