"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import type { User } from "@/domain/types";
import { LastfmReturnNotice, useLastfmReturn } from "@/components/ui/LastfmReturnNotice";
import { BlockedUsersCard } from "./BlockedUsersCard";
import { DataExportCard } from "./DataExportCard";
import { PersonalizationCard } from "./PersonalizationCard";
import type { Feedback } from "@/components/ui/settings-feedback";
import { PrivacyCard } from "./ProfilePrivacyCard";
import { InfoCard } from "./ProfileInfoCard";
import { LastfmCard } from "./ProfileLastfmCard";
import { DangerZone } from "./ProfileDangerZone";

/**
 * Configuração do perfil (perfil - configuração no Figma): Informações com "Editar"
 * por campo, Privacidade, Last.fm, Personalização e Zona de perigo.
 */
export function ProfileSettingsTab({ user, onDeleted }: { user: User; onDeleted: () => void }) {
  const [feedback, setFeedback] = useState<Feedback>(null);
  const lastfmReturn = useLastfmReturn();
  return (
    <div className="flex flex-col gap-6">
      {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : <LastfmReturnNotice result={lastfmReturn} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <InfoCard user={user} onFeedback={setFeedback} />
        <PrivacyCard user={user} />
      </div>
      <LastfmCard user={user} onFeedback={setFeedback} />
      <BlockedUsersCard />
      <DataExportCard user={user} />
      <PersonalizationCard user={user} />
      <DangerZone user={user} onDeleted={onDeleted} />
    </div>
  );
}
