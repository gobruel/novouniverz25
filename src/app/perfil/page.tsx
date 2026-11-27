import { Suspense } from "react";
import type { Metadata } from "next";
import { ProfileScreen } from "@/components/profile/ProfileScreen";
import { Spinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Perfil · UNIVER25" };

/** Perfil pessoal: /perfil (?aba=, ?categoria=, ?semana=, ?editar=1). */
export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">
          <Spinner label="Abrindo o perfil…" />
        </main>
      }
    >
      <ProfileScreen />
    </Suspense>
  );
}
