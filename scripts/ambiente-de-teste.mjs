/**
 * Clientes do Supabase para os scripts que gravam dados (semente e conferência).
 * Só rodam contra o projeto de TESTE: NEXT_PUBLIC_SUPABASE_URL precisa ser
 * https://<SUPABASE_TEST_PROJECT_REF>.supabase.co. Assim um .env de produção
 * nunca recebe dados de teste por engano.
 */
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env");
} catch {
  // Sem .env: as variáveis podem vir do ambiente.
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const testRef = process.env.SUPABASE_TEST_PROJECT_REF ?? "";

if (!url || !anonKey || !serviceKey) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY ou SUPABASE_SERVICE_ROLE_KEY no .env.");
  process.exit(1);
}
if (!testRef || new URL(url).hostname !== `${testRef}.supabase.co`) {
  console.error("Este script só roda no projeto de TESTE (SUPABASE_TEST_PROJECT_REF no .env). Nada foi feito.");
  process.exit(1);
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Servidor: ignora as regras de acesso. */
export const admin = createClient(url, serviceKey, noSession);

/** Navegador sem login. */
export const visitor = () => createClient(url, anonKey, noSession);

/** Navegador logado com e-mail e senha. */
export async function signedIn(email, password) {
  const client = createClient(url, anonKey, noSession);
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`login de ${email}: ${error.message}`);
  return client;
}
