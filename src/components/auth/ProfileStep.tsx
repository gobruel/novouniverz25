"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Spinner } from "@/components/ui/Spinner";
import { TextField } from "@/components/ui/TextField";
import { PROFILE_LIMITS } from "@/domain/constants";
import type { LastfmProfileSuggestion } from "@/services/profile";
import { AuthHeading } from "./AuthShell";

export interface ProfileValues {
  displayName: string;
  handle: string;
  useLastfmPhoto: boolean;
}

export type ProfileSubmitResult = { ok: true } | { ok: false; errors: { displayName?: string; handle?: string }; message?: string };

/**
 * Cadastro › "Seu perfil" (decidido em 27/11/2026): nome, @ e foto. Com o
 * Last.fm conectado, vêm preenchidos pelo perfil de lá (o @ sugerido é o
 * usuário do Last.fm) e a pessoa pode trocar. Sem o Last.fm, preenche na mão
 * e a foto fica com as iniciais. A foto do Last.fm é copiada uma vez.
 */
export function ProfileStep({
  lastfmConnected = false,
  loadSuggestion,
  onSubmit,
}: {
  /** Last.fm conectado: se a sugestão não vier, avisa em vez de fingir que não há Last.fm. */
  lastfmConnected?: boolean;
  /** null: sem Last.fm (ou o Last.fm não respondeu). */
  loadSuggestion: () => Promise<LastfmProfileSuggestion | null>;
  onSubmit: (values: ProfileValues) => Promise<ProfileSubmitResult>;
}) {
  const [loading, setLoading] = useState(true);
  const [suggestion, setSuggestion] = useState<LastfmProfileSuggestion | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [usePhoto, setUsePhoto] = useState(true);
  const [errors, setErrors] = useState<{ displayName?: string; handle?: string }>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadSuggestion()
      .catch(() => null)
      .then((s) => {
      if (!alive) return;
      setSuggestion(s);
      if (s) {
        setDisplayName(s.displayName.slice(0, PROFILE_LIMITS.displayNameMax));
        setHandle(s.handle);
        if (!s.handleAvailable) setErrors({ handle: "Esse @usuário já está em uso. Escolha outro." });
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [loadSuggestion]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const result = await onSubmit({ displayName, handle, useLastfmPhoto: Boolean(suggestion?.imageUrl) && usePhoto });
    setSaving(false);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage(result.message ?? null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 text-body3 text-fg-muted" role="status">
        <Spinner /> Buscando seu perfil no Last.fm…
      </div>
    );
  }

  const photo = suggestion?.imageUrl && usePhoto ? suggestion.imageUrl : null;

  return (
    <div className="animate-enter">
      <AuthHeading title="Seu perfil">
        {suggestion
          ? `Trouxemos o nome, o @ e a foto do seu Last.fm (${suggestion.username}). Pode trocar o que quiser.`
          : "Escolha como você vai aparecer no UNIVER25. Dá para mudar depois na Configuração."}
      </AuthHeading>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-busy={saving}>
        {message ? <Alert tone="error">{message}</Alert> : null}
        {lastfmConnected && !suggestion ? (
          <Alert tone="warning">Não conseguimos buscar seu perfil no Last.fm agora. Preencha aqui; a foto dá para trazer depois na Configuração.</Alert>
        ) : null}
        <div className="flex items-center gap-4">
          <Avatar person={{ id: "novo", displayName: displayName || "?", avatarColor: "#b9cfff", avatarUrl: photo }} size="lg" />
          {suggestion?.imageUrl ? (
            <Checkbox checked={usePhoto} onChange={(e) => setUsePhoto(e.target.checked)} label="Usar a foto do Last.fm" />
          ) : (
            <p className="text-label1 text-fg-muted">Por enquanto a foto é feita com as suas iniciais.</p>
          )}
        </div>
        <TextField
          label="Nome"
          autoComplete="name"
          placeholder="Como você quer ser chamado"
          value={displayName}
          maxLength={PROFILE_LIMITS.displayNameMax}
          onChange={(e) => setDisplayName(e.target.value)}
          error={errors.displayName}
        />
        <TextField
          label="@usuário"
          autoComplete="username"
          placeholder="seu.usuario"
          leading={<span aria-hidden>@</span>}
          value={handle}
          maxLength={PROFILE_LIMITS.handleMax + 1}
          onChange={(e) => setHandle(e.target.value)}
          error={errors.handle}
          hint={`De ${PROFILE_LIMITS.handleMin} a ${PROFILE_LIMITS.handleMax} caracteres: letras, números, ponto e sublinhado.`}
        />
        <Button type="submit" size="lg" loading={saving}>
          Ir para o Dashboard
        </Button>
      </form>
    </div>
  );
}
