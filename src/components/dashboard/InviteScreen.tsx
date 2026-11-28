"use client";

import { useRouter } from "next/navigation";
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
      <Header homeHref="/dashboard" />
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
        ) : (
          <Spinner label="Abrindo o convite…" />
        )}
      </main>
      <Footer />
    </>
  );
}
