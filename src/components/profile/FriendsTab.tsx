"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Search, UserX, Users } from "lucide-react";
import { AVATAR_HOVER, Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { TextField } from "@/components/ui/TextField";
import { friendLists, friendSuggestions, findPersonByHandle, profileHref, type FriendView, type PersonCandidate } from "@/data/social";
import type { User } from "@/domain/types";
import { formatLongDate } from "@/lib/format";
import { socialService } from "@/services/social";
import { FriendButton } from "./FriendButton";
import { PersonMenu } from "./PersonMenu";

/** Quantas sugestões mostrar. */
const MAX_SUGGESTIONS = 8;

/**
 * Aba Amigos (perfil - amigos no Figma): encontrar amigos (@ exato e sugestões dos
 * grupos, decidido em 27/11/2026), pedidos recebidos e enviados e a lista de amigos.
 * Avatar e nome de cada pessoa abrem o perfil dela.
 */
export function FriendsTab({ user }: { user: User }) {
  const { friends, incoming, outgoing } = friendLists(user.id);
  const suggestions = friendSuggestions(user.id).slice(0, MAX_SUGGESTIONS);

  return (
    <div className="flex flex-col gap-12">
      <FindFriends viewerId={user.id} />

      {incoming.length > 0 ? (
        <FriendSection title="Pedidos de amizade" count={incoming.length}>
          {incoming.map((f) => (
            <PersonCard key={f.friendshipId} user={f.user} caption={`Pedido em: ${formatLongDate(f.since)}`}>
              <RequestActions friend={f} kind="incoming" />
            </PersonCard>
          ))}
        </FriendSection>
      ) : null}

      <FriendSection title="Amigos" count={friends.length}>
        {friends.length === 0 ? (
          <li className="col-span-full">
            <EmptyState
              icon={<Users size={36} />}
              title="Nenhum amigo ainda"
              description="Busque alguém pelo @ ou adicione quem está nos seus grupos."
            />
          </li>
        ) : (
          friends.map((f) => (
            <PersonCard
              key={f.friendshipId}
              user={f.user}
              caption={`Amigo desde: ${formatLongDate(f.since)}`}
              actions={<PersonMenu targetId={f.user.id} name={f.user.displayName} isFriend block="none" size="sm" />}
              badge={
                <Link
                  href={profileHref(f.user)}
                  aria-label={`Visitar o perfil de ${f.user.displayName}`}
                  className="rounded-full bg-secondary-500 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-950 hover:bg-secondary-200"
                >
                  Visitar
                </Link>
              }
            />
          ))
        )}
      </FriendSection>

      {suggestions.length > 0 ? (
        <FriendSection title="Dos seus grupos" count={suggestions.length}>
          {suggestions.map((c) => (
            <PersonCard key={c.user.id} user={c.user} caption={sharedCaption(c)}>
              <div className="mt-2">
                <FriendButton targetId={c.user.id} friend={c.friend} friendshipId={c.friendshipId} name={c.user.displayName} size="sm" />
              </div>
            </PersonCard>
          ))}
        </FriendSection>
      ) : null}

      {outgoing.length > 0 ? (
        <FriendSection title="Pedidos enviados" count={outgoing.length}>
          {outgoing.map((f) => (
            <PersonCard key={f.friendshipId} user={f.user} caption={`Enviado em: ${formatLongDate(f.since)}`}>
              <RequestActions friend={f} kind="outgoing" />
            </PersonCard>
          ))}
        </FriendSection>
      ) : null}
    </div>
  );
}

function sharedCaption(c: PersonCandidate) {
  const [first, ...rest] = c.shared;
  if (!first) return "";
  return rest.length > 0 ? `Em ${first.name} e mais ${rest.length}` : `Em ${first.name}`;
}

/** Busca pelo @ completo: não lista quem tem conta. */
function FindFriends({ viewerId }: { viewerId: string }) {
  const [handle, setHandle] = useState("");
  const [searched, setSearched] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const found = searched ? findPersonByHandle(viewerId, searched) : null;

  function search(e: FormEvent) {
    e.preventDefault();
    const h = handle.trim().replace(/^@+/, "");
    if (!h) {
      setError("Digite o @ de quem você procura.");
      setSearched(null);
      return;
    }
    setError(null);
    setSearched(h);
  }

  return (
    <section aria-labelledby="encontrar-amigos">
      <h2 id="encontrar-amigos" className="text-body1 font-extrabold">
        Encontrar amigos
      </h2>
      <p className="mt-1 text-label2 text-fg-muted">Busque pelo @ completo, do jeito que a pessoa usa no UNIVER25.</p>
      <form onSubmit={search} className="mt-4 flex max-w-xl items-start gap-3" noValidate role="search">
        <TextField
          label="@ da pessoa"
          hideLabel
          placeholder="usuario"
          value={handle}
          onChange={(e) => {
            setHandle(e.target.value);
            setError(null);
          }}
          error={error}
          leading={<span aria-hidden className="text-fg-muted">@</span>}
          autoCapitalize="none"
          spellCheck={false}
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="outline" className="mt-0.5 shrink-0">
          <Search aria-hidden size={16} /> Buscar
        </Button>
      </form>
      <div aria-live="polite" className="mt-6 max-w-xl">
        {searched && !found ? (
          <p className="flex items-center gap-2 text-body3 text-fg-muted">
            <UserX aria-hidden size={18} /> Ninguém com o @{searched}. Confira se o @ está completo.
          </p>
        ) : null}
        {found ? (
          <ul>
            <PersonCard user={found.user} caption={found.friend === "self" ? "Esse é você." : sharedCaption(found)}>
              {found.friend !== "self" ? (
                <div className="mt-2">
                  <FriendButton
                    targetId={found.user.id}
                    friend={found.friend}
                    friendshipId={found.friendshipId}
                    name={found.user.displayName}
                    block={found.block}
                    canRequest={found.canRequest}
                    size="sm"
                  />
                </div>
              ) : null}
            </PersonCard>
          </ul>
        ) : null}
      </div>
    </section>
  );
}

function FriendSection({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="text-body1 font-extrabold">
        {title} <span className="font-mono text-label2 font-normal text-fg-muted">({count})</span>
      </h2>
      <ul className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{children}</ul>
    </section>
  );
}

/** Pessoa com avatar e nome clicáveis (abrem o perfil). */
function PersonCard({
  user,
  caption,
  badge,
  actions,
  children,
}: {
  user: User;
  caption: string;
  badge?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const href = profileHref(user);
  return (
    <li className="relative flex items-center gap-4">
      <Link href={href} tabIndex={-1} aria-hidden className="group flex shrink-0 rounded-full">
        <Avatar person={user} size="lg" className={cn("size-20 text-xl ring-0", AVATAR_HOVER)} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={href} title={user.displayName} className="block truncate text-body3 font-extrabold hover:text-secondary-500 hover:underline">
          {user.displayName}
        </Link>
        <p title={`@${user.handle}`} className="truncate text-label2 text-fg/90">
          @{user.handle}
        </p>
        {caption ? <p className="mt-1.5 font-mono text-[10px] leading-snug text-fg-muted">{caption}</p> : null}
        {actions ? <div className="mt-2">{actions}</div> : null}
        {children}
      </div>
      {badge ? <div className="absolute -top-2 right-0">{badge}</div> : null}
    </li>
  );
}

function RequestActions({ friend, kind }: { friend: FriendView; kind: "incoming" | "outgoing" }) {
  const [busy, setBusy] = useState<"accept" | "remove" | null>(null);
  const name = friend.user.displayName;
  async function run(action: "accept" | "remove") {
    setBusy(action);
    if (action === "accept") await socialService.accept(friend.friendshipId);
    else await socialService.removeRequest(friend.friendshipId);
    setBusy(null);
  }
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {kind === "incoming" ? (
        <>
          <Button size="sm" loading={busy === "accept"} onClick={() => run("accept")} aria-label={`Aceitar o pedido de ${name}`}>
            Aceitar
          </Button>
          <Button variant="ghost" size="sm" loading={busy === "remove"} onClick={() => run("remove")} aria-label={`Recusar o pedido de ${name}`}>
            Recusar
          </Button>
        </>
      ) : (
        <Button variant="ghost" size="sm" loading={busy === "remove"} onClick={() => run("remove")} aria-label={`Cancelar o pedido para ${name}`}>
          Cancelar pedido
        </Button>
      )}
    </div>
  );
}
