/**
 * Motivos de denúncia (regras › Social da Fase 3 › Bloquear e denunciar).
 * Os códigos são os mesmos da tabela public.reports; um teste confere.
 */
export const REPORT_REASONS = [
  { code: "spam", label: "Spam ou golpe" },
  { code: "offensive", label: "Ofensa ou assédio" },
  { code: "impersonation", label: "Finge ser outra pessoa" },
  { code: "inappropriate", label: "Conteúdo impróprio" },
  { code: "other", label: "Outro motivo" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["code"];
