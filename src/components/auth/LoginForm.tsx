"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonClasses } from "@/components/ui/Button";
import { PasswordField, TextField } from "@/components/ui/TextField";
import { validateEmail } from "@/domain/auth-validation";
import { getUser } from "@/data/repository";
import { authService } from "@/services/auth";
import { profileService } from "@/services/profile";
import { AuthHeading, authLinkClass } from "./AuthShell";

type Errors = Partial<Record<"email" | "password", string>>;
type FormError = "wrong-password" | "not-found" | "email-not-confirmed" | "rate-limit" | "network" | null;

const formErrorText: Record<Exclude<FormError, null>, string> = {
  "wrong-password": "E-mail ou senha incorretos.",
  "not-found": "Não encontramos uma conta com este e-mail.",
  "email-not-confirmed": "Falta confirmar o e-mail. Abra o link que enviamos no cadastro e tente de novo.",
  "rate-limit": "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
  network: "Ops. Não conseguimos nos conectar. Verifique sua internet e tente novamente.",
};

/** Login (fluxo de autenticação 3.jpeg + mapa-de-telas › Login). */
export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<FormError>(null);
  const [loading, setLoading] = useState(false);
  const [resend, setResend] = useState<"idle" | "loading" | "sent" | "rate-limit" | "network">("idle");
  const [signedInUserId, setSignedInUserId] = useState<string | null>(null);
  // Saiu do cadastro antes de "Seu perfil": vai terminar o perfil (decidido em 27/11/2026).
  const [finishProfile, setFinishProfile] = useState(false);
  // Veio de uma tela que pedia login: volta para ela (só caminhos do próprio site).
  const voltar = useSearchParams().get("voltar");
  const back = voltar && voltar.startsWith("/") && !voltar.startsWith("//") ? voltar : "/dashboard";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {
      email: validateEmail(email) ?? undefined,
      password: password ? undefined : "Informe sua senha.",
    };
    setErrors(next);
    setFormError(null);
    setResend("idle");
    if (next.email || next.password) return;

    setLoading(true);
    const result = await authService.signIn({ email, password });
    if (result.ok) setFinishProfile(!(await profileService.profileConfirmed()));
    setLoading(false);
    if (result.ok) setSignedInUserId(result.userId);
    else setFormError(result.error);
  }

  if (signedInUserId) {
    const user = getUser(signedInUserId);
    if (finishProfile) {
      return (
        <div className="animate-enter">
          <CheckCircle2 aria-hidden size={36} className="mb-4 text-secondary-500" />
          <AuthHeading title={`Oi, ${user?.displayName ?? "de volta"}!`}>
            Falta pouco: confira seu nome e seu @ para terminar o cadastro.
          </AuthHeading>
          <Link href="/perfil?aba=configuracao&editar=1" className={`${buttonClasses("primary", "lg")} mt-6 w-full`}>
            Terminar meu perfil
          </Link>
        </div>
      );
    }
    return (
      <div>
        <CheckCircle2 aria-hidden size={36} className="mb-4 text-secondary-500" />
        <AuthHeading title={`Oi, ${user?.displayName ?? "de volta"}!`}>Login feito com sucesso.</AuthHeading>
        <Link href={back} className={`${buttonClasses("primary", "lg")} mt-6 w-full`}>
          {back === "/dashboard" ? "Ir para o Dashboard" : "Continuar"}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <AuthHeading title="Entrar" />
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-busy={loading}>
        {formError ? (
          <Alert tone={formError === "network" ? "error" : "warning"}>
            {formErrorText[formError]}
            {formError === "email-not-confirmed" ? (
              <>
                {" "}
                {resend === "sent" ? (
                  "Enviamos o link de novo."
                ) : (
                  <button
                    type="button"
                    className="underline disabled:opacity-60"
                    disabled={resend === "loading"}
                    onClick={async () => {
                      setResend("loading");
                      const r = await authService.resendConfirmation(email);
                      setResend(r.ok ? "sent" : r.error);
                    }}
                  >
                    {resend === "loading" ? "Reenviando…" : "Reenviar o e-mail"}
                  </button>
                )}
                {resend === "rate-limit" ? " Espere alguns minutos para pedir de novo." : resend === "network" ? " Não deu para reenviar agora." : null}
              </>
            ) : null}
            {formError === "not-found" ? (
              <>
                {" "}
                <Link href="/cadastro" className="underline">
                  Criar conta
                </Link>
              </>
            ) : null}
          </Alert>
        ) : null}
        <TextField
          label="Entrar com e-mail"
          type="email"
          autoComplete="email"
          placeholder="seuemail@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <PasswordField
          label="Senha"
          autoComplete="current-password"
          placeholder="Digite sua senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          hint={
            <span className="text-fg">
              Esqueceu a senha?{" "}
              <Link href="/recuperar-senha" className={authLinkClass}>
                Recuperar senha
              </Link>
            </span>
          }
        />
        <Button type="submit" size="lg" loading={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </Button>
        <p className="text-body3 text-fg-muted">
          Não tem uma conta?{" "}
          <Link href="/cadastro" className={`${authLinkClass} underline`}>
            Cadastrar
          </Link>
        </p>
      </form>
    </div>
  );
}
