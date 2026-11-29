/**
 * Personalização do perfil (teste do redesign, 29/11/2026): as listas fechadas
 * que o banco aceita (migração 20261129120000_personalizacao_perfil.sql).
 * Capa = degradê nas cores do app; cor de destaque = anel da foto, etiquetas e música do perfil.
 */
import type { ProfileLook } from "@/domain/types";

export interface CoverOption {
  id: string;
  label: string;
  /** Valor de background (CSS). */
  css: string;
}

export const PROFILE_COVERS: CoverOption[] = [
  { id: "por-do-sol", label: "Pôr do sol", css: "linear-gradient(120deg,#7901c5,#ff5fa2 60%,#fab205)" },
  { id: "univer", label: "Univer", css: "linear-gradient(120deg,#250141,#7901c5)" },
  { id: "neon", label: "Neon", css: "linear-gradient(120deg,#4c007e,#a0ff3f)" },
  { id: "oceano", label: "Oceano", css: "linear-gradient(120deg,#0c8599,#7048e8)" },
  { id: "acido", label: "Ácido", css: "linear-gradient(120deg,#1b3301,#a0ff3f)" },
  { id: "brasa", label: "Brasa", css: "linear-gradient(120deg,#e35100,#fab205)" },
  { id: "palco", label: "Palco", css: "linear-gradient(120deg,#f82947,#7901c5)" },
  { id: "ceu", label: "Céu", css: "linear-gradient(120deg,#008dff,#d3b8ff)" },
  { id: "noite", label: "Noite", css: "linear-gradient(120deg,#250141,#f82947)" },
  { id: "verao", label: "Verão", css: "linear-gradient(120deg,#fab205,#a0ff3f)" },
  { id: "grafite", label: "Grafite", css: "linear-gradient(120deg,#0d0d0d,#4d4d4d)" },
];

export interface AccentOption {
  id: string;
  label: string;
  hex: string;
  /** Texto escuro ou claro sobre a cor (etiquetas). */
  onAccent: string;
}

export const PROFILE_ACCENTS: AccentOption[] = [
  { id: "roxo", label: "Roxo", hex: "#7901c5", onAccent: "#ffffff" },
  { id: "rosa", label: "Rosa", hex: "#ff5fa2", onAccent: "#1a0010" },
  { id: "verde", label: "Verde", hex: "#a0ff3f", onAccent: "#0d0d0d" },
  { id: "ouro", label: "Ouro", hex: "#fab205", onAccent: "#0d0d0d" },
  { id: "azul", label: "Azul", hex: "#008dff", onAccent: "#ffffff" },
  { id: "laranja", label: "Laranja", hex: "#e35100", onAccent: "#ffffff" },
];

/** Cor padrão (sem escolha): o roxo da marca. */
export const DEFAULT_ACCENT = PROFILE_ACCENTS[0];

export const EMPTY_LOOK: ProfileLook = { cover: null, accent: null, track: null };

export function coverOf(id: string | null | undefined): CoverOption | null {
  return PROFILE_COVERS.find((c) => c.id === id) ?? null;
}

export function accentOf(id: string | null | undefined): AccentOption {
  return PROFILE_ACCENTS.find((a) => a.id === id) ?? DEFAULT_ACCENT;
}
