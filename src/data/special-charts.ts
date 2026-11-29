/**
 * Charts especiais (teste do redesign, 29/11/2026): SÓ O VISUAL. As edições e as
 * datas são exemplos; [DECIDIR] o cálculo (soma de plays e pontos das semanas do
 * período), o critério de ordem e quais tipos entram. Meio e fim de ano já estão
 * nas regras (regras › Charts especiais); Mensal e Desde sempre são sugestões.
 */
export type SpecialKind = "fim-de-ano" | "meio-do-ano" | "mensal" | "desde-sempre";

export interface SpecialEdition {
  id: string;
  kind: SpecialKind;
  /** Título grande ("Fim de ano") e o destaque ao lado ("2026"). */
  title: string;
  highlight: string;
  /** Período em dd/mm/aaaa. */
  from: string;
  to: string;
}

/** As 4 edições de exemplo de um grupo (a última semana de cada período é a quinta-feira de fechamento). */
export function specialEditionsPreview(groupStartDay: string): SpecialEdition[] {
  const [y, m, d] = groupStartDay.split("-");
  const groupStart = `${d}/${m}/${y}`;
  return [
    { id: "fim-de-ano-2026", kind: "fim-de-ano", title: "Fim de ano", highlight: "2026", from: "02/01/2026", to: "31/12/2026" },
    { id: "meio-do-ano-2026", kind: "meio-do-ano", title: "Meio do ano", highlight: "2026", from: "02/01/2026", to: "25/06/2026" },
    { id: "mensal-2026-11", kind: "mensal", title: "Novembro", highlight: "2026", from: "06/11/2026", to: "26/11/2026" },
    { id: "desde-sempre", kind: "desde-sempre", title: "Desde", highlight: "sempre", from: groupStart, to: "hoje" },
  ];
}

export const SPECIAL_KIND_LABEL: Record<SpecialKind, string> = {
  "fim-de-ano": "Fim de ano",
  "meio-do-ano": "Meio do ano",
  mensal: "Mensal",
  "desde-sempre": "Desde sempre",
};
