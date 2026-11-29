"use client";

import { useState } from "react";
import { Check, Upload } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { SettingsSection } from "@/components/ui/SettingsCard";
import { profileSummary } from "@/data/personal-chart";
import { EMPTY_LOOK, PROFILE_ACCENTS, PROFILE_COVERS, accentOf, coverOf } from "@/data/profile-look";
import { getItem, getUserWeeklyRanking } from "@/data/repository";
import type { ProfileLook, User } from "@/domain/types";
import { cn } from "@/lib/cn";
import { profileLookService } from "@/services/profile-look";

/**
 * Configuração › Personalização (teste do redesign, 29/11/2026): capa, cor de
 * destaque e música do perfil, com prévia ao vivo. Grava no banco de teste
 * (update_profile_look). Avatar: a foto do Last.fm continua no card do Last.fm;
 * enviar imagem fica para decidir (armazenamento e moderação).
 */
export function PersonalizationCard({ user }: { user: User }) {
  const saved = user.look ?? EMPTY_LOOK;
  const [draft, setDraft] = useState<ProfileLook>(saved);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"ok" | "error" | null>(null);
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  // Músicas do seu chart pessoal da última semana com dados.
  const summary = profileSummary(user);
  const tracks = summary.week
    ? (getUserWeeklyRanking(user.id, summary.week.id, "track")?.entries ?? [])
        .slice(0, 8)
        .map((e) => getItem(e.itemId))
        .filter((i) => i !== undefined)
    : [];

  const cover = coverOf(draft.cover);
  const accent = accentOf(draft.accent);

  async function save() {
    setBusy(true);
    const r = await profileLookService.update(draft);
    setBusy(false);
    setResult(r.ok ? "ok" : "error");
  }

  return (
    <SettingsSection title="Personalização" description="Como os outros veem o seu perfil. O chart não muda.">
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <fieldset>
            <legend className="mb-2.5 text-xs font-semibold tracking-wide text-fg-muted uppercase">Avatar</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border-2 border-secondary-500 p-3">
                <Avatar person={user} size="md" className="ring-0" />
                <span className="text-body3">
                  <b className="block">Foto do Last.fm</b>
                  <span className="text-label2 text-fg-muted">Troca no card do Last.fm</span>
                </span>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-fg-muted/40 p-3 opacity-60" title="Em breve">
                <span className="inline-flex size-11 items-center justify-center rounded-full border border-dashed border-fg-muted">
                  <Upload aria-hidden size={16} />
                </span>
                <span className="text-body3">
                  <b className="block">Enviar imagem</b>
                  <span className="text-label2 text-fg-muted">Em breve</span>
                </span>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2.5 text-xs font-semibold tracking-wide text-fg-muted uppercase">Cor de destaque</legend>
            <div className="flex flex-wrap gap-2.5">
              {PROFILE_ACCENTS.map((a) => {
                const on = (draft.accent ?? "roxo") === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={on}
                    aria-label={a.label}
                    title={a.label}
                    onClick={() => setDraft({ ...draft, accent: a.id === "roxo" ? null : a.id })}
                    className={cn("inline-flex size-10 items-center justify-center rounded-xl border-[3px]", on ? "border-fg" : "border-transparent")}
                    style={{ backgroundColor: a.hex, color: a.onAccent }}
                  >
                    {on ? <Check aria-hidden size={16} /> : null}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2.5 text-xs font-semibold tracking-wide text-fg-muted uppercase">Capa</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              <button
                type="button"
                aria-pressed={!draft.cover}
                onClick={() => setDraft({ ...draft, cover: null })}
                className={cn(
                  "flex h-12 items-center justify-center rounded-xl border-[3px] bg-[repeating-linear-gradient(45deg,#ffffff10_0_6px,transparent_6px_12px)] text-xs text-fg-muted",
                  !draft.cover ? "border-fg" : "border-transparent outline outline-1 -outline-offset-1 outline-fg-muted/40",
                )}
              >
                Sem capa
              </button>
              {PROFILE_COVERS.map((c) => {
                const on = draft.cover === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    aria-label={c.label}
                    title={c.label}
                    onClick={() => setDraft({ ...draft, cover: c.id })}
                    className={cn("h-12 rounded-xl border-[3px]", on ? "border-fg" : "border-transparent")}
                    style={{ background: c.css }}
                  />
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2.5 text-xs font-semibold tracking-wide text-fg-muted uppercase">Música do perfil</legend>
            {tracks.length === 0 ? (
              <p className="text-label2 text-fg-muted">As opções vêm das músicas do seu chart; aparecem quando houver uma semana com dados.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={!draft.track}
                  onClick={() => setDraft({ ...draft, track: null })}
                  className={cn("rounded-full border px-3.5 py-2 text-label2", !draft.track ? "border-secondary-500 text-secondary-500" : "border-fg-muted/40")}
                >
                  Nenhuma
                </button>
                {tracks.map((t) => {
                  const on = draft.track?.name === t.name && draft.track?.artist === (t.artistName ?? null);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setDraft({ ...draft, track: { name: t.name, artist: t.artistName ?? null, imageUrl: t.imageUrl ?? null } })}
                      className={cn(
                        "inline-flex max-w-full items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-label2",
                        on ? "border-secondary-500 text-secondary-500" : "border-fg-muted/40",
                      )}
                    >
                      <CoverImage src={t.imageUrl} alt="" category="track" className="w-7 rounded-full" />
                      <span className="truncate">
                        {t.name}
                        {t.artistName ? <span className="text-fg-muted"> · {t.artistName}</span> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          {result === "ok" && !changed ? <Alert tone="success">Personalização salva.</Alert> : null}
          {result === "error" ? <Alert tone="error">Não deu para salvar agora. Tente de novo.</Alert> : null}
          <div className="flex justify-end gap-2.5">
            <Button variant="ghost" size="sm" disabled={!changed || busy} onClick={() => setDraft(saved)}>
              Desfazer
            </Button>
            <Button size="sm" loading={busy} disabled={!changed} onClick={save}>
              Salvar
            </Button>
          </div>
        </div>

        <div>
          <p className="mb-2.5 text-xs font-semibold tracking-wide text-fg-muted uppercase">Prévia</p>
          <div className="overflow-hidden rounded-card border border-white/10">
            <div
              className="h-20"
              style={{
                background: cover?.css ?? "transparent",
                maskImage: "linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.85) 35%, transparent 100%)",
                WebkitMaskImage: "linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.85) 35%, transparent 100%)",
              }}
            />
            <div className="px-5 pb-5">
              <Avatar
                person={user}
                size="lg"
                className="-mt-8 ring-0"
                style={{ boxShadow: `0 0 0 4px var(--color-bg), 0 0 0 7px ${accent.hex}` }}
              />
              <p className="mt-3 font-display text-h4 leading-tight font-extrabold">{user.displayName}</p>
              <p className="text-label2 text-fg-muted">@{user.handle}</p>
              {draft.track ? (
                <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-surface p-2" style={{ borderLeft: `3px solid ${accent.hex}` }}>
                  <CoverImage src={draft.track.imageUrl} alt="" category="track" className="w-9 rounded-md" />
                  <span className="min-w-0 truncate text-label2">
                    <b>{draft.track.name}</b>
                    {draft.track.artist ? <span className="text-fg-muted"> · {draft.track.artist}</span> : null}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </SettingsSection>
  );
}
