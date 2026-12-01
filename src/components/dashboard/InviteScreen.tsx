"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { startPageLoading } from "@/components/layout/PageLoadingBar";
import { Spinner } from "@/components/ui/Spinner";
import { useStoreReady } from "@/data/use-store";
import { getCurrentUserId } from "@/data/repository";
import { setPrimaryGroup } from "@/services/session";
import { JoinGroupFlow } from "./JoinGroupFlow";

/** Entrada por link de convite. Ao terminar, volta ao Dashboard com o grupo selecionado. */
export function InviteScreen({ code }: { code: string }) {
  const ready = useStoreReady();
  const router = useRouter();
  const userId = ready ? getCurrentUserId() : null;

  return (
    <>
      <Header homeHref={userId === "" ? "/" : "/dashboard"} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-8 sm:py-20">
        {userId ? (
          <JoinGroupFlow
            key={userId}
            userId={userId}
            initialCode={code}
            onDone={(group) => {
              setPrimaryGroup(userId, group.id);
              startPageLoading();
              router.push("/dashboard");
            }}
          />
        ) : userId === "" ? (
          // Sem login: getCurrentUserId() devolve "" (antes ficava girando para sempre).
          <EmptyState
            icon={<Users size={36} />}
            title="Você foi convidado para um grupo"
            description="Entre na sua conta para ver o grupo e aceitar o convite. Ainda não tem conta? Crie a sua e depois abra este link de novo."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link href={`/entrar?voltar=${encodeURIComponent(`/convite/${encodeURIComponent(code)}`)}`} className={buttonClasses("primary", "md")}>
                  Entrar
                </Link>
                <Link href="/cadastro" className={buttonClasses("ghost", "md")}>
                  Criar conta
                </Link>
              </div>
            }
          />
        ) : (
          <Spinner label="Abrindo o convite…" />
        )}
      </main>
      <Footer />
    </>
  );
}
