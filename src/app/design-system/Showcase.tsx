"use client";

import { useState, type ReactNode } from "react";
import { Bell, Inbox, Plus, Share2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Avatar, AvatarStack } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { ConfirmDialog } from "@/components/ui/Modal";
import { MovementBadge } from "@/components/ui/MovementBadge";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Skeleton, Spinner } from "@/components/ui/Spinner";
import { CountTile, Stat } from "@/components/ui/Stat";
import { SyncStatus } from "@/components/ui/SyncStatus";
import { Tabs } from "@/components/ui/Tabs";
import { FilterChip, Tag } from "@/components/ui/Tag";
import { PasswordField, SearchField, TextField } from "@/components/ui/TextField";
import { listUsers } from "@/data/repository";
import type { Category } from "@/domain/types";

const palette = ["primary", "secondary", "neutral", "info", "success", "warning", "error"] as const;
const steps = ["50", "200", "500", "700", "950"] as const;

const type: [string, string][] = [
  ["text-display", "Display · Open Sans Extrabold Italic 68"],
  ["text-h1", "Heading 1 · Open Sans Extrabold 40"],
  ["text-h2", "Heading 2 · Open Sans Extrabold 32"],
  ["text-h3", "Heading 3 · Open Sans Extrabold 32"],
  ["text-h4", "Heading 4 · Open Sans Extrabold 26"],
  ["text-body1", "Body 1 · Regular 22"],
  ["text-body2", "Body 2 · Black 18"],
  ["text-body3", "Body 3 · Regular 14"],
  ["text-body4", "Body 4 · Black 12"],
  ["text-label1", "Label 1 · Semibold 16"],
  ["text-label2", "Label 2 · Medium 12"],
  ["text-label3", "Label 3 · Bold 12"],
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-white/10 py-10">
      <h2 className="mb-6 text-h4">{title}</h2>
      {children}
    </section>
  );
}

