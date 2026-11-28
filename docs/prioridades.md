| 10 ✅ 28/11 || 9 ✅ 28/11 || 8 ✅ 28/11 || 7 ✅ 28/11 || 6 ✅ 28/11 || 5 ✅ 28/11 |# Prioridades de implementação — versão revisada

## Princípio geral

O produto deve ser desenvolvido em camadas. A interface pode começar com dados fictícios, mas os dados fictícios precisam usar o mesmo formato que será usado pelo Last.fm. O motor de cálculo deve ser independente da interface, do Supabase e da fonte dos dados.

A primeira entrega não precisa conter todas as funções sociais do protótipo. Ela precisa provar que o fluxo principal funciona: um grupo recebe dados musicais, o sistema fecha uma semana, calcula um chart e permite consultar o resultado com clareza.

As regras decididas estão em `regras-do-univer25.md`. Este arquivo trata de ordem e escopo.

## Fase 0 — Decisões, modelo e base visual

### Já decidido (ver `regras-do-univer25.md`)

- período semanal e fuso horário;
- pontuação, desempate e quem não ouviu o item (0 pontos);
- só conta o top 25 individual;
- regras de NEW, RE, subida, queda e estabilidade;
- limites iniciais de membros e grupos, e fechamento de entradas;
- ciclo de vida do grupo (rascunho e iniciado), sem recálculo de semanas fechadas;
- data inicial ajustada para a sexta-feira mais próxima;
- plays atrasados (não aceitos);
- grupos privados, só por convite;
- o que o filtro filtra;
- armazenamento (sem scrobbles brutos, só rankings semanais de até 25 posições);
- sincronização semanal automática em fila, sem atualização manual do grupo;
- conexão com o Last.fm por autorização;
- normalização de nomes com ID interno, MBID e aliases;
- Match do grupo e Match entre amigos como recursos separados;
- idade mínima de 13 anos e prazo de 30 dias para remover dados de contas apagadas;
- profundidade do histórico: a partir de 03/01/2025;
- retenção de contas inativas;

### Também nesta fase

- desenhar o modelo de dados (com rankings semanais pertencentes ao usuário, e grupos que apenas os consultam);
- definir migrações versionadas;
- separar ambiente de teste e produção;
- registrar as decisões nos próprios documentos;
- criar tokens visuais para tema escuro e possível tema claro;
- definir o comportamento mobile, seja por layout responsivo ou por telas específicas;
- criar uma página interna de componentes do design system;
- registrar critérios de acessibilidade: contraste, teclado, foco e mensagens.

## Fixture inicial recomendada

Criar dados fictícios tipados com:

- 4 membros;
- 2 grupos;
- 3 a 5 semanas disponíveis;
- um membro com menos histórico que os demais;
- um grupo com menos semanas que o outro;
- pelo menos uma semana vazia;
- pelo menos um empate;
- pelo menos um item que retorna após desaparecer;
- nomes com acentos e alfabetos diferentes;
- título ou nome muito longo;
- membro sem Last.fm conectado;
- membro que entra depois do início do grupo e só conta a partir da semana seguinte;
- um grupo em rascunho e um grupo iniciado;
- grupos com tamanhos de chart diferentes (10, 15 ou 25);
- um item que está fora do top 25 de um membro e, por isso, não conta;
- um membro que saiu do grupo;
- mesmo item com grafia diferente, unido pela normalização;
- membro com dados indisponíveis no fechamento;
- empate resolvido por ordem alfabética.

Essa fixture deve alimentar tanto as telas quanto os testes do motor de chart. Os grupos devem ter permissões diferentes para validar membro comum, administrador e usuário que não pertence ao grupo.

## Fase 1 — Primeira fatia funcional

A primeira fatia é feita em três partes, nesta ordem: **(A)** layout completo com dados fictícios tipados; **(B)** motor do chart com testes, que substitui o resultado provisório da fixture; **(C)** teste pequeno com o Last.fm. Assim a interface pode ser vista e validada cedo, sem repetir a lógica de cálculo nos componentes.

### Parte A — Interface inicial (dados fictícios)

