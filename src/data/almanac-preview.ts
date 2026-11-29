/**
 * Almanaque (teste do redesign, 29/11/2026): PRÉVIA com dados de exemplo.
 * [DECIDIR] quais recordes entram, como cada um é calculado e o que o ranking mostra.
 * Ideias de recorde adaptadas (com nomes nossos) de plataformas de charts.
 */
export interface AlmanacRecord {
  id: string;
  title: string;
  /** O que o número mede. */
  measures: string;
  /** Rótulo curto embaixo do número ("no #1", "semanas"…). */
  unit: string;
}

export const ALMANAC_RECORDS: AlmanacRecord[] = [
  { id: "reinou-mais", title: "Quem reinou mais", measures: "semanas no #1", unit: "no #1" },
  { id: "reinado-seguido", title: "Reinado seguido", measures: "maior sequência no #1", unit: "seguidas" },
  { id: "subida", title: "Subida até o topo", measures: "semanas da estreia até o #1", unit: "semanas" },
  { id: "estreias", title: "Estreias mais fortes", measures: "posição de estreia", unit: "estreia" },
  { id: "longevidade", title: "Quem não sai do chart", measures: "semanas no chart", unit: "semanas" },
  { id: "pontos", title: "Maiores pontuações", measures: "pontos somados", unit: "pontos" },
];

export interface AlmanacRow {
  name: string;
  detail: string;
  value: string;
}

/** Ranking de exemplo (o mesmo para todos os recordes, só para mostrar o visual). */
export const ALMANAC_ROWS_PREVIEW: AlmanacRow[] = [
  { name: "Charli xcx", detail: "semanas #2 a #5", value: "4" },
  { name: "Slayyyter", detail: "semana #1", value: "1" },
  { name: "ADÉLA", detail: "chegou a #2", value: "0" },
  { name: "Britney Spears", detail: "chegou a #3", value: "0" },
  { name: "Gwen Stefani", detail: "estreou em #4", value: "0" },
];

/** Perguntas sobre as pessoas do grupo (a lista é curta: os membros). */
export const ALMANAC_PEOPLE_QUESTIONS = [
  "Maior ouvinte da semana",
  "Artistas que levou ao chart",
  "Semana com mais plays",
  "#1 pessoal no #1 do grupo",
];
