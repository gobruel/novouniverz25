"use client";

import { useState, type FormEvent } from "react";
import { CalendarCheck2, Check, CheckCircle2, Copy } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { CHART_SIZES, LIMITS, MIN_GROUP_START_DATE } from "@/domain/constants";
import { adjustStartDate, localDay } from "@/domain/group-rules";
import type { ChartSize, Group, JoinPolicy } from "@/domain/types";
import { formatDayLong, formatDayWithWeekday } from "@/lib/format";
import { cn } from "@/lib/cn";
import { groupService } from "@/services/groups";
import { inviteLink } from "./invite-link";

type Step = "form" | "confirm" | "done";
type Errors = Partial<Record<"name" | "date" | "size", string>>;

/** Única política da v1 (regras › Ciclo de vida do grupo). */
const POLICY: JoinPolicy = "next-full-week";

/**
 * Criar grupo (mapa-de-telas › Criação e entrada em grupo):
 * formulário → confirmação → grupo criado em rascunho, com o convite.
 */
export function CreateGroupForm({
  userId,
  atLimit,
  onDone,
}: {
  userId: string;
  atLimit: boolean;
  onDone: (group: Group) => void;
}) {
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [chosenDate, setChosenDate] = useState("");
  const [size, setSize] = useState<ChartSize | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<"group-limit" | null>(null);
  const [created, setCreated] = useState<Group | null>(null);

  const adjusted = chosenDate ? adjustStartDate(chosenDate) : null;

  if (atLimit && step !== "done") {
    return (
      <Alert tone="warning">
        Você atingiu o limite de grupos.
        <span className="mt-1 block font-normal">
          Cada pessoa participa de até {LIMITS.maxGroupsPerUser} grupos, contando os que criou. Saia de um grupo para
          criar outro.
        </span>
      </Alert>
    );
  }

  function validate(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {
      name: name.trim() ? undefined : "Dê um nome ao grupo.",
      date: chosenDate ? undefined : "Escolha a data inicial.",
      size: size ? undefined : "Escolha o tamanho do chart.",
    };
    setErrors(next);
    if (!next.name && !next.date && !next.size) setStep("confirm");
  }

  async function create() {
    setLoading(true);
    setFormError(null);
    const result = await groupService.createGroup(
      { name, tagline, chosenStartDate: chosenDate, chartSize: size!, policy: POLICY },
      userId,
    );
    setLoading(false);
    if (result.ok) {
      setCreated(result.group);
      setStep("done");
    } else setFormError(result.error);
  }

  if (step === "done" && created) return <Created group={created} onDone={() => onDone(created)} />;

  if (step === "confirm" && adjusted && size) {
    return (
      <Card className="max-w-2xl p-6 sm:p-8">
        <h3 className="font-display text-h4">Confira antes de criar</h3>
        <dl className="mt-6 grid gap-4 text-body3 sm:grid-cols-[10rem_1fr]">
          <dt className="text-fg-muted">Nome</dt>
          <dd className="font-bold break-words">{name.trim()}</dd>
          {tagline.trim() ? (
            <>
              <dt className="text-fg-muted">Descrição</dt>
              <dd className="break-words">{tagline.trim()}</dd>
            </>
          ) : null}
          <dt className="text-fg-muted">Data inicial</dt>
          <dd className="first-letter:uppercase">{formatDayWithWeekday(adjusted.date)}</dd>
          <dt className="text-fg-muted">Tamanho do chart</dt>
          <dd>Top {size}</dd>
          <dt className="text-fg-muted">Política</dt>
          <dd>Próxima semana inteira</dd>
        </dl>
        <p className="mt-6 rounded-xl bg-white/5 p-4 text-label1 text-fg/90">
          O grupo nasce em <b>rascunho</b>. Convide as pessoas e, quando todas tiverem entrado, use{" "}
          <b>Iniciar grupo</b>. A política não pode ser alterada depois do início.
        </p>
        {formError ? (
          <Alert tone="warning" className="mt-4">
            Você atingiu o limite de grupos.
          </Alert>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="ghost" onClick={() => setStep("form")} disabled={loading}>
            Voltar
          </Button>
          <Button onClick={create} loading={loading}>
            Criar grupo
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="max-w-3xl p-6 sm:p-8">
      <form noValidate onSubmit={validate} className="flex flex-col gap-6">
        <h3 className="font-display text-h4">Novo grupo</h3>
        <TextField label="Nome do grupo" value={name} onChange={(e) => {
            setName(e.target.value);
            setErrors((x) => ({ ...x, name: undefined }));
          }} error={errors.name} />
        <TextField
          label="Descrição (opcional)"
          placeholder="Ex.: Tudo o que tocou nas calls"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <TextField
            label="Data inicial"
            type="date"
            min={MIN_GROUP_START_DATE}
            value={chosenDate}
            onChange={(e) => {
              setChosenDate(e.target.value);
              setErrors((x) => ({ ...x, date: undefined }));
            }}
            error={errors.date}
            hint="Os charts vão de sexta a quinta. O grupo sempre começa numa sexta-feira."
            className="sm:max-w-xs"
          />
          {adjusted ? <AdjustedDate chosen={chosenDate} adjusted={adjusted} /> : null}
        </div>

        <fieldset aria-describedby={errors.size ? "tamanho-erro" : undefined}>
          <legend className="text-label1">Tamanho do chart</legend>
          <p className="mt-1 text-label2 text-fg-muted">
            Quantos itens o chart do grupo mostra. A pontuação não muda: o 1º de cada pessoa continua valendo 25.
          </p>
          <div role="radiogroup" aria-label="Tamanho do chart" className="mt-3 grid grid-cols-3 gap-3 sm:max-w-md">
            {CHART_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                onClick={() => {
                  setSize(s);
                  setErrors((x) => ({ ...x, size: undefined }));
                }}
                className={cn(
                  "flex h-20 flex-col items-center justify-center rounded-2xl border transition-colors",
                  size === s
                    ? "border-2 border-primary-500 bg-neutral-500/60 text-fg"
                    : "border-fg-muted/50 text-fg-muted hover:border-fg hover:text-fg",
                )}
              >
                {size === s ? <span className="text-[10px] font-bold text-secondary-500 uppercase">Escolhido</span> : null}
                <span className="font-display text-h4">Top {s}</span>
              </button>
            ))}
          </div>
          {errors.size ? (
            <p id="tamanho-erro" className="mt-1.5 text-label2 text-error-200">
              {errors.size}
            </p>
          ) : null}
        </fieldset>

        <fieldset>
          <legend className="text-label1">Política de entrada</legend>
          <label className="mt-3 flex items-start gap-3 rounded-2xl border-2 border-primary-500 p-4">
            <input type="radio" checked readOnly name="policy" className="mt-1 accent-primary-500" />
            <span>
              <span className="block text-body3 font-bold">Próxima semana inteira</span>
              <span className="mt-1 block text-label2 text-fg-muted">
                Antes do início, cada entrada recalcula o chart de rascunho. Depois do início, quem entrar passa a
                contar a partir da primeira semana que começar depois da entrada, sem mudar o passado. A política não
                pode ser alterada depois que o grupo começa.
              </span>
            </span>
          </label>
        </fieldset>

        <div className="flex justify-end">
          <Button type="submit">Continuar</Button>
        </div>
      </form>
    </Card>
  );
}

function AdjustedDate({ chosen, adjusted }: { chosen: string; adjusted: ReturnType<typeof adjustStartDate> }) {
  const future = adjusted.date > localDay(new Date());
  return (
    <div role="status" className="flex items-start gap-2 rounded-xl bg-primary-950/70 px-4 py-3 text-label1 text-primary-50">
      <CalendarCheck2 aria-hidden size={18} className="mt-0.5 shrink-0 text-primary-200" />
      <p>
        {adjusted.clampedToMin ? (
          <>
            O histórico começa em 2025. O grupo vai começar na primeira sexta permitida:{" "}
            <b>{formatDayLong(adjusted.date)}</b>.
          </>
        ) : adjusted.adjusted ? (
          <>
            {formatDayLong(chosen)} não é sexta-feira. O grupo vai começar na sexta mais próxima:{" "}
            <b>{formatDayWithWeekday(adjusted.date)}</b>.
          </>
        ) : (
          <>
            O grupo começa em <b>{formatDayWithWeekday(adjusted.date)}</b>.
          </>
        )}
        {future ? " A data está no futuro: o grupo espera até lá para começar a contar." : null}
      </p>
    </div>
  );
}

function Created({ group, onDone }: { group: Group; onDone: () => void }) {
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);
  const link = inviteLink(group.inviteCode);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("ok");
    } catch {
      setCopied("error");
    }
  }

  return (
    <Card className="max-w-2xl p-6 sm:p-8">
      <CheckCircle2 aria-hidden size={36} className="text-secondary-500" />
      <h3 className="mt-4 font-display text-h3 break-words">{group.name} foi criado!</h3>
      <p className="mt-2 text-body3 text-fg/90">
        O grupo está em rascunho. Mande o convite para as pessoas e, quando todas tiverem entrado, use{" "}
        <b>Iniciar grupo</b>.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-[auto_1fr]">
        <div>
          <p className="text-label2 text-fg-muted">Código</p>
          <p className="mt-1 font-mono text-h4 font-bold tracking-wider">{group.inviteCode}</p>
        </div>
        <div className="min-w-0">
          <p className="text-label2 text-fg-muted">Link</p>
          <p className="mt-1 truncate rounded-lg bg-field px-3 py-2 font-mono text-label1">{link}</p>
        </div>
      </div>
      {copied === "ok" ? (
        <Alert tone="success" className="mt-4">
          Link copiado! Compartilhe sem cautela.
        </Alert>
      ) : copied === "error" ? (
        <Alert tone="error" className="mt-4">
          Não deu para copiar. Selecione o link e copie manualmente.
        </Alert>
      ) : null}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={copy} icon={copied === "ok" ? <Check size={18} /> : <Copy size={18} />}>
          Copiar link
        </Button>
        <Button onClick={onDone}>Ver no Dashboard</Button>
      </div>
    </Card>
  );
}