Com dados fictícios tipados (o resultado do chart do grupo pode vir pronto na fixture, marcado como provisório até a Parte B), implementar:

- design system básico;
- Landing page;
- cadastro e login;
- Dashboard;
- criação e entrada em grupo;
- troca de grupo principal;
- configuração inicial do grupo (data inicial, tamanho do chart, política);
- estado de rascunho e ação "Iniciar grupo";
- tela de Grupo com Chart;
- categorias de artistas, músicas e álbuns;
- seletor de semanas;
- busca, filtros de movimento e filtro de informações, com etiquetas removíveis;
- indicadores de carregamento, vazio e erro;
- versão responsiva para celular;
- perfil pessoal (incluído em 26/11/2026): cabeçalho, resumo semanal, chart pessoal e Configuração (Last.fm, editar perfil, excluir conta). Conquistas e Amigos ficam "em breve".

### Decisões da Parte A (aprovadas em 26/11/2026)

- **Stack:** Next.js (App Router) + TypeScript + Tailwind CSS.
- **Blocos do Figma fora da Fase 1** (Mix de gêneros, Match do grupo, Maiores ouvintes, playlist, exportação, contador "Próxima Atualização"): não aparecem na Fase 1 ou aparecem só como espaço reservado, sem dados.
- **Abas Feed, Conquistas e Membros:** visíveis, mas desabilitadas ou com estado "em breve".
- **Estatísticas da semana e do Dashboard:** só as que aparecem no Figma e já têm regra (estreias, subidas, saídas, semanas, plays).
- **Autenticação:** simulada na Parte A, com usuário fictício trocável entre administrador, membro comum e não membro.
- **Login social:** os botões Google, Spotify e Apple do Figma não aparecem. Google está adiado e Spotify/Apple não constam nas regras (só Last.fm).
- **Recuperação de senha:** sempre mostra "E-mail enviado", mesmo se o e-mail não existir, para não revelar quem tem conta.
- **Textos da Landing** (26/11/2026): ficam como estão, incluindo os tópicos "Dá pra voltar e ver" e "Quem dominou essa semana?".
- **Gratuidade** (26/11/2026): o "Começar agora – é grátis" continua.
- **Amigos, perfil visitado e balão de interação na Parte A** (26/11/2026, antecipados da Fase 3 a pedido):
  - **Amizade por pedido + aceite.** "Adicionar amigo" envia um pedido; vira amizade quando a outra pessoa aceita. A aba Amigos do perfil mostra os pedidos recebidos (Aceitar/Recusar), os enviados (Cancelar) e os amigos ("Amigo desde", "Visitar").
  - **Perfil visitado só para quem divide um grupo ativo ou é amigo.** Os demais veem nome, @ e "Adicionar amigo". As opções de privacidade continuam na Fase 3.
  - **Balão de interação do item: só o visual.** Botão redondo ao lado dos números e painel "Interação" com reações e comentários da fixture; reagir e enviar ficam desabilitados.
  - **Trocar e-mail: simulado.** Troca na hora e avisa que um link de confirmação foi enviado.
- **Perfil pessoal na Parte A** (26/11/2026): entra agora, com dados fictícios. O chart pessoal é o ranking semanal da própria pessoa (top 25) e **não mostra Pontos**, porque pontuação só existe no chart do grupo. Acesso pelo **menu do avatar** (Perfil e Sair). A Configuração tem Last.fm, Editar perfil e Excluir conta; as opções de privacidade continuam na Fase 3.

### Parte B — Motor de domínio

Implementar primeiro funções isoladas e testadas para:

- agrupar dados por semana;
- ajustar a data inicial para a sexta-feira mais próxima;
- calcular posições individuais;
- calcular a posição geral;
- aplicar o desempate;
- calcular pontos;
- identificar NEW, RE, subida, queda e estabilidade;
- calcular pico;
- calcular semanas no chart;
- montar Chart Run;
- calcular estatísticas da semana;
- recalcular o chart de um grupo em rascunho a cada entrada de membro;
- decidir a partir de qual semana um novo membro passa a contar;
- resolver a identidade dos itens (ID interno, MBID, nome normalizado e aliases).

