/**
 * Lecture centralisée des clés Supabase.
 * Navigateur + build : VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (ancien nom accepté : VITE_SUPABASE_PUBLISHABLE_KEY).
 * Serveur (SSR) : mêmes variables, ou SUPABASE_URL / SUPABASE_ANON_KEY si vous les définissez côté hébergeur.
 */
const serverEnv = (name: string): string | undefined =>
  typeof process !== "undefined" ? process.env?.[name] : undefined;

export function getSupabaseEnv() {
  const url = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) || serverEnv("SUPABASE_URL");
  const key =
    (import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined) ||
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ||
    serverEnv("SUPABASE_ANON_KEY") ||
    serverEnv("SUPABASE_PUBLISHABLE_KEY");
  return { url: url?.replace(/\/+$/, ""), key };
}
