"use client";

import { getCurrentUserId, getUser, hasSession } from "@/data/repository";
import { useStoreReady } from "@/data/use-store";
import { Header } from "./Header";
import { UserMenu } from "./UserMenu";

/** Cabeçalho das páginas abertas a todos (Landing, Suporte, Termos, Privacidade): com sessão, mostra o menu da conta. */
export function AccountHeader() {
  const ready = useStoreReady();
  const user = ready && hasSession() ? getUser(getCurrentUserId()) : undefined;
  if (!user) return <Header variant="public" />;
  return <Header homeHref="/dashboard" avatar={<UserMenu user={user} />} />;
}
