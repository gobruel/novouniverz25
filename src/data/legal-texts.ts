/**
 * Termos de Uso e Política de Privacidade da versão de teste (lote L2).
 * Rascunho para revisão do advogado. "[Logo logo]" marca o que ainda falta
 * completar. Os prazos vêm de domain/constants.ts para não divergirem do sistema.
 */
import {
  ACCOUNT_DELETION_DAYS,
  FEED_LIMITS,
  GROUP_INVITATIONS,
  LIMITS,
  MIN_AGE,
  NOTIFICATIONS,
} from "@/domain/constants";

export const PENDING = "[Logo logo]";

export type LegalSection = { heading: string; paragraphs: string[] };
export type LegalDoc = { title: string; metaTitle: string; updatedAt: string; sections: LegalSection[] };

export const LEGAL_NOTICE = {
  title: "Versão de teste.",
  body: "O UNIVER25 está em teste fechado, com poucos convidados. Este texto é um rascunho em revisão jurídica e pode mudar antes da abertura ao público.",
};

export const LEGAL_CONTACT = "Contato: em breve.";

/** Quem mais processa os dados (operadores e serviços de terceiros). */
export const PROCESSORS = [
  { name: "Supabase", role: "guarda o banco de dados e cuida do login." },
  { name: "Vercel", role: "hospeda o site e roda o servidor." },
  { name: "Last.fm", role: "fornece o seu histórico de músicas, com a sua autorização." },
  { name: "Deezer", role: "fornece as fotos dos artistas (o UNIVER25 guarda só o endereço da imagem, nada sobre você)." },
  {
    name: "Spotify",
    role: "fornece o título e a capa quando alguém posta um link do Spotify no Feed (o UNIVER25 não lê a sua conta do Spotify).",
  },
] as const;

const RESPONSIBLE = `O responsável pelo UNIVER25 e pelos seus dados é ${PENDING} (nome, documento e cidade).`;

export const TERMS: LegalDoc = {
  title: "Termos de Uso",
  metaTitle: "Termos de Uso · UNIVER25",
  updatedAt: "29/11/2026",
  sections: [
    {
      heading: "O que é o UNIVER25",
      paragraphs: [
        "O UNIVER25 monta charts musicais semanais de grupos de amigos a partir do que cada pessoa ouve no Last.fm.",
        "Esta é uma versão de teste, gratuita e sem planos pagos, aberta só a convidados. Pode ter erros, ficar fora do ar e mudar sem aviso. Os dados do teste podem ser levados para a versão final ou apagados; se forem apagados, avisamos antes.",
        RESPONSIBLE,
      ],
    },
    {
      heading: "Quem pode usar",
      paragraphs: [
        `É preciso ter ${MIN_AGE} anos ou mais. Você confirma isso ao criar a conta.`,
        "Cada pessoa cria uma conta só para si, com um e-mail que seja seu. Você cuida da sua senha.",
        `Nesta versão o site não manda e-mails. Se você esquecer a senha, peça ao responsável, que troca a senha e passa a nova para você. ${PENDING} (como pedir).`,
      ],
    },
    {
      heading: "Last.fm",
      paragraphs: [
        "Os charts vêm do Last.fm, que você conecta por autorização na sua própria conta de lá. O UNIVER25 não vê nem guarda a sua senha do Last.fm.",
        "Para o chart funcionar, o seu histórico no Last.fm precisa estar visível. Você pode desconectar quando quiser, e a sincronização para.",
        "O UNIVER25 não é do Last.fm, do Deezer nem do Spotify, e não tem apoio deles.",
      ],
    },
    {
      heading: "Grupos e charts",
      paragraphs: [
        `Os grupos são privados e só se entra por convite. Cada grupo tem até ${LIMITS.maxMembersPerGroup} membros, e cada pessoa participa de até ${LIMITS.maxGroupsPerUser} grupos. Um convite pela plataforma vale ${GROUP_INVITATIONS.validDays} dias.`,
        "O administrador abre e fecha as entradas, pode remover membros e passar a administração.",
        "A semana vai de sexta 00h a quinta 23h59 (horário de Brasília). O chart usa o top 25 semanal de cada membro. Plays registrados depois do fechamento não entram, e as semanas fechadas não são recalculadas.",
        "Quem entra num grupo vê todo o histórico dele. Quem sai continua aparecendo nas semanas antigas.",
      ],
    },
    {
      heading: "Conduta",
      paragraphs: [
        `Posts têm até ${FEED_LIMITS.postMax} caracteres e comentários até ${FEED_LIMITS.commentMax}. Você é responsável pelo que publica.`,
        "Não publique nada ilegal, ofensivo, discriminatório, assédio ou dados de outras pessoas. Você pode bloquear e denunciar pessoas, posts e comentários.",
        "O responsável pode apagar conteúdo e suspender ou encerrar contas que desrespeitem estes Termos.",
      ],
    },
    {
      heading: "Sua conta",
      paragraphs: [
        "Você pode baixar os seus dados e apagar a conta na Configuração do perfil. Os detalhes estão na Política de Privacidade.",
        "Se você administra um grupo com outros membros, passe a administração antes de apagar a conta.",
      ],
    },
    {
      heading: "Limites de responsabilidade",
      paragraphs: [
        "O serviço é oferecido como está, por ser um teste. O UNIVER25 depende do Last.fm e de outros serviços e não responde por falhas deles.",
        `${PENDING} (limites de responsabilidade, lei aplicável e foro, a definir com o advogado).`,
      ],
    },
    {
      heading: "Mudanças e contato",
      paragraphs: [
        "Se estes Termos mudarem, avisamos no site. Continuar usando depois do aviso vale como aceite.",
        LEGAL_CONTACT,
      ],
    },
  ],
};

