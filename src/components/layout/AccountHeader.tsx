"use client";

import { getCurrentUserId, getUser, hasSession } from "@/data/repository";
import { useMockDbReady } from "@/data/use-mock-db";
import { Header } from "./Header";
import { UserMenu } from "./UserMenu";

/** Cabeçalho das páginas abertas a todos (Landing, Suporte, Termos, Privacidade): com sessão, mostra o menu da conta. */
export function AccountHeader() {
  const ready = useMockDbReady();
  const user = ready && hasSession() ? getUser(getCurrentUserId()) : undefined;
  if (!user) return <Header variant="public" />;
  return <Header homeHref="/dashboard" avatar={<UserMenu user={user} />} />;
}
