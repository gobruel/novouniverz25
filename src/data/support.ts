/**
 * Perguntas frequentes do Suporte (suporte.jpeg). As respostas resumem
 * regras-do-univer25.md e prioridades.md; o Figma citava Spotify e "squad",
 * que não existem no produto. Tutoriais e ticket ficam para a Fase 3.
 */
export interface FaqItem {
  id: string;
  question: string;
  answer: string[];
}

export const faq: FaqItem[] = [
  {
    id: "criar-grupo",
    question: "Como criar um grupo?",
    answer: [
      "No Dashboard, em “Seus grupos”, escolha Criar. Dê um nome, escolha a data inicial (ela vai para a sexta-feira mais próxima) e o tamanho do chart: Top 10, 15 ou 25.",
      "O grupo nasce em rascunho. Copie o convite, chame as pessoas e, quando todo mundo tiver entrado, use “Iniciar grupo”. A partir daí as semanas fechadas não mudam mais.",
    ],
  },
  {
    id: "lastfm",
    question: "Como meus plays entram no chart?",
    answer: [
      "O UNIVER25 lê o que o Last.fm registrou. Conecte sua conta na Configuração do perfil: a autorização é feita no próprio Last.fm.",
      "Toda semana (sexta 00h a quinta 23h59, horário de Brasília) o seu top 25 de artistas, músicas e álbuns entra nos charts dos seus grupos. Se a sincronização falhar, aparece um aviso para ressincronizar.",
    ],
  },
  {
    id: "pontuacao",
    question: "Como a pontuação funciona?",
    answer: [
      "No seu top 25, o 1º lugar vale 25 pontos, o 2º vale 24, e assim até o 25º, que vale 1. O chart do grupo soma os pontos de todos os membros.",
      "Em caso de empate, ganha quem tem mais plays entre os membros; se ainda empatar, vale a ordem alfabética.",
    ],
  },
  {
    id: "sair",
    question: "Posso sair de um grupo?",
    answer: [
      "Pode, na Configuração do grupo. As semanas que já fecharam continuam como estão, e você deixa de aparecer nas próximas.",
      "Se você administra o grupo, passe a administração para outra pessoa antes de sair, ou apague o grupo.",
    ],
  },
  {
    id: "recalcular",
    question: "Dá para recalcular uma semana que já fechou?",
    answer: [
      "Não nesta versão. Depois que o grupo é iniciado, cada semana fechada fica congelada, para o histórico ser o mesmo para todo mundo.",
      "Enquanto o grupo está em rascunho, cada nova entrada recalcula o chart.",
    ],
  },
  {
    id: "amigos",
    question: "Como encontro meus amigos?",
    answer: [
      "Na aba Amigos do seu perfil: busque pelo @ completo da pessoa ou adicione alguém dos seus grupos. A amizade vale quando a outra pessoa aceita.",
      "O perfil completo (top 5, grupos em comum e Match) aparece para amigos e para quem divide um grupo com você.",
    ],
  },
];
