import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Entrar · UNIVER25" };

export default function Page() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}