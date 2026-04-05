// This template uses Netlify services for persistence/auth in this environment.
// The variables are exposed for compatibility with Supabase-oriented frontends.
export const supabaseConfig = {
  url: import.meta.env.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
}
