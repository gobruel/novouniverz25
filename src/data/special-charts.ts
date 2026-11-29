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
    // Mensal: o mês é escolhido no seletor de mês (specialMonthsPreview); estes valores são só o rótulo da lista.
    { id: "mensal", kind: "mensal", title: "Mensal", highlight: "", from: "mês a mês", to: "escolha o mês" },
    { id: "desde-sempre", kind: "desde-sempre", title: "Desde", highlight: "sempre", from: groupStart, to: "hoje" },
  ];
}

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const pad = (n: number) => String(n).padStart(2, "0");
const br = (d: Date) => `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;

export interface SpecialMonth {
  id: string;
  label: string;
  year: string;
  from: string;
  to: string;
}

/**
 * Meses do chart Mensal (só o visual): do mês em que o grupo começou até o mês de `today`.
 * Cada mês junta as semanas que começam (sexta) dentro dele; termina na quinta seguinte à última sexta.
 */
export function specialMonthsPreview(groupStartDay: string, today: Date): SpecialMonth[] {
  const [sy, sm] = groupStartDay.split("-").map(Number);
  const months: SpecialMonth[] = [];
  for (let y = sy, m = sm - 1; y < today.getUTCFullYear() || (y === today.getUTCFullYear() && m <= today.getUTCMonth()); m === 11 ? (y++, (m = 0)) : m++) {
    const first = new Date(Date.UTC(y, m, 1));
    first.setUTCDate(1 + ((5 - first.getUTCDay() + 7) % 7));
    const last = new Date(Date.UTC(y, m + 1, 0));
    last.setUTCDate(last.getUTCDate() - ((last.getUTCDay() - 5 + 7) % 7));
    const end = new Date(last);
    end.setUTCDate(end.getUTCDate() + 6);
    months.push({ id: `${y}-${pad(m + 1)}`, label: MONTHS[m], year: String(y), from: br(first), to: br(end) });
  }
  return months;
}

export const SPECIAL_KIND_LABEL: Record<SpecialKind, string> = {
  "fim-de-ano": "Fim de ano",
  "meio-do-ano": "Meio do ano",
  mensal: "Mensal",
  "desde-sempre": "Desde sempre",
};
