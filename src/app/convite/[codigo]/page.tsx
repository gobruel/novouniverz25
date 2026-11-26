import { Suspense } from "react";
import type { Metadata } from "next";
import { InviteScreen } from "@/components/dashboard/InviteScreen";
import { Spinner } from "@/components/ui/Spinner";

export const metadata: Metadata = { title: "Convite · UNIVER25" };

/** Link de convite: /convite/CODIGO abre a prévia do grupo. */
export default function InvitePage({ params }: PageProps<"/convite/[codigo]">) {
  // O código só existe em tempo de execução: fica dentro do Suspense.
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">
          <Spinner label="Abrindo o convite…" />
        </main>
      }
    >
      <InviteFromParams params={params} />
    </Suspense>
  );
}

async function InviteFromParams({ params }: { params: PageProps<"/convite/[codigo]">["params"] }) {
  const { codigo } = await params;
  return <InviteScreen code={decodeURIComponent(codigo)} />;
}
