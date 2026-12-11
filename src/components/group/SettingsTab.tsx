"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { isAdmin } from "@/domain/group-rules";
import type { Group } from "@/domain/types";
import type { Feedback } from "@/components/ui/settings-feedback";
import { InfoCard, ChartFormatCard } from "./settings/GroupInfoCard";
import { EntriesCard, AdminCard } from "./settings/GroupMembershipCards";
import { DangerZone } from "./settings/GroupDangerZone";

/**
 * Aba Configuração (grupo - configuração.jpeg + mapa-de-telas › Configuração).
 * Diferenças do Figma, pelas regras: o tamanho do chart é definido na criação
 * e não muda; todos os grupos são privados na v1.
 */
export function SettingsTab({ group, userId, onLeft }: { group: Group; userId: string; onLeft: () => void }) {
  const admin = isAdmin(group, userId);
  const [feedback, setFeedback] = useState<Feedback>(null);

  return (
    <div className="flex flex-col gap-6">
      {!admin ? (
        <Alert tone="info">Só o administrador altera as configurações. Você pode ver tudo e sair do grupo.</Alert>
      ) : null}
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <InfoCard group={group} userId={userId} admin={admin} onFeedback={setFeedback} />
        <ChartFormatCard group={group} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EntriesCard group={group} userId={userId} admin={admin} onFeedback={setFeedback} />
        {admin ? <AdminCard group={group} userId={userId} onFeedback={setFeedback} /> : null}
      </div>

      <DangerZone group={group} userId={userId} admin={admin} onLeft={onLeft} />
    </div>
  );
}
