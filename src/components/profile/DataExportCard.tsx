"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SettingsSection } from "@/components/ui/SettingsCard";
import type { User } from "@/domain/types";
import { dataExportService } from "@/services/data-export";

/**
 * Configuração › Seus dados (LGPD; decidido em 28/11/2026): baixa tudo o que é
 * da pessoa num arquivo JSON, na hora. De outras pessoas, só o @.
 */
export function DataExportCard({ user }: { user: User }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");

  async function download() {
    setState("busy");
    const r = await dataExportService.build(user.handle);
    if (!r.ok) return setState("error");
    const url = URL.createObjectURL(new Blob([r.json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = r.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setState("done");
  }

  return (
    <SettingsSection
      title="Seus dados"
      description="Um arquivo (JSON) com tudo o que é seu: perfil, conta do Last.fm, rankings semanais, grupos, amizades, posts, comentários, reações, privacidade e bloqueios."
    >
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" icon={<Download size={16} />} loading={state === "busy"} onClick={download}>
          Baixar meus dados
        </Button>
        {state === "done" ? (
          <span role="status" className="text-label2 text-secondary-500">
            Arquivo baixado.
          </span>
        ) : state === "error" ? (
          <span role="alert" className="text-label2 text-error-200">
            Não deu para gerar o arquivo agora. Tente de novo.
          </span>
        ) : null}
      </div>
    </SettingsSection>
  );
}
