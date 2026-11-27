"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { AvatarStack } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tag } from "@/components/ui/Tag";
import { TextField } from "@/components/ui/TextField";
import { getUser, listActiveMembers } from "@/data/repository";
import { LIMITS } from "@/domain/constants";
import { localDay, nextFullWeekStart, parseInviteInput, type JoinBlock } from "@/domain/group-rules";
import type { Group } from "@/domain/types";
import { formatDayLong, formatDayWithWeekday } from "@/lib/format";
import { groupService } from "@/services/groups";

type State =
  | { step: "input" }
  | { step: "preview"; group: Group; block: JoinBlock | null }
  | { step: "done"; group: Group; countsFromWeekStart?: string };

const blockText: Record<JoinBlock, { tone: "warning" | "error"; title: string; detail: string }> = {
  "already-member": { tone: "warning", title: "Você já participa deste grupo.", detail: "Ele está na sua lista de grupos." },
  "group-limit": {
    tone: "warning",
    title: "Você atingiu o limite de grupos.",
    detail: `Cada pessoa participa de até ${LIMITS.maxGroupsPerUser} grupos, contando os que criou. Saia de um grupo para entrar em outro.`,
  },
  "entries-closed": {
    tone: "warning",
    title: "As entradas deste grupo estão fechadas.",
    detail: "Quem administra o grupo fechou novas entradas. Peça para reabrir.",
  },
  "group-full": {
    tone: "warning",
    title: "Este grupo está lotado.",
    detail: `Cada grupo tem até ${LIMITS.maxMembersPerGroup} membros.`,
  },
};

/**
 * Entrar em grupo (mapa-de-telas › Entrar em grupo): código ou link → prévia
 * com avisos → confirmação → sucesso. Também usado pela rota /convite/[codigo].
 */
