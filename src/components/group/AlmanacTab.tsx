"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SearchField } from "@/components/ui/TextField";
import { Tag } from "@/components/ui/Tag";
import { CATEGORY_OPTIONS } from "@/data/categories";
import { ALMANAC_PEOPLE_QUESTIONS, ALMANAC_RECORDS, ALMANAC_ROWS_PREVIEW } from "@/data/almanac-preview";
import { listActiveMembers } from "@/data/repository";
import type { Category, Group } from "@/domain/types";
import { cn } from "@/lib/cn";

/**
 * Almanaque (teste do redesign, 29/11/2026): começa pelo recorde (cartões), mostra o
 * ranking com busca e, ao lado, perguntas sobre as pessoas do grupo. Só o visual, com
 * dados de exemplo; sem o Chart Run na linha (ficaria grande com muitas semanas).
 */
export function AlmanacTab({ group }: { group: Group }) {
  const [category, setCategory] = useState<Category>("artist");
  const [period, setPeriod] = useState<"sempre" | "ano" | "meio">("sempre");
  const [recordId, setRecordId] = useState(ALMANAC_RECORDS[0].id);
  const [query, setQuery] = useState("");
  const members = listActiveMembers(group);
  const [personId, setPersonId] = useState(members[0]?.id ?? "");
  const [question, setQuestion] = useState(ALMANAC_PEOPLE_QUESTIONS[0]);
  const record = ALMANAC_RECORDS.find((r) => r.id === recordId) ?? ALMANAC_RECORDS[0];
  const q = query.trim().toLowerCase();
  const person = members.find((m) => m.id === personId);

  return (
    <section aria-labelledby="almanaque-titulo">
      <div className="flex flex-wrap items-center gap-3">
        <BookOpen aria-hidden size={28} className="text-primary-200" />
        <h2 id="almanaque-titulo" className="text-h3">
          Almanaque
        </h2>
        <Tag tone="neutral">Prévia com dados de exemplo</Tag>
      </div>
      <p className="mt-2 text-body3 text-fg/90">Os recordes do grupo. Escolha um recorde para ver o ranking.</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <SegmentedControl label="Categoria" size="sm" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
        <SegmentedControl
          label="Período"
          size="sm"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "sempre", label: "Sempre" },
            { value: "ano", label: "2026" },
            { value: "meio", label: "Meio do ano" },
          ]}
        />
      </div>

      <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {ALMANAC_RECORDS.map((r) => {
          const on = r.id === recordId;
          return (
            <li key={r.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setRecordId(r.id)}
                className={cn(
                  "flex h-full min-h-[5rem] w-full flex-col justify-between rounded-2xl border p-3 text-left transition-colors",
                  on ? "border-2 border-secondary-500 bg-secondary-500/5" : "border-white/15 hover:border-fg-muted",
                )}
              >
                <span className="text-label1 font-bold">{r.title}</span>
                <span className="text-xs text-fg-muted">{r.measures}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="rounded-card bg-[#14002b] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-h4 font-extrabold">{record.title}</h3>
            <SearchField label="Procurar no ranking" placeholder="Procurar no ranking…" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full sm:w-64" />
          </div>
          <ol className="mt-3">
            {ALMANAC_ROWS_PREVIEW.map((row, i) => {
              const hit = q.length > 0 && row.name.toLowerCase().includes(q);
              return (
                <li
                  key={row.name}
                  className={cn(
                    "grid grid-cols-[2rem_1fr_auto] items-center gap-3 border-b border-white/10 py-2.5 last:border-b-0",
                    hit && "-mx-2 rounded-lg border-transparent bg-secondary-500/10 px-2",
                  )}
                >
                  <span className="text-center text-body1 font-extrabold">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-label1 font-bold">{row.name}</span>
                    <span className="block truncate text-xs text-fg-muted">{row.detail}</span>
                  </span>
                  <span className="text-right">
                    <span className={cn("block font-mono text-h4 leading-none font-bold", row.value === "0" ? "text-fg-muted" : "text-move-new")}>
                      {row.value}
                    </span>
                    <span className="text-xs font-bold tracking-wide text-fg-muted uppercase">{record.unit}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          {q && !ALMANAC_ROWS_PREVIEW.some((r) => r.name.toLowerCase().includes(q)) ? (
            <p className="mt-3 text-label2 text-fg-muted">Ninguém com esse nome neste ranking.</p>
          ) : null}
        </div>

        <div className="rounded-card border border-primary-700 bg-gradient-to-br from-primary-950 to-bg p-5">
          <h3 className="text-body3 font-bold">Pessoas do grupo</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {members.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={m.id === personId}
                title={m.displayName}
                onClick={() => setPersonId(m.id)}
                className={cn("rounded-full border-2 p-0.5", m.id === personId ? "border-secondary-500" : "border-transparent")}
              >
                <Avatar person={m} size="sm" className="ring-0" />
                <span className="sr-only">{m.displayName}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ALMANAC_PEOPLE_QUESTIONS.map((pq) => (
              <button
                key={pq}
                type="button"
                aria-pressed={pq === question}
                onClick={() => setQuestion(pq)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-semibold",
                  pq === question ? "border-secondary-500 text-secondary-500" : "border-fg-muted/40",
                )}
              >
                {pq}
              </button>
            ))}
          </div>
          <p className="mt-4 text-body3 text-fg-muted">
            <b className="text-fg">{person?.displayName ?? "Alguém"}</b> · {question.toLowerCase()}
          </p>
          <p className="mt-1 font-display text-[3rem] leading-none font-extrabold text-move-new italic">–</p>
          <p className="mt-1 text-xs text-fg-muted">O número aparece quando a regra deste recorde for decidida.</p>
        </div>
      </div>
    </section>
  );
}
