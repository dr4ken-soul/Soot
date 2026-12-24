// Server-only environment access. Never import this from a client component.

export const env = {
  groqKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
  groqBase: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  supabaseService: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  appOrigin: process.env.APP_ORIGIN || '',
};

export function missing(name: string) {
  return !process.env[name];
}