export function JoinGroupFlow({
  userId,
  initialCode,
  atLimit,
  onDone,
}: {
  userId: string;
  initialCode?: string;
  /** No limite de grupos: explica antes mesmo de pedir o código. */
  atLimit?: boolean;
  onDone: (group: Group) => void;
}) {
  const [input, setInput] = useState(initialCode ?? "");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [loading, setLoading] = useState(false);
  const [state, setState] = useState<State>({ step: "input" });
  const autoLooked = useRef(false);

  async function lookUp(raw: string) {
    const code = parseInviteInput(raw);
    setInvalid(false);
    if (!code) {
      setFieldError("Cole o código (ex.: UNIV-7K2Q) ou o link do convite.");
      return;
    }
    setFieldError(null);
    setLoading(true);
    const result = await groupService.previewInvite(code, userId);
    setLoading(false);
    if (result.ok) setState({ step: "preview", group: result.group, block: result.block });
    else setInvalid(true);
  }

  // Link de convite: busca a prévia direto.
  useEffect(() => {
    if (initialCode && !autoLooked.current) {
      autoLooked.current = true;
      void lookUp(initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  async function join(group: Group) {
    setLoading(true);
    const result = await groupService.joinGroup(group.inviteCode, userId);
    setLoading(false);
    if (result.ok) setState({ step: "done", group: result.group, countsFromWeekStart: result.countsFromWeekStart });
    else if (result.error === "invalid-invite") {
      setState({ step: "input" });
      setInvalid(true);
    } else setState({ step: "preview", group, block: result.error });
  }

  if (state.step === "done") {
    return (
      <Card className="max-w-2xl p-6 sm:p-8">
        <CheckCircle2 aria-hidden size={36} className="text-secondary-500" />
        <h3 className="mt-4 font-display text-h3 break-words">Você entrou no {state.group.name}!</h3>
        <p className="mt-2 text-body3 text-fg/90">
          {state.countsFromWeekStart ? (
            <>
              Você passa a contar no chart a partir da semana de{" "}
              <b>{formatDayLong(state.countsFromWeekStart)}</b>. As semanas anteriores não mudam.
            </>
          ) : (
            <>O grupo está em rascunho: seu histórico entra no chart de rascunho, que é recalculado a cada entrada.</>
          )}
        </p>
        <div className="mt-6 flex justify-end">
          <Button onClick={() => onDone(state.group)}>Ver no Dashboard</Button>
        </div>
      </Card>
    );
  }

  if (state.step === "preview") {
    return (
      <InvitePreview
        group={state.group}
        block={state.block}
        userId={userId}
        loading={loading}
        onBack={() => setState({ step: "input" })}
        onJoin={() => join(state.group)}
      />
    );
  }

  if (atLimit) {
    const b = blockText["group-limit"];
    return (
      <Alert tone={b.tone} className="max-w-2xl">
        {b.title}
        <span className="mt-1 block font-normal">{b.detail}</span>
      </Alert>
    );
  }

  return (
    <Card className="max-w-2xl p-6 sm:p-8">
      <form
        noValidate
        aria-busy={loading}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void lookUp(input);
        }}
        className="flex flex-col gap-5"
      >
        <h3 className="font-display text-h4">Entrar em um grupo</h3>
        <p className="text-body3 text-fg-muted">Os grupos são privados. Para entrar, use o código ou o link que você recebeu.</p>
        {invalid ? (
          <Alert tone="error">
            Convite inválido ou expirado.
            <span className="mt-1 block font-normal">Confira o código ou peça um convite novo para quem administra o grupo.</span>
          </Alert>
        ) : null}
        <TextField
          label="Código ou link do convite"
          placeholder="UNIV-7K2Q ou https://…/convite/UNIV-7K2Q"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          error={fieldError}
        />
        <div className="flex justify-end">
          <Button type="submit" loading={loading}>
            Continuar
          </Button>
        </div>
      </form>
    </Card>
  );
}

function InvitePreview({
  group,
  block,
  userId,
  loading,
  onBack,
  onJoin,
}: {
  group: Group;
  block: JoinBlock | null;
  userId: string;
  loading: boolean;
  onBack: () => void;
  onJoin: () => void;
}) {
  const members = listActiveMembers(group);
  const user = getUser(userId);
  const started = group.status === "started";
  const future = group.startDate > localDay(new Date());
  const countsFrom = started ? nextFullWeekStart(new Date()) : null;
  const b = block ? blockText[block] : null;

  return (
    <Card className="max-w-2xl p-6 sm:p-8">
      <p className="text-label2 text-fg-muted">Convite para</p>
      <h3 title={group.name} className="mt-1 line-clamp-3 font-display text-h3 break-words">{group.name}</h3>
      {group.tagline ? <p className="mt-1 text-body3 text-fg/90">{group.tagline}</p> : null}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AvatarStack people={members} size="sm" max={6} label={`${members.length} membros`} />
        <span className="text-label1 text-fg-muted">
          {members.length}/{LIMITS.maxMembersPerGroup} membros
        </span>
        {started ? <Tag tone="neutral">Iniciado</Tag> : <Tag tone="warning">Rascunho</Tag>}
        <Tag tone="neutral">Top {group.chartSize}</Tag>
      </div>
      <p className="mt-3 text-label1 text-fg-muted">
        {future ? "Começa em" : "Desde"} {formatDayWithWeekday(group.startDate)}
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {b ? (
          <Alert tone={b.tone}>
            {b.title}
            <span className="mt-1 block font-normal">{b.detail}</span>
          </Alert>
        ) : (
          <>
            <Alert tone="info">
              Sua entrada pode afetar o chart do grupo.
              <span className="mt-1 block font-normal">
                {started ? (
                  <>
                    O grupo já começou: você passa a contar a partir da semana de <b>{formatDayLong(countsFrom!)}</b>, a
                    próxima semana inteira. As semanas já fechadas não mudam.
                  </>
                ) : (
                  <>
                    O grupo está em rascunho: seu histórico desde {formatDayLong(group.startDate)} será buscado e o
                    chart de rascunho será recalculado.
                  </>
                )}
              </span>
            </Alert>
            {user?.lastfm.status === "disconnected" ? (
              <Alert tone="warning">
                Seu Last.fm ainda não está conectado.
                <span className="mt-1 block font-normal">Você pode entrar agora, mas seus plays só contam depois de conectar.</span>
              </Alert>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="ghost" onClick={onBack} disabled={loading}>
          Voltar
        </Button>
        {!b ? (
          <Button onClick={onJoin} loading={loading}>
            Entrar no grupo
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
