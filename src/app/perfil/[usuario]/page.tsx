import { Suspense } from "react";
import type { Metadata } from "next";
import { VisitedProfileScreen } from "@/components/profile/VisitedProfileScreen";
import { Spinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Perfil · UNIVER25" };

/** Perfil visitado: /perfil/USUARIO (com ou sem "@"). */
export default function VisitedProfilePage({ params }: PageProps<"/perfil/[usuario]">) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">
          <Spinner label="Abrindo o perfil…" />
        </main>
      }
    >
      <VisitedFromParams params={params} />
    </Suspense>
  );
}

async function VisitedFromParams({ params }: { params: PageProps<"/perfil/[usuario]">["params"] }) {
  const { usuario } = await params;
  return <VisitedProfileScreen handle={decodeURIComponent(usuario)} />;
}
