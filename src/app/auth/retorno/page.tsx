import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthReturn } from "@/components/auth/AuthReturn";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = { title: "Conferindo o link · UNIVER25" };

/** Volta dos links do e-mail (confirmação, recuperação de senha, troca de e-mail). */
export default function Page() {
  return (
    <AuthShell>
      {/* Lê a URL (useSearchParams): precisa de Suspense. */}
      <Suspense fallback={null}>
        <AuthReturn />
      </Suspense>
    </AuthShell>
  );
}
