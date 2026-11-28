/**
 * Perguntas frequentes do Suporte (suporte.jpeg). As respostas resumem
 * regras-do-univer25.md e prioridades.md; o Figma citava Spotify e "squad",
 * que não existem no produto. O ticket fica para depois (Discord, no futuro).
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

/**
 * Tutoriais (regras › Social da Fase 3 › Suporte): guias curtos em texto, com
 * passos, sem vídeo. Escritos a partir das regras decididas; quando uma regra
 * mudar, atualizar aqui também.
 */
export interface Tutorial {
  id: string;
  title: string;
  intro: string;
  steps: string[];
}

export const tutorials: Tutorial[] = [
  {
    id: "lastfm",
    title: "Conectar o Last.fm",
    intro: "Seus plays chegam ao UNIVER25 pelo Last.fm. Sem ele, você aparece nos grupos, mas sem dados.",
    steps: [
      "Abra o seu Perfil e vá em Configuração.",
      "No bloco Last.fm, escolha Conectar Last.fm. Você vai para o site do Last.fm.",
      "Entre na sua conta do Last.fm e autorize o UNIVER25. Você volta sozinho para o perfil.",
      "Pronto: o histórico começa a sincronizar. Pode levar alguns minutos; o andamento aparece no perfil.",
    ],
  },
  {
    id: "criar-grupo",
    title: "Criar e iniciar um grupo",
    intro: "Todo grupo nasce em rascunho, para todo mundo entrar antes de as semanas ficarem definitivas.",
    steps: [
      "No Dashboard, em Seus grupos, escolha Criar.",
      "Dê um nome e uma frase, escolha a data inicial (vai para a sexta-feira mais próxima) e o tamanho do chart: Top 10, 15 ou 25.",
      "Convide as pessoas (veja o tutorial Convidar pessoas). Enquanto é rascunho, cada entrada recalcula o chart.",
      "Quando todo mundo tiver entrado, use Iniciar grupo no Dashboard. A partir daí as semanas fechadas não mudam mais.",
    ],
  },
  {
    id: "convidar",
    title: "Convidar pessoas",
    intro: "Dá para convidar pelo código, pelo link ou direto pelo @ da pessoa no UNIVER25.",
    steps: [
      "No grupo, abra a aba Membros. O bloco Convidar aparece enquanto as entradas estão abertas.",
      "Copie o link (ou o código) e mande para quem você quiser. Quem abrir vê a prévia do grupo e entra por lá.",
      "Ou use Convidar pelo @: a pessoa recebe o convite nas notificações e entra por lá. O convite vale 7 dias.",
      "Se o código vazou, o administrador pode gerar um novo: o antigo e o link param de funcionar na hora. Para não entrar mais ninguém, feche as entradas em Configuração.",
    ],
  },
  {
    id: "entender-chart",
    title: "Entender o chart",
    intro: "O chart do grupo soma o top 25 da semana de cada membro.",
    steps: [
      "A semana vai de sexta 00h a quinta 23h59 (horário de Brasília). O chart aparece depois que a semana fecha.",
      "No seu top 25, o 1º lugar vale 25 pontos e o 25º vale 1. O chart soma os pontos de todos; no empate, ganha quem tem mais plays.",
      "As etiquetas mostram o movimento: subiu, caiu, NEW (estreia), RE (voltou) ou manteve. PICO é a melhor posição e SEMANAS é quantas vezes esteve no chart.",
      "Troque entre Artista, Música e Álbum, volte semanas pelas setas ou pelo Histórico e abra um item para ver o Chart Run.",
    ],
  },
  {
    id: "feed",
    title: "Usar o Feed e comentar",
    intro: "O Feed é a conversa do grupo; só quem participa vê.",
    steps: [
      "Na aba Feed, escreva um post (até 500 caracteres) e, se quiser, anexe um item do chart ou um link do Spotify.",
      "Use @ e o usuário da pessoa para chamar alguém do grupo: ela recebe um aviso no sino.",
      "Reaja com os emojis do + nos posts e nos itens do chart. Clicar de novo tira a sua reação.",
      "Nos itens do chart, o balão abre os comentários daquela semana. Você edita e apaga os seus; o administrador apaga qualquer um.",
    ],
  },
  {
    id: "privacidade",
    title: "Privacidade, bloqueio e seus dados",
    intro: "Você escolhe o que os outros veem e pode levar seus dados quando quiser.",
    steps: [
      "Em Perfil › Configuração › Privacidade, escolha se o seu Top 1 aparece na prévia, quem pode pedir amizade, quem pode convidar para grupo e se você aparece nas sugestões.",
      "Para bloquear alguém, abra o perfil da pessoa e use Mais opções (ou o menu Amigos). Ela não é avisada. Desbloqueie em Configuração › Bloqueados.",
      "Em Configuração › Seus dados, baixe tudo o que é seu em um arquivo (JSON).",
      "Para apagar a conta, use Excluir conta, na Zona de perigo. Quem administra um grupo com outros membros precisa passar a administração antes.",
    ],
  },
];
