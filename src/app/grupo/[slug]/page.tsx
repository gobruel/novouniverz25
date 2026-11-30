import { Suspense } from "react";
import type { Metadata } from "next";
import { GroupScreen } from "@/components/group/GroupScreen";
import { Spinner } from "@/components/ui/Spinner";

import { shareLinkText } from "@/components/group/group-url";

/** Prévia do link ao colar (WhatsApp etc.): título pela semana, sem ler o grupo (é privado). */
export async function generateMetadata({ searchParams }: PageProps<"/grupo/[slug]">): Promise<Metadata> {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : null);
  const { title, description } = shareLinkText(one(q.semana), one(q.especial));
  return { title, description, openGraph: { title, description, siteName: "UNIVER25", type: "website" } };
}

/** Tela de Grupo: /grupo/IDENTIFICADOR (?aba=, ?categoria=, ?semana=). */
export default function GroupPage({ params }: PageProps<"/grupo/[slug]">) {
  // O identificador e a query só existem em tempo de execução: ficam dentro do Suspense.
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">
          <Spinner label="Abrindo o grupo…" />
        </main>
      }
    >
      <GroupFromParams params={params} />
    </Suspense>
  );
}

async function GroupFromParams({ params }: { params: PageProps<"/grupo/[slug]">["params"] }) {
  const { slug } = await params;
  return <GroupScreen slug={decodeURIComponent(slug)} />;
}
