"use client";

import { useState, type ReactNode } from "react";
import { FlaskConical, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { getCurrentUserId, listGroupsForUser, listUsers } from "@/data/repository";
import { SIMULATED_USER_IDS, TEST_INVITES } from "@/data/simulation";
import { LIMITS } from "@/domain/constants";
import { isAdmin } from "@/domain/group-rules";
import { resetSimulation, signInAs } from "@/services/session";
import { isSupabaseMode } from "@/lib/supabase";

function describe(userId: string) {
  const groups = listGroupsForUser(userId);
  const admin = groups.filter((g) => isAdmin(g, userId)).length;
  if (groups.length === 0) return "sem grupos";
  const parts = [`${groups.length} grupo${groups.length > 1 ? "s" : ""}`];
  if (admin) parts.push(`admin de ${admin}`);
  if (groups.length >= LIMITS.maxGroupsPerUser) parts.push("no limite");
  return parts.join(", ");
}

/**
 * Faixa do modo simulado: troca o usuário fictício (administrador, membro,
 * não membro, sem Last.fm, sem grupos), lista os convites de teste e
 * restaura a fixture.
 */
export function SimulationBar({ extra }: { extra?: ReactNode } = {}) {
  // Com o Supabase, quem está logado é a conta real: não há "Ver como".
  if (isSupabaseMode) return null;
  return <SimulationBarInner extra={extra} />;
}

function SimulationBarInner({ extra }: { extra?: ReactNode }) {
  const [resetting, setResetting] = useState(false);
  const currentId = getCurrentUserId();
  // Inclui a conta criada no cadastro simulado, quando ela é a sessão atual.
  const users = listUsers().filter((u) => SIMULATED_USER_IDS.includes(u.id) || (u.id === currentId && !u.removed));

  return (
    <aside className="border-b border-dashed border-info-700 bg-info-950/60 text-label2 text-info-200">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-8">
        <span className="flex items-center gap-1.5 font-bold">
          <FlaskConical aria-hidden size={14} /> Modo simulado
        </span>
        <label className="flex items-center gap-2">
          Ver como
          <select
            value={currentId}
            onChange={(e) => signInAs(e.target.value)}
            className="rounded-lg border border-info-700 bg-bg px-2 py-1 text-fg"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.displayName.split(" ")[0]} — {describe(u.id)}
                {u.lastfm.status === "disconnected" ? ", sem Last.fm" : ""}
              </option>
            ))}
          </select>
        </label>
        <details className="relative">
          <summary className="cursor-pointer underline-offset-2 hover:underline">Convites de teste</summary>
          <ul className="absolute top-full left-0 z-20 mt-2 w-72 space-y-1 rounded-xl border border-info-700 bg-bg p-3 font-mono text-fg shadow-lg">
            {TEST_INVITES.map((t) => (
              <li key={t.code}>
                {t.code} <span className="font-sans text-fg-muted">· {t.hint}</span>
              </li>
            ))}
          </ul>
        </details>
        {extra}
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto h-7 border-info-700 text-info-200"
          loading={resetting}
          icon={<RotateCcw aria-hidden size={13} />}
          onClick={async () => {
            setResetting(true);
            await resetSimulation();
            setResetting(false);
          }}
        >
          Restaurar dados
        </Button>
      </div>
    </aside>
  );
}