As telas devem consumir o resultado dessas funções, sem repetir a lógica nos componentes.

Ao final da Parte B, as telas passam a consumir o motor no lugar do resultado provisório da fixture.

### Parte B — Fonte de dados

Definir uma interface comum, como `ScrobbleSource`, com pelo menos:

- fonte fictícia para desenvolvimento e testes;
- fonte Last.fm para integração real.

A troca entre as fontes não deve exigir alterações nas telas.

### Parte C — Primeiro teste real do Last.fm

Antes de construir toda a sincronização, fazer um teste pequeno com cerca de três perfis públicos e um período curto. Verificar:

- disponibilidade do histórico;
- perfis privados;
- limite real de requisições;
- diferenças de nomes de artistas;
- frequência com que o MBID é fornecido;
- imagens ausentes;
- semanas antigas;
- se o ranking da janela exata de sexta 00h a quinta 23h59 (Brasília) pode ser obtido (checagem rápida, mas o custo de errar é alto);
- virada de sexta-feira à meia-noite no horário definido;
- fluxo de autorização do Last.fm.

Esse teste deve confirmar se a estratégia de coleta é viável. Ele não precisa ainda ser a sincronização definitiva.

## Fase 2 — Dados reais, histórico e proteção

- Supabase com autenticação;
- recuperação de senha e confirmação de e-mail;
- conexão com Last.fm por autorização;
- fila de sincronização: busca do histórico na primeira conexão e rotina semanal escalonada;
- nova tentativa automática e botão "Tentar novamente" em caso de falha;
- última sincronização visível;
- fechamento semanal e processamento inicial do histórico;
- histórico consultável;
- política de privacidade e termos reais;
- regras de acesso no banco;
- testes automáticos de permissões;
- identidade normalizada de artistas, músicas e álbuns;
- cache de dados e imagens;
- fallback de imagem sem quebrar a interface.

### Decisões da Fase 2 (27/11/2026)

- **Ordem:** primeiro contas, perfis, grupos, membros, ciclo de vida, regras de acesso e testes de permissão; o Last.fm entra depois.
- **Ambientes:** dois projetos no Supabase, um de teste e um de produção. O `.env` desta máquina aponta só para o de **teste**; as chaves de produção ficam só na hospedagem.
- **Migrações versionadas** em `supabase/migrations/`. Os testes de permissão rodam com o PGlite (um Postgres dentro do Node), aplicando as mesmas migrações, sem Docker e sem internet.
- **Alterações pelo banco:** o navegador só lê (com as regras de acesso); toda alteração passa por funções do banco que conferem permissão e limites de uma vez (evita, por exemplo, duas entradas ao mesmo tempo na 20ª vaga).
- **Limites:** `src/domain/constants.ts` é a fonte; o banco tem `app_limits()` com os mesmos valores e um teste falha se os dois divergirem.
- **Modo simulado continua:** sem as chaves do Supabase no `.env`, o app roda com o banco simulado da Parte A.
- **Hospedagem (decidido em 27/11/2026):** Vercel, plano gratuito (Hobby, sem fins comerciais, como o UNIVER25). O ambiente de teste usa o projeto `univer25-test` do Supabase. Cada envio para a branch `main` publica.
- **Rotina do Last.fm sem agendador frequente (decidido em 27/11/2026):** o agendador gratuito da Vercel chama `/api/sync/rotina` **uma vez por dia** (~00h05 de Brasília; na sexta, abre a semana). Fora isso, sob demanda: conectar o Last.fm e "Tentar novamente" acordam a fila na hora, e a rotina chama a si mesma até a fila esvaziar. Efeito: nova tentativa de falha temporária acontece no próximo gatilho (no máximo um dia depois, ou pelo "Tentar novamente").
- **Confirmação de e-mail:** o fluxo existe no app, mas está **desligada no projeto de teste** (o envio gratuito do Supabase só manda para a equipe do projeto e no máximo **2 e-mails por hora no projeto inteiro**, somando confirmação e recuperação; erro 429 `over_email_send_rate_limit`; conferido na documentação do Supabase em 27/11/2026). **Fica desligada por enquanto (27/11/2026)**; só liga com SMTP próprio. Por isso o "Reenviar confirmação" também fica para depois. Antes do lançamento: serviço de envio (ex.: Resend), domínio próprio e confirmação ligada em produção. Sem ela, alguém pode criar conta com o e-mail de outra pessoa.

