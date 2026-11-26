import { MIN_AGE, PASSWORD_MIN_LENGTH } from "./constants";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  if (!email.trim()) return "Informe seu e-mail.";
  if (!EMAIL_RE.test(email.trim())) return "Digite um e-mail válido.";
  return null;
}

export function validateNewPassword(password: string): string | null {
  if (!password) return "Crie uma senha.";
  if (password.length < PASSWORD_MIN_LENGTH) return `Senha fraca: use ${PASSWORD_MIN_LENGTH} ou mais caracteres.`;
  return null;
}

export function validateAge(confirmed: boolean): string | null {
  return confirmed ? null : `Idade mínima não atingida: é preciso ter ${MIN_AGE} anos ou mais para usar o UNIVER25.`;
}
