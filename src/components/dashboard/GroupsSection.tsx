"use client";

import { Users } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Tag } from "@/components/ui/Tag";
import { LIMITS } from "@/domain/constants";
import { isAdmin } from "@/domain/group-rules";
import type { Group } from "@/domain/types";
import { CreateGroupForm } from "./CreateGroupForm";
import { CreateGroupTile, GroupCard } from "./GroupCard";
import { JoinGroupFlow } from "./JoinGroupFlow";

export type GroupsTab = "list" | "join" | "create";

const tabs: { value: GroupsTab; label: string }[] = [
  { value: "list", label: "Meus grupos" },
  { value: "join", label: "Entrar" },
  { value: "create", label: "Criar" },
];

/** "Seus grupos / Escolha um grupo" (dashboard.jpeg, bloco inferior). */
export function GroupsSection({
  userId,
  groups,
  primaryId,
  tab,
  onTabChange,
  onSetPrimary,
  onGroupAdded,
}: {
  userId: string;
  groups: Group[];
  primaryId: string | null;
  tab: GroupsTab;
  onTabChange: (tab: GroupsTab) => void;
  onSetPrimary: (groupId: string) => void;
  onGroupAdded: (group: Group) => void;
}) {
  const atLimit = groups.length >= LIMITS.maxGroupsPerUser;
  const drafts = groups.filter((g) => g.status === "draft").length;

  return (
    <section aria-labelledby="grupos-titulo" className="scroll-mt-24" id="grupos">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Tag size="lg">Seus grupos</Tag>
          <h2 id="grupos-titulo" className="mt-4 font-display text-h2">
            Escolha um{" "}
            <em className="bg-gradient-to-r from-secondary-500 to-secondary-50 bg-clip-text pr-1 text-transparent">grupo</em>
          </h2>
          <p className="mt-1 text-label1 text-fg/90">
            {groups.length === 0
              ? "Você ainda não participa de nenhum grupo."
              : `Você tem ${groups.length} ${groups.length === 1 ? "grupo" : "grupos"} de ${LIMITS.maxGroupsPerUser}.`}
            {drafts > 0 ? (
              <span className="text-primary-200"> {drafts === 1 ? "1 está em rascunho." : `${drafts} estão em rascunho.`}</span>
            ) : null}
          </p>
        </div>
        <SegmentedControl label="Grupos" options={tabs} value={tab} onChange={onTabChange} />
      </div>

      <div className="mt-10">
        {tab === "list" ? (
          groups.length === 0 ? (
            <EmptyState
              icon={<Users size={36} />}
              title="Nenhum grupo por aqui"
              description="Crie um grupo e convide seus amigos, ou entre em um com o código ou link do convite."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button onClick={() => onTabChange("create")}>Criar grupo</Button>
                  <Button variant="outline" onClick={() => onTabChange("join")}>
                    Entrar com convite
                  </Button>
                </div>
              }
            />
          ) : (
            <>
              {atLimit ? (
                <Alert tone="warning" className="mb-6 max-w-2xl">
                  Você atingiu o limite de grupos.
                  <span className="mt-1 block font-normal">
                    Cada pessoa participa de até {LIMITS.maxGroupsPerUser} grupos, contando os que criou.
                  </span>
                </Alert>
              ) : null}
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {groups.map((g) => (
                  <GroupCard
                    key={g.id}
                    group={g}
                    isPrimary={g.id === primaryId}
                    isAdmin={isAdmin(g, userId)}
                    onSetPrimary={() => onSetPrimary(g.id)}
                  />
                ))}
                {!atLimit ? <CreateGroupTile onClick={() => onTabChange("create")} /> : null}
              </div>
            </>
          )
        ) : tab === "join" ? (
          <JoinGroupFlow userId={userId} atLimit={atLimit} onDone={onGroupAdded} />
        ) : (
          <CreateGroupForm userId={userId} atLimit={atLimit} onDone={onGroupAdded} />
        )}
      </div>
    </section>
  );
}
