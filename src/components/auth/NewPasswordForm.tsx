"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonClasses } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/TextField";
import { validateNewPassword } from "@/domain/auth-validation";
import { PASSWORD_MIN_LENGTH } from "@/domain/constants";
import { authService, type NewPasswordResult } from "@/services/auth";
import { AuthHeading, authLinkClass } from "./AuthShell";

const errorText: Record<Exclude<NewPasswordResult, { ok: true }>["error"], string> = {
  expired: "O link de recuperação expirou. Peça um novo.",
  "same-password": "A nova senha precisa ser diferente da anterior.",
  weak: `Escolha uma senha mais forte, com ${PASSWORD_MIN_LENGTH} ou mais caracteres.`,
  network: "Ops. Não conseguimos nos conectar. Verifique sua internet e tente novamente.",
};

/** Nova senha, aberta pelo link do e-mail de recuperação (via /auth/retorno). */
export function NewPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<keyof typeof errorText | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = {
      password: validateNewPassword(password) ?? undefined,
      confirm: confirm === password ? undefined : "As senhas não são iguais.",
    };
    setErrors(next);
    setFormError(null);
    if (next.password || next.confirm) return;
    setLoading(true);
    const result = await authService.setNewPassword(password);
    setLoading(false);
    if (result.ok) setDone(true);
    else setFormError(result.error);
  }

  if (done) {
    return (
      <div>
        <CheckCircle2 aria-hidden size={36} className="mb-4 text-secondary-500" />
        <AuthHeading title="Senha alterada">Pronto. Use a nova senha no próximo login.</AuthHeading>
        <Link href="/dashboard" className={`${buttonClasses("primary", "lg")} mt-6 w-full`}>
          Ir para o Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div>
      <AuthHeading title="Nova senha" />
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-busy={loading}>
        {formError ? (
          <Alert tone={formError === "network" ? "error" : "warning"}>
            {errorText[formError]}
            {formError === "expired" ? (
              <>
                {" "}
                <Link href="/recuperar-senha" className="underline">
                  Pedir novo link
                </Link>
              </>
            ) : null}
          </Alert>
        ) : null}
        <PasswordField
          label="Nova senha"
          autoComplete="new-password"
          placeholder="Digite a nova senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          hint={`Use ${PASSWORD_MIN_LENGTH} ou mais caracteres.`}
        />
        <PasswordField
          label="Repita a nova senha"
          autoComplete="new-password"
          placeholder="Digite de novo"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <Button type="submit" size="lg" loading={loading}>
          {loading ? "Salvando…" : "Salvar nova senha"}
        </Button>
        <Link href="/entrar" className={`${authLinkClass} self-center underline`}>
          Voltar para o login
        </Link>
      </form>
    </div>
  );
}
