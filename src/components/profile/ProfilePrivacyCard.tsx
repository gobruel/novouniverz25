"use client";

import { useState, type ReactNode } from "react";
import type { User } from "@/domain/types";
import { SettingsSection } from "@/components/ui/SettingsCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Switch } from "@/components/ui/Switch";
import { FRIEND_REQUEST_OPTIONS, GROUP_INVITE_OPTIONS } from "@/data/privacy-texts";
import { privacyOrDefault, type PrivacySettings } from "@/domain/privacy-rules";
import { cn } from "@/lib/cn";
import { privacyService } from "@/services/privacy";

/**
 * Privacidade (regras › Social da Fase 3 › Privacidade do perfil): os 4 interruptores.
 * Cada mudança é gravada na hora; se falhar, volta ao que estava.
 */
export function PrivacyCard({ user }: { user: User }) {
  const [value, setValue] = useState<PrivacySettings>(() => privacyOrDefault(user.privacy));
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function change(patch: Partial<PrivacySettings>) {
    const before = value;
    const next = { ...value, ...patch };
    setValue(next);
    setSaving(true);
    setStatus(null);
    const r = await privacyService.update(next);
    setSaving(false);
    if (r.ok) setStatus({ tone: "success", text: "Salvo." });
    else {
      setValue(before);
      setStatus({ tone: "error", text: "Não deu para salvar. Tente de novo." });
    }
  }

  return (
    <SettingsSection title="Privacidade" description="Quem divide um grupo com você ou é seu amigo vê o seu perfil completo. Seu top aparece nos charts dos seus grupos.">
      <div className="flex flex-col divide-y divide-white/10">
        <PrivacyRow
          title="Top 1 da semana na prévia"
          hint="Quem não é seu amigo nem divide um grupo (e quem visita sem conta) vê seu #1 de artista, música e álbum da última semana."
          control={<Switch label="Top 1 da semana na prévia" checked={value.showTopInPreview} disabled={saving} onChange={(v) => change({ showTopInPreview: v })} />}
        />
        <PrivacyRow
          title="Aparecer em “Dos seus grupos”"
          hint="Sugestões de amizade para quem divide um grupo com você."
          control={<Switch label="Aparecer em Dos seus grupos" checked={value.inSuggestions} disabled={saving} onChange={(v) => change({ inSuggestions: v })} />}
        />
        <PrivacyRow
          title="Quem pode pedir amizade"
          stacked
          control={
            <SegmentedControl
              label="Quem pode pedir amizade"
              size="sm"
              options={FRIEND_REQUEST_OPTIONS}
              value={value.friendRequests}
              onChange={(v) => v !== value.friendRequests && !saving && change({ friendRequests: v })}
            />
          }
        />
        <PrivacyRow
          title="Quem pode convidar para grupo"
          stacked
          control={
            <SegmentedControl
              label="Quem pode convidar para grupo"
              size="sm"
              options={GROUP_INVITE_OPTIONS}
              value={value.groupInvites}
              onChange={(v) => v !== value.groupInvites && !saving && change({ groupInvites: v })}
            />
          }
        />
      </div>
      <p role="status" className={cn("mt-3 min-h-5 text-label2", status?.tone === "error" ? "text-error-200" : "text-fg-muted")}>
        {saving ? "Salvando…" : (status?.text ?? "")}
      </p>
    </SettingsSection>
  );
}

function PrivacyRow({ title, hint, control, stacked }: { title: string; hint?: string; control: ReactNode; stacked?: boolean }) {
  return (
    <div className={cn("flex gap-4 py-3", stacked ? "flex-col items-start gap-2" : "items-center justify-between")}>
      <div className="min-w-0">
        <p className="text-body3 font-bold">{title}</p>
        {hint ? <p className="mt-0.5 text-label2 text-fg-muted">{hint}</p> : null}
      </div>
      {control}
    </div>
  );
}
