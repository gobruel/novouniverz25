import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { NewPasswordForm } from "@/components/auth/NewPasswordForm";

export const metadata: Metadata = { title: "Nova senha · UNIVER25" };

/** Nova senha, depois do link de recuperação. */
export default function Page() {
  return (
    <AuthShell>
      <NewPasswordForm />
    </AuthShell>
  );
}