## Fechamento semanal, histórico e configuração do grupo

O grupo nasce em **rascunho**, com zero membros. O administrador define a data inicial (ajustada para a sexta-feira mais próxima), o tamanho do chart e a política. À medida que os membros entram, o histórico deles é buscado e o chart de rascunho é recalculado. Quando o administrador clica em "Iniciar grupo", as semanas ficam congeladas.

Depois do início, quem entra fica de fora do passado e conta a partir da próxima semana inteira. Não há recálculo de semanas fechadas na v1. Se for necessário no futuro, deve criar uma nova versão auditável, sem sobrescrever a anterior.

Não há plays atrasados: o fechamento acontece depois da quinta 23h59, após a sincronização, e então congela.

## Armazenamento dos dados musicais

Não guardar scrobbles brutos. Guardar o ranking semanal de cada usuário, com item, categoria, plays e posição, em até 25 posições por categoria. O que está fora do top 25 não existe para o sistema.

Isso mantém o armazenamento pequeno. Os limites devem ficar registrados: não é possível recuperar a posição 26 ou além, nem mudar livremente a janela de tempo no futuro.

## Segurança e privacidade

A matriz "quem pode ver o quê" deve existir antes das telas sociais. Ela deve distinguir, no mínimo:

- visitante;
- membro do grupo;
- administrador;
- amigo ou usuário de fora;
- usuário dono do próprio perfil.

As regras devem ser aplicadas no banco e verificadas por testes. Não considerar os testes mencionados pelo Claude como confirmados sem encontrar os arquivos ou resultados no projeto.

## Fase 3 — Social e produto completo

- Feed;
- comentários e reações;
- Chart Run detalhado;
- notificações (incluindo "chart fechado" e o convite para grupo pela plataforma, aceito pela própria notificação);
- perfil visitado básico, com opções de privacidade;
- Match do grupo e Match entre amigos (Match Mode);
- compartilhamento e exportação;
- janela de exportação vertical e horizontal;
- suporte com FAQ, tutoriais e ticket;
- convidar, remover, bloquear e denunciar;
- transferência de administração;
- renovação ou cancelamento de convite;
- exportação dos dados do usuário;
- exclusão de conta e dados.

### Plano da Fase 3 (28/11/2026)