export const PRIVACY: LegalDoc = {
  title: "Política de Privacidade",
  metaTitle: "Política de Privacidade · UNIVER25",
  updatedAt: "29/11/2026",
  sections: [
    {
      heading: "Quem cuida dos seus dados",
      paragraphs: [
        RESPONSIBLE,
        "Esta é uma versão de teste, só para convidados. A política segue a LGPD (Lei 13.709/2018).",
      ],
    },
    {
      heading: "O que guardamos e por quê",
      paragraphs: [
        "Conta: e-mail, senha (cifrada, ninguém vê), nome, @, foto e personalização do perfil, e a confirmação de idade. Servem para você entrar e ser reconhecido nos grupos.",
        "Last.fm: o seu usuário do Last.fm e a autorização de leitura. Servem para buscar o que você ouviu.",
        "Músicas: só o seu top 25 semanal de artistas, músicas e álbuns, com os plays e a posição. Não guardamos cada música ouvida. Servem para montar os charts.",
        "Uso social: grupos, amizades, posts, comentários, reações, convites, avisos, bloqueios, denúncias e as suas opções de privacidade. Servem para essas funções funcionarem.",
        "Técnico: registros de acesso e de erro dos serviços de hospedagem, para manter o site seguro e funcionando.",
        "A base legal é a execução do serviço que você pediu ao criar a conta e, para a conexão com o Last.fm, o seu consentimento, que você retira ao desconectar.",
        "Não vendemos dados, não mostramos anúncios e não usamos cookies de rastreamento. O login usa cookies e armazenamento do navegador só para manter você conectado.",
      ],
    },
    {
      heading: "Quem vê o quê",
      paragraphs: [
        "Os membros de um grupo veem o seu top semanal, os seus posts e comentários nesse grupo.",
        "O seu perfil completo aparece para amigos e para quem divide um grupo com você. Os outros, inclusive quem não tem conta, veem só nome, @ e foto.",
        "As denúncias são lidas só pelo responsável. A pessoa bloqueada não é avisada.",
      ],
    },
    {
      heading: "Quem mais processa os dados",
      paragraphs: [
        ...PROCESSORS.map((p) => `${p.name}: ${p.role}`),
        `Esses serviços ficam fora do Brasil (${PENDING}: países de cada um). A transferência é necessária para o serviço funcionar e segue as garantias contratuais de cada fornecedor.`,
      ],
    },
    {
      heading: "Por quanto tempo",
      paragraphs: [
        "Os dados ficam enquanto a sua conta existir, mesmo que você fique um tempo sem abrir o site: a sincronização com o Last.fm continua sozinha para o chart do grupo fechar com todos.",
        `Os avisos do sino somem depois de ${NOTIFICATIONS.retentionDays} dias.`,
        "Os charts fechados de um grupo ficam enquanto o grupo existir.",
      ],
    },
    {
      heading: "Seus direitos e controles",
      paragraphs: [
        "Baixar os seus dados: Configuração do perfil › Seus dados gera um arquivo com tudo o que é seu, na hora.",
        "Desconectar o Last.fm: a sincronização para.",
        `Apagar a conta: Configuração do perfil › Apagar perfil. Os seus dados pessoais são removidos em até ${ACCOUNT_DELETION_DAYS} dias. As semanas que já fecharam continuam nos charts dos grupos, com a sua participação como “Usuário removido”.`,
        `Para corrigir dados, use Editar perfil. Para outros pedidos da LGPD: ${PENDING}.`,
      ],
    },
    {
      heading: "Idade mínima",
      paragraphs: [`O UNIVER25 é para quem tem ${MIN_AGE} anos ou mais. Se soubermos de uma conta de alguém mais novo, ela será apagada.`],
    },
    {
      heading: "Segurança",
      paragraphs: [
        "O acesso ao banco é limitado por regras para cada pessoa ver só o que pode, e as conexões são cifradas. Nenhum sistema é infalível: se houver um incidente que afete você, avisamos.",
      ],
    },
    {
      heading: "Mudanças e contato",
      paragraphs: ["Se esta política mudar, avisamos no site.", LEGAL_CONTACT],
    },
  ],
};
