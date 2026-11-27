import { FlaskConical } from "lucide-react";
import { OFFLINE_EMAIL, mockAccounts } from "@/data/fixtures/accounts";
import { isSupabaseMode } from "@/lib/supabase";

/** Aviso de que o fluxo é simulado, com os e-mails que disparam cada estado. */
export function SimulationNote({ flow }: { flow: "signup" | "login" | "recovery" }) {
  // Com o Supabase, as contas são reais: não há o que simular.
  if (isSupabaseMode) return null;
  const existing = mockAccounts[0].email;
  return (
    <aside className="mt-10 rounded-2xl border border-dashed border-info-700 bg-info-950/60 p-4 text-label2 text-info-200">
      <p className="flex items-center gap-2 font-bold">
        <FlaskConical aria-hidden size={14} /> Modo simulado: nenhuma conta real é criada.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {flow === "signup" && <li>{existing} → e-mail já cadastrado</li>}
        {flow === "login" && (
          <>
            <li>{existing} + senha da fixture → sucesso; outra senha → credenciais incorretas</li>
            <li>qualquer outro e-mail → usuário não encontrado</li>
          </>
        )}
        <li>{OFFLINE_EMAIL} → erro de conexão</li>
      </ul>
    </aside>
  );
}