export function DesignSystemShowcase() {
  // Só as pessoas principais da fixture (sem os ouvintes de apoio do Coral).
  const people = listUsers().filter((u) => !u.id.startsWith("u-coral-"));
  const [category, setCategory] = useState<Category>("artist");
  const [tab, setTab] = useState("chart");
  const [filters, setFilters] = useState(["Estreias", "Subiram", "Ocultar pontos"]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="mt-6">
      <Section title="Cores">
        <div className="grid gap-6">
          {palette.map((name) => (
            <div key={name}>
              <p className="mb-2 text-label1 capitalize">{name}</p>
              <div className="flex flex-wrap gap-3">
                {steps.map((s) => (
                  <div key={s} className="flex flex-col items-center gap-1">
                    <span
                      className="size-14 rounded-2xl border border-white/10"
                      style={{ backgroundColor: `var(--color-${name}-${s})` }}
                    />
                    <span className="font-mono text-label2 text-fg-muted">{s}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div>
            <p className="mb-2 text-label1">Movimentos</p>
            <div className="flex flex-wrap gap-3">
              <MovementBadge movement="up" delta={6} />
              <MovementBadge movement="down" delta={4} />
              <MovementBadge movement="re-entry" />
              <MovementBadge movement="new" />
              <MovementBadge movement="same" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Tipografia">
        <div className="flex flex-col gap-4">
          {type.map(([cls, label]) => (
            <div key={cls} className="flex flex-wrap items-baseline gap-x-4">
              <span className={cls}>Semana #78</span>
              <span className="font-mono text-label2 text-fg-muted">{label}</span>
            </div>
          ))}
          <p className="font-mono text-body3">Geist Mono · 03 de jul – 09 de jul</p>
        </div>
      </Section>

      <Section title="Botões">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Botão primário</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="outline">Contorno</Button>
          <Button variant="ghost">Neutro</Button>
          <Button variant="danger">Excluir</Button>
          <Button disabled>Desabilitado</Button>
          <Button loading>Carregando</Button>
          <Button size="sm" icon={<Plus size={14} />}>
            Pequeno
          </Button>
          <Button size="lg">Grande</Button>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <IconButton label="Notificações" icon={<Bell size={18} />} />
          <IconButton label="Notificações novas" icon={<Bell size={18} />} dot />
          <IconButton label="Ativo" icon={<Bell size={18} />} active />
          <IconButton label="Compartilhar" icon={<Share2 size={16} />} size="sm" />
          <IconButton label="Desabilitado" icon={<Bell size={18} />} disabled />
        </div>
      </Section>

      <Section title="Seletores e abas">
        <div className="flex flex-col gap-6">
          <SegmentedControl
            label="Categoria"
            value={category}
            onChange={setCategory}
            options={[
              { value: "artist", label: "Artista" },
              { value: "track", label: "Música" },
              { value: "album", label: "Álbum" },
            ]}
          />
          <Tabs
            label="Seções do grupo"
            idPrefix="ds"
            value={tab}
            onChange={setTab}
            items={[
              { value: "chart", label: "Charts" },
              { value: "feed", label: "Feed", comingSoon: true },
              { value: "conquistas", label: "Conquistas", comingSoon: true },
              { value: "membros", label: "Membros", comingSoon: true },
              { value: "config", label: "Configuração" },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Tag>Grupo 01</Tag>
            <Tag tone="secondary">Atual</Tag>
            <Tag tone="warning">Rascunho</Tag>
            <Tag tone="neutral">Entradas fechadas</Tag>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((f) => (
              <FilterChip key={f} onRemove={() => setFilters((all) => all.filter((x) => x !== f))}>
                {f}
              </FilterChip>
            ))}
            {filters.length > 0 ? (
              <button type="button" className="text-label2 font-semibold text-secondary-500 underline" onClick={() => setFilters([])}>
                Limpar tudo
              </button>
            ) : (
              <span className="text-label2 text-fg-muted">Nenhum filtro ativo</span>
            )}
          </div>
        </div>
      </Section>

      <Section title="Campos">
        <div className="grid max-w-xl gap-4">
          <TextField label="E-mail" type="email" placeholder="voce@email.com" />
          <TextField label="E-mail" type="email" defaultValue="nao-e-um-email" error="Digite um e-mail válido." />
          <PasswordField label="Senha" hint="Mínimo de 8 caracteres." />
          <SearchField label="Buscar no chart" placeholder="Buscar no chart" />
        </div>
      </Section>

      <Section title="Avisos e estados">
        <div className="grid max-w-xl gap-3">
          <Alert tone="success">Link copiado! Compartilhe sem cautela.</Alert>
          <Alert tone="error">Ops. Estamos enfrentando um problema.</Alert>
          <Alert tone="warning">Você atingiu o limite de grupos.</Alert>
          <Alert tone="info">A semana está em fechamento.</Alert>
          <Alert tone="neutral">Aviso neutro.</Alert>
        </div>
        <div className="mt-6 flex flex-col gap-3">
          <SyncStatus connection={{ status: "connected", username: "x", lastSyncAt: "2026-11-20T03:12:00-03:00" }} />
          <SyncStatus connection={{ status: "syncing", username: "x", queued: true }} />
          <SyncStatus connection={{ status: "syncing", username: "x" }} />
          <SyncStatus connection={{ status: "syncing", username: "x", progress: { done: 3, total: 5 }, lastSyncAt: "2026-11-20T03:12:00-03:00" }} />
          <SyncStatus
            connection={{
              status: "error",
              username: "x",
              failure: "temporary",
              message: "O Last.fm não respondeu.",
              nextRetryAt: "2026-11-27T21:05:00-03:00",
              lastAttemptAt: "2026-11-27T21:00:00-03:00",
              lastSyncAt: "2026-11-13T03:00:00-03:00",
            }}
            onRetry={() => {}}
            now={new Date("2026-11-27T21:02:00-03:00")}
          />
          <SyncStatus
            connection={{ status: "error", username: "x", failure: "temporary", message: "O Last.fm não respondeu.", lastAttemptAt: "2026-11-27T20:00:00-03:00" }}
            onRetry={() => {}}
            now={new Date("2026-11-27T21:02:00-03:00")}
          />
          <SyncStatus connection={{ status: "error", username: "x", failure: "permanent", message: "Perfil privado no Last.fm." }} />
          <SyncStatus connection={{ status: "disconnected" }} />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <Spinner label="Carregando chart…" />
          <div className="flex w-64 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Abrir confirmação destrutiva
          </Button>
        </div>
        <ConfirmDialog
          open={confirmOpen}
          description="Esta ação não pode ser desfeita."
          onConfirm={() => setConfirmOpen(false)}
          onCancel={() => setConfirmOpen(false)}
        />
        <EmptyState
          className="mt-6"
          icon={<Inbox size={32} />}
          title="Poxa, nenhum dado"
          description="Ainda não há histórico suficiente para esta semana."
        />
      </Section>

      <Section title="Avatares, capas e números">
        <div className="flex flex-wrap items-center gap-4">
          {people.map((p) => (
            <Avatar key={p.id} person={p} />
          ))}
          <AvatarStack people={people} max={4} label="Ouvintes" />
        </div>
        <div className="mt-6 flex flex-wrap items-end gap-4">
          <CoverImage category="artist" alt="Artista sem imagem" className="w-24" />
          <CoverImage category="track" alt="Música sem imagem" className="w-24" />
          <CoverImage category="album" alt="Imagem quebrada" src="https://example.invalid/x.jpg" className="w-24" />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-8">
          <Stat value={68} label="Plays" />
          <Stat value={81} label="Pontos" />
          <Stat value="#1" label="Pico" />
          <Stat value={60} label="Semanas" />
          <Stat value={78} label="Semanas" layout="label-first" size="lg" />
          <CountTile value={4} label="Estreias" tone="new" />
          <CountTile value={2} label="Subiram" tone="up" />
          <CountTile value={11} label="Saíram" tone="out" />
        </div>
      </Section>
    </div>
  );
}
