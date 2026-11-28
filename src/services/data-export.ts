/**
 * Exportação dos dados do usuário (LGPD; decidido em 28/11/2026: um arquivo
 * JSON, baixado na hora). O banco junta o que é da pessoa (export_my_data);
 * o e-mail vem da sessão (fica no Auth, não nas tabelas do app).
 */
import { supabase } from "@/lib/supabase";

export type ExportResult = { ok: true; filename: string; json: string } | { ok: false };

/** Nome do arquivo: univer25-dados-<@>-<data>.json */
export function exportFilename(handle: string, now: Date): string {
  const safe = handle.replace(/[^a-z0-9._-]/gi, "") || "perfil";
  return `univer25-dados-${safe}-${now.toISOString().slice(0, 10)}.json`;
}

export const dataExportService = {
  async build(handle: string): Promise<ExportResult> {
    const sb = supabase();
    const [{ data, error }, { data: session }] = await Promise.all([sb.rpc("export_my_data"), sb.auth.getSession()]);
    if (error || !data) return { ok: false };
    const content = { ...(data as Record<string, unknown>), email: session.session?.user.email ?? null };
    return { ok: true, filename: exportFilename(handle, new Date()), json: JSON.stringify(content, null, 2) };
  },
};