Decidido: terminar a Fase 3 no ambiente de teste (https://univer25-teste.vercel.app) antes de migrar para produção. Nome novo e domínio ficam para depois. As regras estão em `regras-do-univer25.md` › Social da Fase 3 e Match.

**Fora da Fase 3** (decidido em 28/11/2026): Comparar com amigo (ver depois), compartilhar e exportar (imagem e playlist; visual não definido), Conquistas, tema claro (sem paleta no Figma), Editar chart e ticket do Suporte (Discord, no futuro). Já existem: transferir a administração, exclusão de conta e dados, Chart Run.

**Lotes (decidido em 28/11/2026, para agilizar; um plano, uma migração, uma rodada completa de testes, uma conferência no navegador e um commit por lote, cada um numa sessão nova):**

- **A — quem pode o quê:** fatias 3 (convite pela plataforma) e 4 (privacidade).
- **B — conversa no grupo:** fatias 5 (reações e comentários), 6 (posts do Feed) e 7 (atividade).
- **C — estatísticas do grupo:** fatias 8 (maiores ouvintes e ouvinte do momento), 9 (Match do grupo) e 10 (Mix de gêneros).
- **D — fechamento:** fatias 11 (tutoriais) e 13 (código de convite e exportação dos dados).

Durante o lote, rodar só os testes dele; a suíte completa uma vez no fim. No navegador, ler o texto da página (menos capturas), uma passada em 1440px e 375px. Medir carga pelo build de produção (`npm run build` + `prod-3000`), não pelo dev.

**Toda fatia:** plano curto antes (objetivo, arquivos, riscos, testes); dados fixos em `src/data`; estados de carregamento, vazio e erro; celular e teclado; alteração só por função do banco, com RLS e teste de acesso (`supabase/tests/`); regras puras em `src/domain` com testes; no fim, `tsc`, lint, `npm test`, build, conferência no navegador, `passagem.md`, commit e envio.

| # | Fatia | Objetivo | Arquivos principais | Riscos | Testes |
|---|---|---|---|---|---|
| 1 ✅ 28/11 | Desfazer amizade, bloquear e denunciar | menu no botão "Amigos"; bloqueio corta o contato social; denúncia gravada | migração (`blocks`, `reports`, funções; regras de leitura de perfil, pedidos e sugestões passam a olhar o bloqueio), `services/social.ts`, `domain/social-rules.ts`, `FriendButton`, aba Amigos, Configuração (desbloquear) | o bloqueio mexe nas regras de quem vê o perfil (matriz de acesso); não esconder o chart do grupo | bloqueado não vê perfil completo nem envia pedido; denúncia só grava; ninguém lê denúncias pelo navegador |
| 2 ✅ 28/11 | Notificações | painel do sino; pedido de amizade e chart fechado | migração (`notifications`, funções `mark_read`, criação só pelo banco/servidor; limpeza de 90 dias na rotina diária), `server/sync/routine.ts` (chart fechado), `layout/Header.tsx`, componente do painel, `data/notifications.ts` (textos) | volume (um aviso por membro por grupo a cada semana); leitura a cada 60 s no plano gratuito | só o dono lê as suas; tipos e textos; limpeza |
| 3 ✅ 28/11 | Convite para grupo pela plataforma | convidar pelo @ completo; aceitar pela notificação | migração (`group_invitations`, 7 dias), aba Membros/convite, painel de notificações | limites de 5 grupos e 20 membros na hora de aceitar; convite a quem bloqueou | convite expirado, entradas fechadas, lotado, bloqueado; só membro com entradas abertas convida |
| 4 ✅ 28/11 | Privacidade do perfil | os 4 interruptores | migração (colunas em `profile_details` + regras de leitura), Configuração › Privacidade, prévia do perfil (Top 1) | a prévia pública com Top 1 abre leitura de ranking a visitante: limitar ao Top 1 da última semana | cada interruptor nas regras de acesso, inclusive visitante sem login |
| 5 | Reações e comentários no item | o balão de interação passa a funcionar | migração (`item_reactions`, `item_comments`), `data/interactions.ts`, `data/reactions.ts` (8 emojis), painel do item, menção → notificação | menção a quem não é membro; bloqueio esconde comentários | só membros ativos leem e escrevem; autor edita e apaga; admin apaga; 280 caracteres |
| 6 | Feed: posts | aba Feed com posts, anexo (item da semana ou Spotify) e reações | migração (`group_posts`, `post_reactions`), rota de servidor do oEmbed do Spotify (aceita só `open.spotify.com`), `components/group/FeedTab.tsx` | oEmbed fora do ar; link malicioso (validar host no servidor) | acesso; 500 caracteres; um anexo só; validação do link |
| 7 | Feed: atividade | coluna lateral automática | migração (`group_events`, gravados pelas funções de entrar/sair e pela rotina), lateral do Feed | eventos de semanas antigas não existem (começa vazio) | só membros leem; ninguém grava pelo navegador |
| 8 | Maiores ouvintes e Ouvinte do momento | blocos da coluna do grupo e do Dashboard | `domain` (regra pura), `repository.ts`, `data/coming-soon.ts` | semanas antigas sem plays por membro carregados | top 3, empate alfabético, só top 25 |
| 9 | Match do grupo | bloco + "Ver comparação completa" | `domain/social-rules.ts` (média dos pares), tela/modal da comparação | grupo de 20 = 190 pares (rápido na memória) | média, membros sem dados, frases |
| 10 | Mix de gêneros | bloco do grupo e frase do Dashboard | `server/lastfm` (`artist.getTopTags`), fila e rotina (junto da foto), migração (`items.genre`), `data/genres.ts` | requisições a mais na fila; tags ruins ou vazias ("seen live") | escolha da tag pela lista; contagem por gênero |
| 11 ✅ 28/11 | Suporte: tutoriais | aba Tutoriais com guias em texto | `data/support.ts`, `components/support` | — | conteúdo e teclado |
| 12 ✅ 28/11 | Histórico pessoal por partes | o chart pessoal abre sem esperar as ~99 semanas | `data/remote-store.ts`, `repository.ts`, perfil | pico, semanas e Chart Run precisam do histórico: carregar o resto depois ou calcular no banco | mesmo resultado que o carregamento completo |
| 13 ✅ 28/11 | Convite por código e dados do usuário | gerar novo código (o antigo para); exportar os dados do usuário (LGPD) | migração `20261128180000_convite_exportacao.sql`, Membros › Convidar, Configuração › Seus dados | arquivo grande para quem tem muito histórico; não vazar dado de outra pessoa | só o admin gera; o antigo para; cada um exporta só o seu (decidido em 28/11: só novo código; JSON) |

### Ideias para depois (anotadas em 28/11/2026)

**Adiado:** pedidas pelo Gabriel para não esquecer; nada disso entra sem decidir antes (as que mexem em regra viram `[DECIDIR]` em `regras-do-univer25.md` quando chegar a hora).

- **Comentários do item mais limpos:** sem data e hora em cada linha; só o texto, um abaixo do outro; a hora aparece ao passar o mouse (e para leitor de tela); "editado" discreto; Editar e Apagar (e Denunciar) num menu "⋯" no canto.
- **Feed, detalhes:** trocar o texto da caixa "Escrever um comentário" por algo como "Escreva algo para o grupo" (é um post); post sem reações mostra um "+ Reagir" discreto só ao passar o mouse.
- **Novos anexos no Feed** (além do item do chart e do Spotify):
  1. **Bolão do #1:** post-enquete "Quem vai ser o #1 da semana que vem?" com 2 a 4 itens; quando o chart fecha, mostra quem acertou. Precisa de regras (prazo para votar, empate, item que sai do top).
  2. **Pódio da semana:** card com o top 3 de uma categoria.
  3. **Trajetória de um item:** o Chart Run num card ("subiu 8 posições em 3 semanas").
  4. **Meu top da semana:** o #1 pessoal de cada categoria.
  5. **Links de outros serviços:** Deezer, YouTube, Apple Music, com o mesmo cuidado do Spotify (só o domínio oficial, título e capa pelo servidor).
- Recomendação de prioridade: Bolão do #1 e Pódio da semana.
- **Chart Run** (anotado em 28/11/2026): revisar cores, tamanho e disposição; no produto está estranho. Analisar junto antes de mexer.
- **Abrir o perfil pela foto** (anotado em 28/11/2026): conferir se toda foto de perfil (avatar) leva ao perfil da pessoa (chart, membros, Feed, atividade, notificações, comparação do Match) e corrigir onde não levar.

## Fase 4 — Evolução

- PWA antes de aplicativo nativo;
- resumo semanal por e-mail;
- retrospectiva do grupo;
- ligas e temporadas;
- charts especiais (Meio de Ano e Anual);
- recálculo de semanas fechadas, como nova versão auditável, se houver necessidade;
- grupos públicos e descoberta de grupos;
- integração futura com outras fontes, se houver caminho técnico e autorização;
- monetização somente depois de revisar custos, licenças e limites de Last.fm, imagens, Vercel e Supabase.

## Critério de pronto de cada fatia

Uma fatia só deve ser considerada pronta quando:

- possui estados de carregamento, vazio e erro;
- funciona no celular;
- pode ser usada pelo teclado nos elementos principais;
- tem contraste aceitável;
- possui testes de regra e acesso relevantes;
- está publicada no ambiente de teste;
- foi comparada ao Figma;
- possui documentação de passagem atualizada.

## O que ficou fora da primeira fatia

Mix de gêneros, maiores ouvintes, ouvinte do momento, contagem regressiva, exportação, playlist, Feed completo, suporte completo e todas as conquistas podem aparecer no protótipo, mas devem entrar apenas quando suas regras e prioridade estiverem confirmadas. Cada um será detalhado com você antes de entrar no escopo.
