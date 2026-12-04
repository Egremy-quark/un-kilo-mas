/** Falla el build si el registro está abierto y el navegador no tendría cómo llegar a Supabase. */
export function exigirSupabasePublico(
  registroActivo: boolean,
  env: { PUBLIC_SUPABASE_URL?: string; PUBLIC_SUPABASE_ANON_KEY?: string },
): void {
  if (registroActivo && !(env.PUBLIC_SUPABASE_URL && env.PUBLIC_SUPABASE_ANON_KEY)) {
    throw new Error('Falta PUBLIC_SUPABASE_URL o PUBLIC_SUPABASE_ANON_KEY: el registro está abierto');
  }
}
