# Regras do UNIVER25

Legenda:

- **Decidido:** regra aprovada para a primeira versão.
- `[DECIDIR]`: ainda em aberto. Não implementar sem perguntar.
- **Adiado:** decidido que fica para outra fase.

Decisões atualizadas em 24/11/2026.

## Grupos

### Decidido

- O usuário pode criar um grupo pelo Dashboard.
- Um grupo possui um administrador, normalmente a pessoa que o criou.
- O administrador pode alterar as configurações do grupo.
- Membros comuns podem visualizar e sair do grupo.
- Todos os grupos são **privados e só entram por convite**. O convite pode usar código, link ou notificação interna. A **notificação interna** (convidar alguém pela plataforma, que recebe o aviso e aceita ali mesmo, além do código) entra na Fase 3, junto com as notificações; na Fase 1 só código e link.
- Grupos públicos e descoberta de grupos ficam **adiados** para um futuro distante.
- Limites iniciais, guardados em uma constante única e fáceis de mudar:
  - até **20 membros** por grupo;
  - até **5 grupos** por usuário.
- O administrador pode **fechar as entradas** do grupo com um interruptor simples.
- O sistema precisa informar que a entrada ou saída de membros pode afetar os charts.
- O administrador pode sair do grupo e deixar outra pessoa administrando, ou pode excluir o grupo.
- Excluir o grupo exige uma **confirmação forte** do administrador, e todos os membros **recebem aviso**.
- O limite de 5 grupos conta os grupos em que o usuário participa (incluindo os que ele criou).
- **Convite (decidido em 27/11/2026):** o administrador libera pelo interruptor de entradas; com as entradas abertas, **qualquer membro** vê e copia o código e o link. A ideia é não concentrar poder no administrador; a moderação vem de poder fechar as entradas e remover membros.
- **Remover membro (decidido em 27/11/2026):** o administrador pode remover alguém, com confirmação. Funciona como uma saída: as semanas fechadas ficam intactas, a pessoa some das próximas e pode voltar com um convite.
- **Membro sem dados na semana (decidido em 27/11/2026):** não há aviso de "dados indisponíveis" por membro; aparece nos plays da pessoa (sem dados). Só quando a **sincronização falhou** a pessoa vê um aviso para ressincronizar (Dashboard, aba Membros e Configuração do perfil). O estado "Dados indisponíveis" do chart continua só para a semana fechada cujo chart ainda não existe.
- **Limite de grupos (decidido em 27/11/2026):** o aviso "Você atingiu o limite de grupos" só aparece quando a pessoa tenta criar ou entrar em um grupo.

## Ciclo de vida do grupo

### Decidido

1. **Rascunho.** O grupo nasce só com quem o criou, como administrador (ele conta no limite de 5 grupos; decidido em 26/11/2026). O administrador define a data inicial, o tamanho do chart e a política do grupo. Os membros entram um por um. A cada entrada, o histórico do novo membro desde a data inicial é buscado e o chart de rascunho é **recalculado**. Nesse estágio as semanas ainda não são definitivas.
2. **Iniciado.** O administrador clica em "Iniciar grupo". A partir daí as semanas fechadas ficam **congeladas**.
3. **Depois de iniciado.** Quem entra fica de fora do passado e passa a contar a partir da próxima semana inteira, isto é, a primeira semana que começar depois da entrada (nunca uma semana parcial). Semanas fechadas não mudam.

A política do grupo é definida na criação e **não pode ser alterada** depois que o grupo começa. Na v1 existe uma única política de entrada (a descrita acima). Ela fica registrada no grupo para permitir novas opções no futuro sem alterar grupos já existentes.

### Data inicial do grupo

A data inicial é sempre ajustada para uma **sexta-feira**, a mais próxima da data escolhida, anterior ou seguinte:

| Dia escolhido | Ajuste |
|---|---|
| Sexta | mantém |
| Sábado, domingo ou segunda | sexta anterior |
| Terça, quarta ou quinta | sexta seguinte |

- A data inicial mínima é a primeira sexta-feira de 2025 (03/01/2025). Dados anteriores não entram na v1.
- A data inicial é escolhida pelo administrador; 03/01/2025 é a **mais antiga permitida**, não a obrigatória. Nada anterior a essa data é buscado, e o histórico de cada pessoa é buscado desde ela na primeira conexão (ver "Até onde buscar o histórico" em Last.fm › Sincronização).
- **Custo medido (27/11/2026):** a API do Last.fm não cobra. Buscar desde 03/01/2025 (cerca de 99 semanas) custa de 100 a 300 requisições por usuário comum, uma vez só, e cerca de 7.400 linhas de ranking (25 itens × 3 categorias × semana), na ordem de 1 MB por usuário no banco. Cabe no plano gratuito de hospedagem para centenas de usuários; se apertar, a data mais antiga é uma constante e pode subir. A conferir: o limite de armazenamento de dados do Last.fm citado nos termos ("Reasonable Usage Cap", 100 MB).
- Se o ajuste para a sexta mais próxima cair antes do mínimo, usa-se a primeira sexta permitida.
- A data pode ser no futuro. Nesse caso, o grupo espera o início.
- O formulário não tem data padrão: a pessoa escolhe.

### Rascunho parado (constantes configuráveis)
- Atividade: entrada ou saída de membro, ou alteração de configuração pelo administrador.
- 30 dias sem atividade: aviso ao administrador.
- 90 dias sem atividade: exclusão do grupo, com aviso prévio de 7 dias ao administrador e aos membros.

### Sem recálculo na v1

Semanas fechadas **nunca são recalculadas** na v1. O único recálculo é o do rascunho, antes de o grupo ser iniciado. Se no futuro um recálculo for necessário, ele deve criar uma nova versão auditável (quem autorizou, quando, resultado anterior), sem sobrescrever o passado.

**Cancelado (08/12/2026): Editar chart.** Ninguém edita chart à mão. O botão "Atualizar" (recalcular se algo bugar) fica para o futuro, só se aparecer um bug real. Ideia original: Uma ferramenta para corrigir um chart (por exemplo, juntar itens que o Last.fm separou ou tirar um item errado). Fica para mais adiante. Em aberto: quem pode editar, quais edições são permitidas, se vale para semanas fechadas (e, nesse caso, como entra a versão auditável descrita acima) e como os membros ficam sabendo.
  - Ideias do Gabriel (08/12/2026): não deixar o administrador editar à mão. Em vez disso, talvez um botão "Atualizar" para recalcular se algo bugar, e um desempate a mais por semanas no chart (o item com mais semanas fica na frente). Os dois mexem em regra e esperam decisão.

## Last.fm

### Decidido

- O sistema utiliza exclusivamente o Last.fm.
- O usuário poderá conectar o Last.fm durante o cadastro ou depois, no Dashboard.
- A conexão é feita por **autorização no próprio Last.fm**, e não apenas digitando um nome de usuário. Isso prova que a pessoa é dona do perfil.
- Cada usuário do Last.fm só pode estar ligado a **uma conta** da plataforma. É possível desconectar e reconectar. Semanas fechadas não mudam por causa da troca.
- **Uma autorização só (27/11/2026):** a sessão que o Last.fm devolve não vence; a pessoa autoriza uma vez e a sincronização segue sozinha. Só precisa autorizar de novo se revogar o acesso no Last.fm (vira falha permanente, com "Reconectar") ou trocar de perfil. Quem pula no cadastro (ou cuja autorização falha) conecta depois pelo Dashboard ou pela Configuração.
- Um usuário novo no Last.fm só terá dados a partir do momento em que começar a registrar histórico.
- Quando não houver histórico suficiente, a aplicação avisa com uma mensagem amigável (texto como "Poxa, nenhum dado"; o texto final será definido no design).

### Sincronização

Decidido:

- Os rankings individuais pertencem ao **usuário**, não ao grupo. Quem participa de vários grupos é buscado no Last.fm **uma vez só**.
- **Primeira conexão** (ou entrada em grupo com data inicial no passado): o histórico é buscado em segundo plano, em fila.
- **Nunca o histórico inteiro do Last.fm.** Só semanas a partir de 03/01/2025 e só o top 25 de cada categoria por semana; scrobbles brutos não são guardados. Um perfil antigo (2007, 291 mil scrobbles) custaria cerca de 1.500 requisições e uns 10 MB por pessoa se tudo fosse buscado; desde 2025, de 100 a 300 requisições e cerca de 1 MB.
- **Até onde buscar o histórico (decidido em 27/11/2026):** na primeira conexão, sempre desde 03/01/2025. O chart pessoal já nasce com história e entrar em qualquer grupo depois não custa nenhuma requisição nova. No projeto de teste, a data mais antiga pode ser trocada por uma constante do ambiente (ex.: só as 5 últimas semanas) para conferir o fluxo rápido; em produção vale 03/01/2025.
- **Rotina semanal automática:** depois do fechamento da semana, o sistema busca os dados de cada usuário uma vez, de forma **escalonada em fila**, para respeitar os limites do Last.fm.
- O chart do grupo é calculado a partir dos rankings já guardados, **sem novas chamadas ao Last.fm**. Por isso não existe atualização manual do grupo.
- Se a busca de um usuário falhar, o sistema tenta de novo automaticamente, avisa o usuário e oferece o botão "Tentar novamente", com intervalo mínimo entre usos.
- A data e a hora da **última sincronização** ficam sempre visíveis, assim como o estado "sincronização em andamento".
- Notificações de "chart fechado" entram na Fase 3. O resumo por e-mail fica na Fase 4.

- Rotina semanal: horário de Brasília, toda sexta às 00h. Ela inicia a busca de cada membro. O chart só fecha quando todos terminam, e a tela mostra "semana em fechamento".
- Falha temporária (Last.fm fora do ar, limite, falha interna): nova tentativa automática com intervalos crescentes, mostrada como "sincronizando".
- Falha permanente (perfil privado, autorização revogada, conta inexistente): sem repetição, e o membro recebe aviso para corrigir.
- Se a busca ainda falhar depois de 48h (constante), o chart fecha sem os dados desse membro: ele só não conta naquela semana (0 pontos), sem aviso no chart. Como o Last.fm não tem nada retroativo a recuperar, não há o que a pessoa fazer (decidido em 26/11/2026).
- **Medido no teste da Parte C (27/11/2026):** os termos do Last.fm não publicam um número; o Last.fm define o limite e bloqueia com o erro 29. Rajadas curtas de até ~55 requisições por segundo não deram erro. Um usuário comum custa 1 a 3 requisições por semana; o histórico inteiro de um perfil grande, cerca de 1.500, uma vez só. Ver `lastfm-teste/relatorio.md`.
- **Novas tentativas (decidido em 27/11/2026):** falha temporária tenta de novo sozinha em 5 min, 15 min, 1 h, 3 h e depois a cada 6 h até as 48 h; a tela diz que a pessoa não precisa fazer nada. "Tentar novamente" fica liberado 5 min depois da última tentativa. Como o agendador gratuito roda uma vez por dia, na prática a tentativa automática acontece no próximo gatilho; o botão resolve na hora.
- **Ritmo da fila (decidido em 27/11/2026):** 2 requisições por segundo, constante, para todo o sistema (não por usuário). Ao receber o erro 29, a fila para e espera 1 min, depois 2, 4, 8… (intervalos crescentes). Os valores ficam em constantes. Com esse ritmo, o histórico desde 03/01/2025 leva de 1 a 3 minutos por pessoa comum.
- **Perfil privado (medido em 27/11/2026):** o histórico de scrobbles devolve erro 17 (falha permanente). Os charts semanais prontos do mesmo perfil devolvem uma lista vazia, sem erro, que parece "não ouviu nada". A coleta precisa checar o histórico antes de aceitar uma semana vazia.
- **Fonte da coleta (decidido em 27/11/2026):** histórico de scrobbles pela API, na janela exata da semana, contando os plays no motor (passa pelas regras de identidade, traz capas e MBIDs, avisa o perfil privado; 1 a 3 requisições por semana por usuário comum). Os charts semanais prontos do Last.fm não são usados na coleta.
- **Termos de uso da API (decidido em 27/11/2026):** o UNIVER25 é **sem fins comerciais** (sem anúncio, assinatura ou venda), como pedem os termos do Last.fm. Ter receita no futuro exige antes um contrato de uso comercial com o Last.fm. O crédito ao Last.fm onde os dados aparecem é obrigatório; onde ele fica é detalhe do design (Fase 2).
- **Perfil oculto e autorização (a testar):** como a conexão é feita por autorização, uma chamada assinada com a sessão da própria pessoa talvez leia o histórico mesmo com "ocultar histórico" ligado no Last.fm. Conferir no teste do fluxo de autorização antes de decidir o aviso.

### API paga desde 01/12/2026 (investigado em 07/12/2026)

- **Medido em 07/12/2026 com a chave do `.env`:** todos os métodos de leitura respondem erro 33 ("The owner of this API key must have an active Pro subscription"), inclusive `user.getRecentTracks`, `user.getInfo`, `artist.getTopTags`, os charts semanais, `user.getTopTracks`, `track.getInfo` e até `chart.getTopArtists`. Uma chave falsa dá erro 10, então a chave segue válida; só falta o Pro. Relatos públicos indicam que scrobble e autorização (`auth.getSession`) continuam livres.
- **O Pro é do dono da chave**, não de quem conecta. Cada pessoa usar a própria chave ou sessão não resolve, a não ser que cada uma tenha Pro.
- **Outros apps (lido em 07/12/2026):** o lastfmstats.com (código em felhag/lastfm-stats-web) agora avisa "Requires last.fm pro" e pede que a pessoa use a própria chave, ou seja, cada usuário precisa ter Pro. O sleevesight (issue #1502) cita a página de contas da API: é preciso ter Pro ativo para criar e usar chaves. Também cita um limite de cerca de 5 requisições por segundo por IP. Para nós isso não pesa: cada usuário custa de 1 a 3 requisições por semana.
- **Páginas públicas do Last.fm:** os termos proíbem reproduzir conteúdo do site sem permissão (ver Foto de artista). Scraping está descartado.
- **ListenBrainz:** API pública gratuita, sem chave para ler (`/1/user/{nome}/listens` respondeu em 07/12/2026), com janela por tempo e MBIDs. Cada pessoa precisa scrobblar também para lá (Pano Scrobbler, Web Scrobbler etc.) ou importar o histórico.
- **Spotify (recently played):** devolve só as 50 últimas faixas; exige buscar várias vezes por dia, e o modo de desenvolvimento do Spotify limita o número de usuários. Fraco como fonte principal.
- **Importação por arquivo** (export de dados do Spotify, ou export de ferramentas do Last.fm): serve para o histórico, não para a semana corrente.
- **Fonte dos plays (decidido em 08/12/2026):** continua **só o Last.fm**, que é o que as pessoas já usam. ListenBrainz e Spotify não entram. Aguardando a resposta do partners@last.fm ou uma chave com Pro.
- **Importar histórico por arquivo (decidido em 08/12/2026): não.** Só num caso crítico, se o Last.fm não tiver jeito; aí se revê a forma de obter os dados.
- **Erro 33 (decidido em 08/12/2026):** a sincronização fica **parada** até voltar com uma chave que leia (`LASTFM_SYNC_PAUSED` em `src/domain/constants.ts`): a rotina não abre nem fecha semanas e não chama o Last.fm, para as semanas não fecharem vazias. A faixa de aviso continua (`LASTFM_SERVICE_NOTICE`). Decidido em 10/12/2026: enquanto estiver parado, a conexão do Last.fm mostra só a última sincronização (sem a mensagem de falha repetindo a faixa, sem "Tentar novamente" e sem a barra de progresso); tudo volta quando `LASTFM_SYNC_PAUSED` for `false`.
- **Semana de 27/11 na produção:** fechou antes da pausa com os 3 membros sem dados (conferido em 08/12/2026).
- **Adiado (09/12/2026): refazer semana fechada sem dados.** Uma semana que fecha sem dados pode ser bug. Haverá a opção de **refazer** a semana nesses casos (exceção à regra de que semana fechada não muda). Quem aciona, como se avisa o grupo e se a de 27/11 é refeita ficam para quando o Last.fm voltar.

## Semana

### Decidido

- Semana de **sexta-feira às 00h até quinta-feira às 23h59**, usando o fuso horário de Brasília.
- **Adiado (08/12/2026): virada na quinta às 21h.** Vai mudar (no Brasil, lançamentos saem na quinta às 21h), mas só depois que o Last.fm voltar, para ter dados das semanas e comparar. Mexe na janela do Last.fm, na rotina semanal, nas datas exibidas e nas semanas já gravadas. Até lá fica sexta 00h.
- A semana atual aparece só depois de fechada.
- **Sem plays atrasados.** O fechamento acontece depois da quinta 23h59, após a sincronização, e então congela. Plays fora do intervalo ou processados depois do fechamento não entram. O horário exato do fechamento é um parâmetro de configuração.
- A janela de 24 ou 48 horas só entra no futuro se o teste com o Last.fm mostrar que faz falta.
- **Medido no teste da Parte C (27/11/2026):** a janela exata funciona. O Last.fm aceita início e fim em qualquer segundo; o início entra e o fim não. A janela usada é de sexta 00h até a próxima sexta 00h (Brasília), sem incluir o fim. Os scrobbles de cada semana bateram 100% com a semana calculada pelo motor. O teste não mostrou necessidade da janela de 24 ou 48h.
- Não medido: com que frequência chegam scrobbles atrasados (enviados depois, com data no passado). Pela regra, o que chega depois do fechamento não entra.

## Cálculo do ranking

### Decidido

- Ranking individual: Top 1 recebe 25 pontos, Top 2 recebe 24, e assim por diante até 1 ponto.
- Ranking do grupo: cada posição individual gera pontos e a soma de todos os membros define o ranking.
- O ranking individual é montado antes do ranking do grupo.
- Desempate: conta o item com mais plays.
- **Desempate único (decidido em 09/12/2026):** todo empate segue esta ordem: **pontos, plays, pico, semanas, nome em ordem alfabética** (nome normalizado, depois artista normalizado e, por fim, o ID interno, só para o resultado ser sempre o mesmo). Onde um critério não existe (ex.: o chart pessoal não tem pontos), ele é pulado. **Vale para todos os charts da plataforma** (Gabriel, 09/12/2026): chart semanal do grupo, ranking individual de cada semana, especiais do grupo e do perfil e o ranking do membro no período (`mergeRankings`). Código comum em `domain/weekly-ranking.ts` (`priorStatsFrom`, `compareByPriorThenName`).
- **Pico e semanas no chart semanal (decidido em 09/12/2026):** usa o pico e as semanas no chart do grupo **até a semana anterior**; estreias empatam nesses dois e vão para o nome. Só vale para semanas fechadas daqui em diante (as já gravadas não mudam); o rascunho é recalculado com a regra nova.
- **Ranking individual (decidido em 09/12/2026):** plays, depois pico e semanas da pessoa no próprio top 25 **até a semana anterior**, depois nome. Vale também no corte do 25º. A coleta lê os rankings já guardados da pessoa (`SyncStore.userRankings`) e soma as semanas buscadas na mesma rodada (o histórico é buscado da mais antiga para a mais nova). Limite aceito: se uma semana antiga for buscada depois de uma mais nova (falha e nova tentativa), a mais nova já foi gravada sem ela. Os rankings já guardados não são refeitos.
- Quem não ouviu o item (ou o deixou fora do top individual) recebe **0 pontos**. Não há penalidade.
- O item entra no chart do grupo se pelo menos um membro o colocou no top individual.
- **Só conta o que está no top 25 individual.** O que está fora não entra de jeito nenhum: nem nos pontos, nem no desempate, nem na lista de ouvintes.
- O chart do grupo pode ter **10, 15 ou 25** itens, definido na criação. A pontuação não muda (o 1º individual continua valendo 25): só diminui a quantidade de itens exibidos. Os rankings individuais continuam com 25 itens.

- Desempate: soma dos plays do item entre os membros que o têm no top 25. Se persistir, ordem alfabética do nome normalizado.
- **Desempate final (decidido em 27/11/2026):** se o nome normalizado também empatar (ex.: duas músicas "Intro" de artistas diferentes), compara o nome do artista normalizado; se ainda empatar, o ID interno, só para o resultado ser sempre o mesmo.
- **"Estar no chart" é estar no Top N exibido (decidido em 27/11/2026).** Num grupo Top 10 ou Top 15, NEW, RE, subida, queda, pico, semanas no chart, Chart Run e "Saíram" olham só para os itens exibidos. Um item em 12º num Top 10 está fora do chart naquela semana.
- **Quem conta em cada semana (decidido em 27/11/2026):** conta quem ainda é membro no fechamento da semana. Quem sai no meio de uma semana não conta nela. Quem saiu some só das semanas novas; as anteriores não são recalculadas (vale também no rascunho). No rascunho, quem entra conta desde a data inicial; depois de iniciado, a partir da próxima semana inteira.
- **Empate no ranking individual (decidido em 27/11/2026, confirmado pelo Gabriel no mesmo dia; substitui a proposta de posição dividida e pontos pela média, que chegou a ser implementada e foi desfeita).** O empate não muda a posição nem a pontuação: cada item tem a sua posição (1º a 25º) e os pontos dela (25 a 1). A ordem usa o mesmo desempate do grupo: mais plays e, com plays iguais, alfabético (nome normalizado, artista normalizado e ID interno). No corte do 25º vale a mesma ordem.
  - Efeito conhecido (teste da Parte C): quem ouve pouco tem muitas músicas com 1 ou 2 plays empatadas, e a ordem alfabética decide quem entra no top 25 e quem leva mais pontos. Aceito.

## Categorias

O sistema possui três rankings separados:

- artistas;
- músicas;
- álbuns.

O padrão para usuários é de 25 itens de cada. O grupo escolhe 10, 15 ou 25 itens exibidos.

## Plays da semana

### Decidido

- O total de plays da semana é a **soma dos plays de todos os itens do ranking exibido**. Ele muda conforme a categoria (artistas, músicas ou álbuns) e o tamanho do chart (10, 15 ou 25). (decidido em 26/11/2026)
- **Plays de uma pessoa** ("bateram X plays" no Dashboard, Plays/Semana do perfil, plays na aba Membros): soma do top 25 de **artistas** da semana (decidido em 27/11/2026).

## Estatísticas do item

Cada item pode exibir:

- posição atual;
- variação em relação à semana anterior;
- plays;
- pontos;
- pico histórico;
- número de semanas no chart;
- ouvintes que contribuíram;
- Chart Run.

## Status e movimentos

- `new`: primeira aparição do item no histórico do chart.
- `re-entry`: item que apareceu antes, saiu e retornou.
- `up`: subiu em relação à semana anterior.
- `down`: caiu em relação à semana anterior.
- `same`: manteve a posição.

A aplicação pode apresentar uma diferença numérica, como `+2` ou `-5`, e os rótulos `NEW` ou `RE`. Na etiqueta, `NEW` leva uma estrela e o texto é escuro em todas as cores, para o contraste (decidido em 28/11/2026).

## Chart Run

O Chart Run é o histórico de posições do item ao longo das semanas. Quando o item não aparece em uma semana, o histórico usa `-`.

Exemplo:

```
5, 2, -, -, 1, -, 25, 24
```

Exibição (decidido em 26/11/2026): semanas fora **seguidas** viram uma célula só, com a quantidade (`2x`, `100x`), para o histórico não encher de `-`. Uma semana fora sozinha continua `-`. O exemplo acima aparece como `5, 2, 2x, 1, -, 25, 24`.

Visual (decidido em 03/12/2026, opção A): sem contornos. Semanas no chart em roxo, #1 em ouro, pico de quem nunca foi #1 em lilás claro, esta semana em lima, fora em cinza. Fora sozinha também mostra a quantidade (`1x`). Quadrados maiores (menos por linha). Hover: "Semana #X · intervalo". Clicar num quadrado não sai da página: abre uma faixa com a semana, o intervalo e a posição; "Semana #X" e a setinha da faixa abrem o chart daquela semana já no item. À esquerda: Estreia #N, "Semana X" (intervalo no hover) e "Semanas no chart" (com ícone de calendário) acima de TOP 1/5/10/25.

Banner nos charts especiais: testado em 03/12/2026 e retirado (não aprovado).

## Ouvintes

Ordena os ouvintes pela quantidade de reproduções individuais na semana, do maior para o menor. Só aparecem os membros que têm o item no top 25.

Exibição (decidido em 26/11/2026): os ouvintes aparecem só como os avatares na linha do item. A expansão do item não tem lista de ouvintes.

## Busca e filtros

### Decidido

- A busca filtra os itens da categoria pelo nome do item **ou do artista** (para músicas e álbuns), sem diferenciar acentos e maiúsculas. (Ampliada em 26/11/2026.)
- Os filtros de movimento exibem apenas itens `new`, `re-entry`, `up`, `down` ou `same`.
- O filtro de informações permite **mostrar ou ocultar dados no card** (plays, pontos e outros indicadores).
- Filtro **"Ouvido por"** (26/11/2026): mostra os itens que estão no top 25 de qualquer um dos membros marcados. Lista os membros ativos do grupo.
- Os filtros valem **na hora**, sem botão "Aplicar" (26/11/2026).
- Filtros ativos aparecem como **etiquetas removíveis**, com opção de limpar tudo, porque a pesquisa apontou dificuldade em identificar e remover filtros.

## Match

### Decidido

São dois recursos de comparação:

- **Match do grupo**;
- **Match entre amigos** (Match Mode).

Nos documentos anteriores, "Math do grupo" era o Match do grupo. Os dois ficam para a Fase 3.

- Match entre amigos (**revisto em 29/11/2026**, substitui "itens em comum no top 25 ÷ 25"): por categoria, (plays da pessoa A nos itens em comum + plays da pessoa B nos itens em comum) ÷ (total de plays de A + total de plays de B) na semana. O resultado é a média das três categorias. Vale também para o Match do grupo, que continua sendo a média dos pares.
- Match entre amigos, período (Parte A, 26/11/2026): a última semana fechada em que as duas pessoas têm dados.
- **Frase do Match** (revisto em 29/11/2026, com a fórmula por plays; mediana real 5%, máximo 35%): 0–4 "Gostos diferentes", 5–9 "Tem coisa em comum", 10–19 "Boa sintonia", 20–34 "Já é amizade sincera!", 35+ "Quase perfeito!".
- **Match do grupo (decidido em 28/11/2026):** média do Match entre amigos de todos os pares de membros que têm dados na semana mostrada; mesmas frases. "Ver comparação completa" abre uma tabela com o Match de cada par e os itens que todos ouviram.

## Charts especiais

No chart do grupo, o seletor Semanal/Especial fica no lugar do "Atual".

- **Decidido (29/11/2026) › Ordem:** soma dos pontos dos charts semanais do período, com a soma dos plays como desempate. Períodos: Mensal = os charts daquele mês; Meio do ano = 1/1 a 30/6; Fim de ano = 1/1 a 31/12. A tela mostra o período (mês e ano) e um aviso de quando o especial atualiza.
- **Decidido (29/11/2026) › Semana entre dois períodos:** a semana conta só no período em que ela fecha. Ex.: a que fecha depois de 31/12 não entra no Fim de ano daquele ano (vai para o ano seguinte); o mesmo vale para o mês e o Meio do ano.
- **Decidido (29/11/2026) › Tipos:** Mensal, Meio do ano e Fim de ano. Sem "Desde sempre" (sai do visual; o Almanaque já cobre os recordes de todo o período).
- **Decidido (29/11/2026) › Quando sai:** só quando fecha a última semana do período, sem versão parcial. Gera notificação no sino. Enquanto o período não terminou, a tela mostra o aviso de quando sai (estado vazio).
- **Decidido (01/12/2026) › Chart pessoal:** o perfil também tem especiais (mesmos períodos e datas de saída). Sem pontos no chart pessoal, a ordem é a soma dos plays das semanas do período, só dos itens que entraram no top 25 de cada semana; desempate por mais semanas no chart e depois pela melhor posição. Mostra 25 itens. Feito em `aggregatePersonalSpecial` e `readPersonalSpecial`.
- **Feito (29/11/2026):** regra em `domain/special-charts.ts` (testes em `domain/__tests__/special-charts.test.ts`), tela em `SpecialChart.tsx`. Soma só os itens que apareceram no chart semanal exibido (top do tamanho do grupo); o especial mostra o mesmo tamanho. O especial sai na última quinta-feira do período (ex.: Fim de ano 2027 sai em 30/12/2027). Empate: desempate único (pontos, plays, pico, semanas no período, nome; ver Cálculo do ranking, 09/12/2026). Notificação no sino: pendente (precisa de migração no banco).
- **A fazer (29/11/2026):** mesmo visual do chart semanal (sem Chart Run), botão de interação e coluna da direita (ouvintes, Match, gêneros, exportar, compartilhar) acompanhando o período.

## Identidade dos itens (nomes que mudam no Last.fm)

O Last.fm às vezes muda o nome de uma faixa. Exemplo: "Cowboy Carter" (Beyoncé) apareceu em 10 semanas, mas o Last.fm passou a escrever "COWBOY CARTER" e o item virou outro. Também há faixas que mudam só uma letra ou um "feat", e remixes.

### Decidido

- Cada item tem um **ID interno próprio**, independente do nome.
- Para reconhecer o item, usar primeiro o identificador MusicBrainz (MBID), quando o Last.fm o fornecer. Se não, usar o nome normalizado (minúsculas, sem acento e sem pontuação).
- Remix e "feat" são **itens distintos** por padrão.
- Uma tabela de **aliases** (um atalho que diz "estes dois nomes são o mesmo item") permite unir manualmente casos como "Cowboy Carter" e "COWBOY CARTER".

- **Nome exibido (decidido em 27/11/2026):** mostra a grafia **mais recente** vista no Last.fm, inclusive nos charts antigos. O histórico continua ligado pelo ID interno.
- Comparação só por igualdade exata após normalizar (minúsculas, sem acento das letras latinas, sem pontuação). Nomes apenas parecidos não são unidos.
- MBID sempre tem prioridade (ver "O histórico não se divide", logo abaixo).
- **Músicas e álbuns (decidido em 27/11/2026):** sem MBID, a chave é **artista + título** normalizados. "Intro" de dois artistas são itens diferentes. Artistas usam só o nome.
- **O histórico não se divide (decidido em 27/11/2026).** Cada item guarda **todos os identificadores já vistos**: os MBIDs e as grafias. Qualquer um deles reconhece o item:
  - MBID já conhecido → o item dele (vence a grafia).
  - MBID ainda desconhecido, ou sem MBID → a grafia normalizada (do item ou de um alias). Se a grafia for conhecida, o MBID novo é ligado ao item.
  - Grafia nova reconhecida pelo MBID → vira um alias automático, e passa a reconhecer o item mesmo sem MBID.
  - Nem MBID nem grafia conhecidos → item novo.
  - Um item pode ter vários MBIDs (o Last.fm troca o MBID entre edições do mesmo álbum).
  - Isso substitui "o nome normalizado só entra quando não há MBID": o MBID continua com prioridade, mas não impede o reconhecimento pelo nome.
  - O que segue sem solução automática: uma grafia nova **e** sem MBID que a normalização não une (ex.: "Cowboy Carter" → "Act II: Cowboy Carter"). Esse caso precisa de alias manual (quem cria continua adiado) ou da ferramenta "Editar chart".
- Se o nome ficar vazio após normalizar (como "!!!"), usa-se o nome original como chave.
- Alfabetos não latinos são mantidos.
- A tabela de aliases existe no modelo de dados, sem tela nem edição na v1. O sistema cria aliases automáticos para grafias novas reconhecidas por MBID (27/11/2026).
- Adiado: quem cria aliases **manuais**, se valem para todos os grupos e como afetam o passado.
- **Frequência do MBID (medida no teste da Parte C, 27/11/2026):** por scrobble, música 51–70%, artista 57–97%, álbum 32–66%. O nome continua essencial para reconhecer itens. Pedir os dados do Last.fm no formato "estendido" apaga o MBID do artista; a coleta deve usar o formato normal.
- **MBID confiável (medido em 27/11/2026):** em duas semanas de três perfis, nenhum MBID de música ou artista apareceu com dois nomes diferentes. Os únicos MBIDs com vários nomes foram de álbuns com artistas diferentes por faixa, e aí juntar é o certo. O MBID é bom quando vem; o problema é só faltar.
- **Grafias (medido em 27/11/2026):** variações da mesma música foram raras e a normalização uniu as que apareceram ("Mr. Bassie" e "Mr Bassie").
- **Artistas combinados (decidido em 27/11/2026):** artista combinado não deveria existir. No **ranking de artistas**, o nome do artista é cortado no primeiro marcador de participação e o play conta para o artista principal ("Nubiyan Twist featuring Eniola" → Nubiyan Twist). Marcadores: "feat", "feat.", "ft", "ft.", "featuring", "part.", "participação", e trechos entre parênteses ou colchetes com esses marcadores ou com "remix" (o lugar certo deles é o título, mas às vezes o Last.fm os põe no artista). A lista fica numa constante, com testes. "&", "X", "x", "e", "and", "vs." e vírgula **não** separam ("Simon & Garfunkel", "Earth, Wind & Fire" e "Tyler, The Creator" são um artista só); "Aesop Rock X Blockhead" continua combinado. Músicas não mudam: "feat" e remix seguem sendo itens próprios (regra acima).
- **Artista de álbuns e músicas sem MBID com artista combinado (decidido em 27/11/2026):** a chave artista + título também usa o **artista principal** (corte de feat./ft. etc.). Risco aceito: juntar duas faixas que o Last.fm trata como diferentes.
- Contexto (achado no teste da Parte C, 27/11/2026): o Last.fm manda o artista da faixa, que às vezes vem combinado ("Nubiyan Twist featuring Eniola", "Aesop Rock X Blockhead"). Cada combinação é outro artista no ranking de artistas, como no próprio site do Last.fm. Separar os nomes automaticamente não é seguro ("Simon & Garfunkel", "Earth, Wind & Fire" e "Tyler, The Creator" são um artista só). Nos **álbuns**, o MBID do álbum já resolve: as faixas de um álbum com artistas combinados chegam com o mesmo MBID, e o motor as junta num item só. A divisão só sobra para álbuns sem MBID (num perfil, "The Blueprint" apareceu com 11 artistas). Opções para esses: aceitar, ou buscar o artista do álbum no Last.fm uma vez por álbum e guardar.

## Armazenamento dos dados musicais

### Decidido

- **Scrobbles brutos não são guardados.**
- Guardar o **ranking semanal de cada usuário**: item, categoria, plays e posição, em até **25 posições por categoria**.
- O que está fora do top 25 **não existe** para o sistema. Isso significa que não é possível recuperar a posição 26 ou além, nem mudar livremente a janela de tempo depois que os dados foram processados.
- Os rankings são mantidos enquanto a conta existir. Os rankings fechados de um grupo ficam enquanto o grupo existir.

## Imagens e cache

- Agora: usar a imagem do Last.fm quando existir e um fallback visual quando faltar ou quebrar.
- Fase 2: fonte alternativa e cache, depois do teste real e da checagem dos termos de uso.
- **Medido no teste da Parte C (27/11/2026):** capas de música e álbum vêm em 86–100% dos scrobbles (o resto é a estrela cinza do Last.fm, que conta como imagem ausente). **Imagens de artista: nenhuma** (o Last.fm só manda a estrela). Os charts semanais prontos não trazem capa de álbum. Os termos do Last.fm deixam as imagens fora da licença dos dados; conferir antes de guardar em cache.
- **Fonte das imagens (decidido em 27/11/2026):** capas de música e álbum pela API do Last.fm (a imagem que vem no scrobble; a estrela cinza conta como ausente); se faltar ou quebrar, o fallback visual. Guardado só o endereço da imagem, no item.
- **Foto de artista (decidido em 27/11/2026: a melhor forma fica a critério da implementação, sem ler páginas do Last.fm).** Os termos do site do Last.fm não permitem ler e guardar a foto da página do artista ("don’t reproduce any part of the website or content without our permission", last.fm/legal/terms, conferido em 27/11/2026). Escolhido: **API pública do Deezer** (busca de artista, sem chave), que os termos permitem para uso sem fins comerciais. Medido em 27/11/2026: foto para os 30 artistas que apareceram nos charts do teste com 4 perfis reais, todos com o nome igual.
  - Busca uma vez por artista que entra num top 25 sem foto, pelo nome do artista principal. Mesmo nome normalizado: aceita (entre homônimos, o de mais fãs).
  - **Nome diferente no Deezer (decidido em 27/11/2026):** "Ke$ha" × "Kesha", "P!nk", "Ajuliacosta" × "AJULLIACOSTA", alfabetos diferentes ("宇多田ヒカル" × "Hikaru Utada", "아이유" × "IU"). Aceita um dos 3 primeiros resultados da busca só se tiver **pelo menos 3 músicas mais tocadas em comum** com o artista no Last.fm (top 50 dos dois lados, títulos normalizados sem parênteses nem " - versão"). Medido: os certos tinham de 9 a 29 em comum; um errado (Alesha Dixon para "Ke$ha"), 0. Sem confirmação: fallback visual.
  - Guarda só o endereço da imagem do Deezer no item, com a data da busca (não baixa nem copia a imagem).
  - Crédito ao Deezer junto do crédito ao Last.fm (lugar no design, Fase 2). O nome e a foto do artista não podem sugerir que o artista apoia o UNIVER25 (termos do Deezer).
  - Risco aceito: homônimos com o mesmo nome podem trazer a foto da pessoa errada; a correção manual entra com "Editar chart" (adiado).
  - Alternativa se o Deezer mudar: Wikidata/Wikimedia Commons pelo MBID do artista (licenças abertas, exige crédito por imagem).
- **Renovação das imagens (decidido em 27/11/2026):** foto de artista (Deezer) é buscada de novo **a cada 3 meses** (constante), pela data guardada em `image_checked_at`. Capa de álbum e música não renova.

O sistema precisa de uma busca de imagens robusta. A API do Last.fm pode não retornar imagens de forma consistente, especialmente para artistas e algumas músicas.

A solução planejada deve:

- usar a imagem retornada pelo Last.fm quando disponível;
- usar informações do álbum para imagens de faixas quando possível;
- ter fallback para outra fonte ou correção manual, se permitido;
- armazenar cache de imagens e informações para reduzir requisições;
- tratar imagem ausente ou quebrada sem quebrar a interface.

## Conquistas

- **Adiado (29/11/2026):** Conquistas ficam para depois do lançamento. A prévia com dados de exemplo sai e a aba/os cartões mostram "Em breve". Continuam em aberto (para depois):
  - Os níveis (bronze, ouro, platina, diamante) e o que faz subir de nível.
  - Recorde que pode ser quebrado ou conquista para sempre.
  - Aviso no sino ao ganhar uma conquista.

- **Atualizado em 09/12/2026:** o Gabriel vai pensar num sistema próprio e as conquistas serão **revistas por completo** (nomes, níveis, pontos, lista e sino); tudo abaixo fica para essa revisão, exceto o perfil (só as últimas ganhas). A proposta abaixo já está implementada e no ar (commit `99f3f8a`, 08/12). **Decidido em 09/12/2026: fica como está — não mexer e não voltar para "Em breve" — até a revisão.**

### Proposta de sistema (08/12/2026) — `[DECIDIR]` cada ponto, revisão completa pendente

> **Visual:** os estilos das conquistas já existem — `src/components/group/Achievements.tsx` e a página `/design-system` (Showcase). Reaproveitar esses componentes; não criar um visual novo.

**Decidido em 08/12/2026:**
- A conquista é de uma **pessoa dentro de um grupo**, calculada sobre o chart do grupo. Aparece na aba Conquistas do grupo e no perfil (com "Grupo: …" ao passar o mouse).
- "Item seu" = item em que a pessoa aparece entre os ouvintes naquela semana (estava no top 25 dela). Vários membros podem ganhar a mesma conquista com o mesmo item.
- Competição saudável, com ranking de conquistas e barra de progresso.

**Proposta (falta aprovar):**
- **Níveis:** Bronze → Prata → Ouro, com metas crescentes. A conquista sobe de nível, não se repete. Algumas são de nível único (marco). Ouro tem a borda e o nome dourados; bloqueada fica em cinza, com o progresso até o próximo nível.
- **Para sempre:** conquista ganha não se perde (diferente dos recordes do Almanaque, que podem ser quebrados).
- **Retroativa:** calculada a partir dos charts já fechados. Na estreia, quem já tem histórico ganha as conquistas com a data da semana em que teria ganho.
- **Data:** a da semana em que a meta foi atingida (o fechamento do chart).
- **Pontos do ranking:** marco 1, Bronze 1, Prata 2, Ouro 3. Ranking do grupo pela soma; empate: quem chegou primeiro.
- **Raridade:** cada card mostra quantos membros do grupo têm a conquista ("3 de 8").
- **Aviso no sino:** ao ganhar ou subir de nível.
- **Sem banco novo no começo:** o cálculo é puro, no navegador, como o Almanaque (regra em `domain/`, com testes). Gravar só se pesar.

**Lista proposta** (B / P / O = Bronze / Prata / Ouro):

| Conquista | Como ganha | B / P / O |
|---|---|---|
| Debutou! | Um item seu estreia no chart do grupo. | marco |
| Primeiro #1 | Um item seu chega ao #1. | marco |
| Hitmaker | Itens seus diferentes que chegaram ao #1. | 3 / 10 / 25 |
| #1 Lock | O mesmo item seu em #1 por semanas seguidas. | 2 / 4 / 8 |
| Perfect All Kill | Artista, música e álbum do mesmo artista em #1 na mesma semana, os três seus. | 1 / 3 / 10 semanas |
| Top 10 de carteirinha | Entradas suas no top 10 (cada item, cada semana). | 25 / 100 / 300 |
| Voz solo | Item no top 10 em que você é o único ouvinte. | 1 / 5 / 20 |
| Lançador de tendência | Você era o único ouvinte na estreia de um item e, depois, outros membros passaram a ouvi-lo. | 1 / 5 / 15 |
| Eclético | Gêneros diferentes entre os seus artistas do top 25 numa semana. | 10 / 15 / 25 |
| Maratona | Plays seus no top 25 de uma semana. | 500 / 1.000 / 2.000 |
| Presença | Semanas seguidas com seus dados no chart do grupo. | 4 / 12 / 26 |
| Veterano | Semanas no grupo com dados. | 10 / 26 / 52 |

| Puxa-conversa | Posts seus no Feed do grupo. | 5 / 25 / 75 |
| Comentarista | Comentários seus no Feed e nos itens. | 10 / 50 / 150 |
| Querido do grupo | Reações recebidas nos seus posts e comentários. | 10 / 50 / 200 |

- **Feed entra também (decidido em 08/12/2026).** Os números e nomes de todas são revistos na revisão geral.
- **Perfil (decidido em 08/12/2026):** mostra as **últimas conquistas ganhas** (de todos os grupos), com "Grupo: …" ao passar o mouse.
- **Para implementar já com esta lista (decidido em 08/12/2026);** ajustes na revisão.
- **Eclético (decidido em 08/12/2026):** usa os gêneros do Mix de gêneros. Atenção: a lista tem 16 gêneros, então Ouro (25) é inalcançável e Prata (15) quase; rever na revisão.
- **Perfil (decidido em 08/12/2026):** só as últimas ganhas (8), sem a grade completa. No perfil visitado, só entram os grupos que quem visita consegue ler.
- **Como foi implementado (08/12/2026), a confirmar:** Maratona = soma dos plays do top 25 de **artistas** da semana (o maior valor). Pontos pelo nível atual (Ouro vale 3, não 1 + 2 + 3). #1 Lock por categoria. Ranking só com os membros ativos.
- **Conquistas do Feed (feito em 08/12/2026):** função `achievement_feed_totals` (migração `conquistas_feed`, teste e prod). Puxa-conversa = posts; Comentarista = comentários nos itens (o Feed não tem comentário em post); Querido do grupo = reações recebidas nos posts, sem as próprias. Sem data por semana: "Adquirida em" não aparece nelas e não contam no desempate.

## Privacidade e exclusão

### Decidido

O usuário deve poder:

- desconectar o Last.fm (a sincronização para);
- solicitar exclusão dos dados vinculados ao Last.fm;
- apagar o perfil;
- entender quais dados são exibidos aos membros.

Outras regras:

- **Idade mínima no teste com usuários reais: 18 anos** (decidido em 28/11/2026, até a revisão do advogado; feito no L2: `MIN_AGE = 18`). A regra anterior segue abaixo para quando a revisão disser como tratar 13 a 17.
- **Idade mínima: 13 anos**, declarada no cadastro por uma **caixa de confirmação** ("Tenho 13 anos ou mais"), sem coletar data de nascimento (decidido em 26/11/2026). Sem a confirmação, o cadastro mostra "idade mínima não atingida" e não continua. Conferir os termos do próprio Last.fm e fazer revisão jurídica antes do lançamento, por causa da proteção de menores na LGPD.
- Membros que entram depois podem ver todo o histórico anterior do grupo.
- Quem participa de um grupo mostra seu top ao grupo (na v1 não há como ocultar).
- **Membro que sai:** as semanas fechadas ficam intactas. A pessoa deixa de aparecer nas semanas futuras.
- **Contas inativas (decidido em 28/11/2026):** continuam na plataforma, sem exclusão e sem pausar o grupo; a sincronização continua automática (quem não abre o site mas ouve música continua contando). Só para de sincronizar com falha permanente do Last.fm (perfil privado, autorização revogada). Os dados ficam até a pessoa apagar a conta. Rever ao abrir ao público.
- **Conta apagada:** os dados pessoais são removidos em até **30 dias**, e as contribuições passadas aparecem como "Usuário removido".
- Opções de privacidade do perfil visitado ficam para a Fase 3.
- **Perfil visitado** (26/11/2026): completo só para amigos e para quem divide um grupo ativo; os demais veem nome, @ e o botão de amizade.
- **Perfil para visitantes (decidido em 27/11/2026):** `/perfil/@x` abre também **sem login**, para a pessoa poder divulgar o perfil. Quem não é amigo nem divide grupo (logado ou não) vê a mesma **prévia**: nome, @ e avatar, num cartão bem estilizado. O logado pode adicionar como amigo; o visitante vê o convite para criar conta. Mostrar mais (como o top da semana) fica para as opções de privacidade da Fase 3, desligado por padrão.
- **Ex-membro (decidido em 27/11/2026):** quem sai ou é removido perde o acesso ao grupo (que é privado), mas continua aparecendo nas semanas antigas.
- **Prévia do convite (decidido em 27/11/2026):** quem tem o código vê nome, frase, número de membros, rascunho ou iniciado, data inicial e o motivo de um bloqueio (lotado, entradas fechadas, limite de grupos). Não vê membros nem chart.
- **Estado de sincronização (decidido em 27/11/2026):** quem pode ver a pessoa (o dono, amigos e quem divide um grupo ativo) vê o estado: última sincronização, "sincronizando" ou "falhou". A mensagem detalhada do erro e o botão "Tentar novamente" são só do dono. Visitantes e usuários de fora não veem.
- **Usuário do Last.fm (decidido em 27/11/2026):** visível para quem vê o perfil completo.
- **Grupo:** dados, membros, charts e histórico só para os membros ativos. O código e o link de convite: qualquer membro com as entradas abertas; o administrador sempre.

### Quem pode ver o quê (aprovado em 27/11/2026)

"Usuário de fora" é quem está logado mas não é amigo nem divide um grupo ativo. As regras são aplicadas no banco (`supabase/migrations/`) e conferidas pelos testes de permissão (`supabase/tests/`).

| Recurso | Visitante | Usuário de fora | Amigo | Membro do grupo | Administrador | Dono do perfil |
|---|---|---|---|---|---|---|
| Nome, @ e avatar (prévia) | sim | sim | sim | sim | sim | sim |
| Perfil completo, rankings semanais, usuário do Last.fm | não | não | sim | sim, se divide grupo ativo | sim, se divide grupo ativo | sim |
| E-mail | não | não | não | não | não | sim |
| Chave da sessão do Last.fm | ninguém (só o servidor) | | | | | |
| Estado da sincronização | não | não | sim | sim | sim | sim, com o detalhe do erro |
| Amizades e pedidos | não | não | só as duas pessoas | | | sim |
| Grupo: dados, membros, charts e histórico | não | não | não | sim | sim | — |
| Prévia pelo convite | não | com o código | com o código | sim | sim | — |
| Código e link de convite | não | não | não | com as entradas abertas | sempre | — |
| Entrar no grupo | não | com o código, entradas abertas e dentro dos limites | | | | |
| Sair do grupo | — | — | — | sim | depois de passar a administração, se houver outros | — |
| Editar, abrir/fechar entradas, iniciar, remover, passar a administração, excluir | não | não | não | não | sim | — |
| Editar o próprio perfil, trocar e-mail, apagar conta | — | — | — | — | — | sim |

Ninguém grava direto nas tabelas: toda alteração passa por funções do banco que conferem a permissão e os limites. Rankings, charts, itens e sincronização só o servidor grava.

## Amizade e perfil (decidido em 26 e 27/11/2026)

- **Pedido + aceite:** "Adicionar amigo" envia um pedido; vira amizade quando a outra pessoa aceita. Quem recebe pode recusar; quem envia pode cancelar.
- **Encontrar amigos:** busca só pelo **@ completo** (não dá para listar quem tem conta) e sugestões de quem divide um grupo ativo com você.
- **Nome, @ e foto no cadastro (decidido em 27/11/2026):** depois de autorizar o Last.fm, o cadastro tem a etapa "Seu perfil", com nome, @ e foto já preenchidos pelo perfil do Last.fm (nome real ou usuário; @ = usuário do Last.fm em minúsculas, com "-" virando "_"; foto do Last.fm), todos editáveis. Se o @ já estiver em uso, a pessoa escolhe outro. Quem pula o Last.fm preenche nome e @ na mão; a foto fica com as iniciais. Ordem: Criar conta → Confirmar e-mail → Autorizar Last.fm (opcional) → Seu perfil → Dashboard. **Cadastro interrompido (decidido em 27/11/2026):** quem sai antes de "Seu perfil" é levado, no próximo login, a terminar o perfil (nome e @, na Configuração); salvar marca o perfil como confirmado. Contas que já existiam contam como confirmadas. Quem volta do Last.fm sem autorizar cai de novo na etapa do Last.fm (a etapa fica na URL), com a opção de seguir sem ele.
- **Foto do Last.fm copiada uma vez:** guarda o endereço da foto no cadastro e não acompanha mudanças de lá. Na Configuração, "Usar a foto do Last.fm" copia a atual de novo. Envio de foto própria fica para depois.
- **Editar perfil:** nome com até 40 caracteres; @ de 3 a 20 caracteres, com letras sem acento, números, ponto e sublinhado, único. E-mail troca com link de confirmação.
- **Apagar o perfil:** quem administra um grupo com outros membros precisa passar a administração antes. Grupos em que a pessoa é a única participante são apagados junto.
- **Desfazer amizade (decidido em 28/11/2026):** pelo botão "Amigos" (perfil visitado e aba Amigos), num menu com Desfazer amizade, Bloquear e Denunciar; confirmação simples; o outro não é avisado.

## Social da Fase 3 (decidido em 28/11/2026)

### Notificações

- Painel no sino com as 30 mais recentes; atualiza ao abrir a página e **em tempo real** (Supabase Realtime na tabela `notifications`, decidido em 09/12/2026), com releitura a cada 60 s como reserva; Feed, atividade, comentários e reações abertos se releem a cada 20 s com a aba visível (as tabelas do Feed não são lidas direto pelo navegador, por isso não usam o Realtime; o Feed com "Carregar mais" aberto não é relido); abrir o painel marca como lidas; apagadas depois de 90 dias. Sem e-mail (Fase 4).
- Tipos: chart fechado, convite para grupo, pedido de amizade (recebido e aceito), @menção em comentário.
- Implementado na fatia 2 (28/11/2026): pedido de amizade (recebido; ao aceitar, quem pediu é avisado e o aviso do pedido some; recusar, cancelar e bloquear apagam os avisos entre as duas pessoas) e chart fechado (quando as 3 categorias da semana congelam, para os membros ativos, uma vez). **Detalhe de implementação:** só avisa "chart fechado" de semanas terminadas há até 7 dias (`NOTIFICATIONS.chartClosedNotifyDays`), para o histórico antigo gravado de uma vez não virar uma enxurrada de avisos. O Figma só desenha o sino; o painel segue o menu da conta. No celular o sino passa a aparecer (antes ficava escondido).
- **Convite pela plataforma:** qualquer membro, com as entradas abertas, convida pelo **@ completo** (como na busca de amigos). Vale 7 dias, respeita os limites, o bloqueio e a privacidade de quem recebe; aceito pela própria notificação.
- Implementado no lote A (28/11/2026): pela aba Membros ("Convidar pelo @") e pelo perfil visitado ("Convidar para um grupo"); um convite por pessoa e grupo de cada vez (um vencido é trocado pelo novo); os limites são conferidos de novo ao aceitar; o aviso mostra Aceitar/Recusar ou o motivo de não dar (expirado, limite de grupos, lotado, entradas fechadas). **Detalhes de implementação:** com bloqueio, o convite responde como "@ não encontrado" (silencioso); o convite continua valendo se quem convidou sair do grupo; aceitar ou recusar apaga o aviso; sem limite diário de convites.

### Bloquear e denunciar

- **Bloquear:** desfaz a amizade e os pedidos; nenhum dos dois vê o perfil completo do outro nem manda pedido ou convite; comentários e posts um do outro ficam ocultos. Num grupo em comum, o chart não muda (os dados continuam contando). Silencioso: o outro não é avisado. Desbloquear na Configuração.
- **Denunciar** (pessoa, comentário ou post): motivo de uma lista curta + texto opcional, gravado no banco; lido pelo painel do Supabase. Sem tela de moderação; aviso por e-mail quando houver o envio próprio.
- Implementado na fatia 1 (28/11/2026): menu "Amigos" (amigos) ou "Mais opções" (os demais) no perfil visitado; menu também nos cards da aba Amigos; "Bloqueados" na Configuração do perfil. Motivos em `src/data/report-reasons.ts`. Limites (confirmados em 28/11/2026): até 10 denúncias por pessoa a cada 24 h e texto de até 500 caracteres (`REPORT_LIMITS`). Com o bloqueio, a tela mostra só a prévia; num grupo em comum os rankings continuam legíveis pelo grupo (o chart não muda), como já valia para "seu top aparece no grupo". Conta apagada leva os bloqueios e as denúncias que a pessoa fez.

### Reações e comentários no item do chart

- **Reações:** 8 emojis fixos (lista em `src/data`); cada pessoa marca vários, um de cada; clicar de novo tira. O "+" abre a lista. As mesmas reações valem nos posts do Feed.
- **Comentários:** por grupo + semana + item; só membros ativos comentam e veem; até 280 caracteres; o autor edita e apaga; o administrador apaga qualquer um; @menção de membro gera notificação. Ex-membro continua aparecendo nos comentários antigos.

### Feed do grupo

- **Posts** (como tópicos de fórum, **sem respostas**): texto até 500 caracteres, com anexo opcional de **um** só: card de um item de uma semana do chart (como no Figma), item do Almanaque ou link do Spotify. Reações nos posts. Mais novo primeiro. Só membros ativos. Editar, apagar e @menção como nos comentários.
- **Link do Spotify:** aceita só `open.spotify.com` (faixa, álbum, artista, playlist). O servidor busca título e capa no oEmbed público do Spotify uma vez e guarda no post; se falhar, aparece só o botão "Ouvir no Spotify". O Spotify não é fonte de dados do chart.
- **Item do Almanaque** (botão tirado do Feed em 02/12/2026: [pensar depois] em `prioridades.md`; posts antigos com o anexo continuam aparecendo. Decidido em 01/12/2026; migração `20261201120000_anexo_almanaque.sql`, aplicada no teste): terceiro tipo de anexo. No Feed, o botão "Almanaque" (ao lado de "Item do chart" e "Link do Spotify") abre o recorde, a categoria e os 20 primeiros do ranking; o post guarda só o recorde, a categoria e o item, e o card mostra a posição e o número do recorde recalculados (sempre atuais) e leva ao Almanaque. No All Kill, o item é o artista.
- **Atividade** (coluna ao lado, automática): entrou e saiu membro, chart da semana fechado, comentário em item. Conquistas entram quando existirem.
- **Os 8 emojis (decidido em 28/11/2026, com liberdade dada pelo Gabriel, equilibrando emoções):** positivas 🔥 Hit, 🏆 Merecido, 💋 Amei, 🪩 Dançante; neutras 😂 Rindo, 🤔 Hmm; negativas 😭 Chorei, 🥱 Cansei. Lista em `src/data/reactions.ts` (o banco tem a mesma; um teste confere).
- Implementado no lote B (28/11/2026; migração `20261128150000_feed.sql`). **Detalhes de implementação:** comentário e post só por funções do banco (nada é lido direto das tabelas); a @menção avisa só membros ativos citados (não quem escreveu nem com bloqueio) e só ao criar, não ao editar; apagar o post ou o comentário apaga o aviso da menção e o evento da atividade; o anexo não muda na edição; a denúncia de comentário e post usa os mesmos motivos e limites da denúncia de pessoa; com bloqueio, as reações continuam contando (só comentários e posts somem); "entrou" não conta a criação do grupo; "saiu" diferencia quem saiu de quem foi removido; "chart fechado" entra na atividade só para semanas recentes (o mesmo prazo do aviso); a atividade mostra os 30 mais recentes e o Feed carrega 10 posts por vez ("Carregar mais"; eram 20 até 01/12/2026); o texto da caixa de post segue o Figma ("Escrever um comentário"). Sem limite diário de posts e comentários.

### Estatísticas do grupo

- **Maiores ouvintes da semana:** top 3 membros pela soma do top 25 de artistas na semana mostrada (só o que foi coletado no top 25); empate pelo nome, em ordem alfabética.
- **Ouvinte do momento** (Dashboard): o #1 dos Maiores ouvintes da última semana fechada, com o artista mais ouvido dele e os plays. Sem "horas ouvidas" (o Last.fm não dá a duração das faixas sem milhares de chamadas).
- **Mix de gêneros:** o gênero do artista é a tag mais forte do Last.fm (`artist.getTopTags`) que estiver numa lista curta de gêneros em `src/data`; buscado uma vez por artista que entra num top 25 e renovado junto com a foto (90 dias). O Mix conta os itens do chart da semana por gênero (os 5 maiores, corrigido em 28/11/2026); álbum e música herdam o gênero do artista.
- **Lista de gêneros (decidido em 28/11/2026, corrigido no mesmo dia):** 16 gêneros (Pop, Rock, Indie, Metal, Hip-hop, R&B, Eletrônica, K-pop, Latina, Funk, MPB, Sertanejo, Samba e pagode, Gospel, Jazz, Country); a coluna do chart mostra **os 5 maiores** (no lugar dos 4). Cada gênero junta várias tags do Last.fm (lista em `src/data/genres.ts`). "funk" sozinho fica de fora (no Last.fm costuma ser o funk americano). As 10 tags mais fortes de cada artista ficam guardadas (`items.lastfm_tags`) para a lista poder mudar sem buscar tudo de novo.
- **Ouvinte do momento, números (decidido em 28/11/2026, no lugar das "horas ouvidas"):** o artista mais ouvido pela pessoa, os plays dele e quanto ele pesou na semana dela ("25% da semana" = plays do artista ÷ soma do top 25 de artistas). Número real, sem estimativa de duração.
- **Frase do Dashboard (decidido em 28/11/2026):** "Vocês ouviram +X% mais <gênero>": o gênero #1 entre os artistas do chart da semana do resumo e quanto a fatia dele subiu desde a semana anterior, em pontos percentuais. Sem semana anterior, ou se a fatia não subiu: "Vocês ouviram mais <gênero>". Sem gênero identificado, a frase continua só com artistas novos e plays.
- Implementado no lote C (28/11/2026; migração `20261128160000_generos.sql`). **Detalhes de implementação:** Maiores ouvintes e Match do grupo contam os **membros ativos agora** com dados na semana (os rankings de ex-membros não são legíveis pelas regras de acesso); o Mix conta os itens da categoria aberta no chart (no Dashboard, os artistas); itens sem gênero não entram (o bloco diz quantos faltam); artista combinado ("A & B") pode não passar o gênero para as músicas; "o que todos ouviram" mostra até 10 itens por categoria, com mais plays somados primeiro; a coluna de estatísticas continua só no desktop (mapa-de-telas › Chart).

### Privacidade do perfil

Interruptores na Configuração do perfil:

- Top 1 da semana na prévia (para quem não é amigo nem divide grupo, e para visitantes): **desligado** por padrão.
- Quem pode pedir amizade: todos (padrão) ou só quem divide um grupo.
- Aparecer em "Dos seus grupos" (sugestões): **ligado** por padrão.
- Quem pode convidar para grupo: todos (padrão) ou só amigos.

Implementado no lote A (28/11/2026; migração `20261128140000_convite_privacidade.sql`). **Detalhes de implementação:** o Top 1 da prévia é o #1 de artista, música e álbum só da **última semana fechada** (se a pessoa não tem dados nela, a prévia não mostra nada; não volta a semanas antigas) e some com bloqueio. "Só quem divide um grupo" vale para pedidos novos (quem tem a opção ainda pede e tem o pedido aceito). As opções são lidas por quem vê o perfil completo; os demais recebem pela prévia só o que precisam (quem pode pedir e convidar).

### Suporte

- Tutoriais: guias curtos em texto, com passos (`src/data`), sem vídeo. Implementado no lote D (28/11/2026): 6 guias (Conectar o Last.fm, Criar e iniciar um grupo, Convidar pessoas, Entender o chart, Usar o Feed e comentar, Privacidade, bloqueio e seus dados), escritos a partir destas regras; quando uma regra mudar, atualizar `src/data/support.ts`.

### Código de convite e dados do usuário (decidido em 28/11/2026)

- **Novo código:** só o administrador gera um código novo (Membros › Convidar, com confirmação); o código e o link antigos param na hora; quem já está no grupo não é afetado. Não há "cancelar" separado: para ninguém mais entrar, fecham-se as entradas.
- **Exportar os dados (LGPD):** a própria pessoa baixa, na hora, **um arquivo JSON** (Configuração › Seus dados) com perfil, e-mail, privacidade, conta do Last.fm, grupos (com entrada e saída), rankings semanais (semana, categoria, posição, item, plays), amizades e pedidos, bloqueios, denúncias feitas, posts, comentários e reações. De outras pessoas, só o @. Sem envio por e-mail.
- Ticket: **Adiado**; no futuro, um canal do Discord. Até lá, "Abrir ticket" fica "em breve".

### Adiados (28/11/2026)

- **Comparar com amigo:** feito em 29/11 (`9213ba0`).
- **Compartilhar e exportar:** a imagem foi feita em 02/12 (ver "Exportar" abaixo); a playlist entrou em 08/12 (ver "Playlist" abaixo).
- **Conquistas:** depois da Fase 3 (continuam com as perguntas de Conquistas).
- **Tema claro:** feito em 02/12 (Névoa, ver abaixo).
- **Editar chart:** cancelado em 08/12/2026 (ver Pontuação).

A parte de exclusão de dados e LGPD deve ser revisada por quem entenda do assunto antes do lançamento.

- Ao excluir os dados vinculados ao Last.fm, as semanas fechadas ficam como estão e a pessoa aparece como "Usuário removido". Só as semanas novas mudam.
- A LGPD precisa de revisão jurídica antes do lançamento, inclusive sobre manter plays anonimizados.

## Personalização, perfis, exportar e Almanaque (29/11/2026)

**Decidido e no banco de teste (`20261129120000_personalizacao_perfil.sql`):** a pessoa escolhe capa (11 degradês ou nenhuma), cor de destaque (6) e música do perfil (saiu da tela em 01/12/2026; as colunas continuam no banco, sem uso). Só quem vê o perfil completo enxerga; a exportação dos dados leva as escolhas.

Decisões de 29/11:

- **Adiado (29/11/2026):** avatar por envio de imagem. No lançamento do teste fica a foto do Last.fm.
- **Decidido (29/11/2026):** o perfil visitado mostra só os #1 (como no Teste 19). Sem aba Charts e sem o chart completo da pessoa.
- **Decidido (29/11/2026) › Almanaque:** só no grupo. Um seletor (Artistas, Músicas, Álbuns); sai o segundo seletor e o painel "Pessoas do grupo" (o cartão "Quem mais levou artistas ao chart" também saiu). Os recordes ficam numa lista na lateral esquerda (como o menu da v3) e o ranking do recorde escolhido à direita, só com o número (sem Chart Run). Recordes:
  - **Semanas no topo:** total de semanas em #1.
  - **Reinado mais longo:** mais semanas seguidas em #1; só conta a partir de 2 semanas.
  - **Maiores estreias:** todas as estreias, ou só uma posição pelo seletor ("Estreou em": Todas, #1, #2…), ordenado pelos plays da semana de estreia, com a coluna Posição. **Corte (decidido em 08/12/2026):** só entram estreias com mais de 10 plays (`ALMANAC_DEBUT_MIN_PLAYS`). **Almanaque do perfil (decidido em 08/12/2026):** os mesmos recordes, sobre o top 25 semanal da pessoa, numa aba do perfil.
  - **All Kill:** semanas em que o mesmo artista é #1 em Artistas e tem a música #1 e o álbum #1. Desde 01/12/2026 o padrão é **Por semana** (da primeira à última: semana, artista, música e álbum em #1); **Por artista** mostra o ranking de semanas de All Kill.
  - **Mais semanas no chart:** total de semanas no chart.
  - **Tabela (atualizado em 01/12/2026):** 20 por página; o seletor (categoria ou Por semana/Por artista) fica em cima da tabela. Semanas no topo mostra só o total. As semanas aparecem como "#3" (sem o "S"; a data ao passar o mouse) e abrem o chart daquela semana; Mais semanas no chart mostra só o pico. Empate: fica na frente quem chegou antes ao valor.
- **Decidido (02/12/2026) › Exportar como imagem** (modelos e formatos substituídos em 11–12/12, ver "Modelos novos da imagem"): pedido do Gabriel com os 6 modelos de `design/exportar como imagem.png`. A janela Compartilhar (grupo, resumo do Dashboard, especiais e perfil) tem "Copiar link" e a imagem: modelos Perfil, Neon, Resumo, Faixas, Top 10 e Post; formatos Story 9:16, Feed 4:5, Quadrado e Paisagem 16:9; cor de destaque (roxo, lima, rosa, laranja); categoria no Top 10 e no Post; mostrar ou não os plays. Baixa o PNG ou compartilha pelo celular. Gerada no servidor (`/api/exportar`, next/og), com capas e fotos do Deezer/Last.fm (só desses endereços). Nomes dos membros não entram; o chart pessoal não tem movimento. A antiga ideia de escolher "Pessoal ou um grupo" na mesma janela ficou de fora: cada tela exporta o que mostra.
- **Last.fm "Pro Required" (02/12/2026):** desde 01/12 a chave gratuita recebe o erro 33 em toda leitura (só `auth.getSession` funciona). A fila pausa 6 h a cada erro 33 em vez de tentar sem parar (`LASTFM_QUEUE.proRequiredPauseMinutes`), a conexão do Last.fm mostra um aviso próprio e há uma faixa fixa abaixo do cabeçalho (`LASTFM_SERVICE_NOTICE` em `src/data/lastfm-messages.ts`; desligar quando o Last.fm liberar). O Gabriel escreveu para partners@last.fm.
- **Playlist (decidido em 08/12/2026, troca o Tune My Music):** playlists do Spotify criadas pela conta do app (desde 10/12/2026 a conta "Univerze", só para as playlists; o dono do app no painel do Spotify precisa ter Premium; app Personal "UNIVER25", escopo `playlist-modify-public`). Ninguém conecta o próprio Spotify. Para outra conta ser a dona: adicioná-la em User Management do app e autorizar com ela (`/api/spotify/autorizar`, local) e trocar `SPOTIFY_REFRESH_TOKEN`. Nome e descrição da playlist do perfil (decidido em 11/12/2026): "#5 · @ana — TOP 25" e "O TOP 25 semanal com as músicas mais ouvidas por @ana no UNIVER25 — 27/nov a 03/dez." (número da semana da pessoa, como na tela). Grupo e especial seguem os textos de 08/12 até o Gabriel decidir. Semana antiga do grupo (decidido em 10/12/2026): o botão diz "Abrir playlist da semana mais recente" e abre essa (a playlist do grupo é uma só, sempre a da semana mais recente). Limite (10/12/2026): um pedido de playlist a cada 10 s por pessoa ("Espere alguns segundos e tente de novo."). O botão leva o ícone do Spotify (diretrizes da marca: ícone sem alteração, verde, branco ou preto).
  - **Grupo:** uma por grupo, renovada com a semana mais recente. Nome = nome do grupo; descrição "Semana X / dd/mm – dd/mm/aa / O top N de <membros ativos>". Semana antiga: botão desativado; passar o mouse ou clicar mostra "Playlist já atualizada com a semana mais recente" (por enquanto; `[DECIDIR]` com o site funcionando).
  - **Perfil:** uma por pessoa, renovada com a última semana dela; só a própria pessoa vê o botão (a playlist é pública no Spotify). Nome = nome da pessoa; descrição "dd/mm – dd/mm/aa / O top N de <nome>".
  - **Especial:** uma por grupo e período, criada no primeiro clique e nunca renovada. Nome "<grupo> – <Novembro 2026>"; descrição "<período> / O top N de <membros>".
  - **[REVISAR]** títulos e descrições das três (o Gabriel revê com o site funcionando).
  - **Como:** atualiza ao clicar (não na rotina, que está parada). A tela manda o chart que está mostrando (ids das músicas); o servidor confere quem pede (membro ativo; perfil só a própria pessoa), a semana (fechada) e se as músicas existem no catálogo. Busca pelo Search do Spotify, só com o mesmo artista; as não achadas ficam de fora e a tela mostra "X de N". Busca guardada por música (`item_spotify_tracks`); não achada tenta de novo depois de 7 dias. Tabela `spotify_playlists` (chave `grupo:`, `perfil:`, `especial:`).
- **Decidido (29/11/2026) › Comparar:** no perfil e no grupo aparece só o Match em %. "Comparar" abre o detalhe: gráfico do Match nas últimas 5 semanas e os itens em comum, com cores por categoria (Artistas, Músicas, Álbuns) na informação, nunca no número. No Match do grupo, a lista mostra os 3 pares mais parecidos e os 3 menos parecidos, com "Ver todos".
- **Decidido (11/12/2026) › Modelos novos da imagem:** aprovados pelo Gabriel, a partir da ideia dele no Figma (https://www.figma.com/design/a54Tvcf4iCTZa4Y4ivCCC6), com as fontes (Open Sans nos títulos, Geist, Geist Mono) e as cores do site. Modelos Resumo, Faixas, Capas, Top 10 e Top 5 ×3, cada um em story e paisagem. Topo com as bolinhas dos membros (no perfil, a foto da pessoa); sem foto, a inicial. Rodapé com o endereço do site, tirado de `APP_URL` (muda sozinho com o domínio). Movimentos (▲▼ NEW RE) sem cor. Sem frases de destaque por item ("Estreia", "Voltou com tudo" etc.): testadas e descartadas pelo Gabriel. Resumo em paisagem com a capa quadrada e a cor dela no resto do card; Capas com borda branca e sem o artista na tabela; Top 10 em paisagem sem o card do #1, em duas colunas. Cor de destaque escolhível (roxo, lima, rosa, laranja; lima de saída); ficou só em lima de 11 a 12/12 e voltou a pedido do Gabriel. **Decidido (12/12/2026):** só esses cinco modelos são usados; os antigos Perfil, Post e Neon e os formatos Feed 4:5 e Quadrado foram apagados (substituem o que está acima, de 02/12). Corrigido junto: capas de `lastfm-img.freetls.fastly.net` não entravam na imagem. **Ajustes (12/12/2026):** no Top 10 e no Top 5 ×3, o nome do grupo (ou o @ da pessoa, no perfil) fica grande e "SEMANA #12" fica pequeno em cima; em todos os modelos o nome da pessoa é o @. Nomes longos primeiro diminuem (até 60% do tamanho) e só depois são cortados com reticências. Prévia mais rápida: cada imagem gerada fica guardada enquanto a janela está aberta, os outros modelos do mesmo formato e cor são gerados em segundo plano, a imagem anterior fica na tela (apagada) enquanto a nova carrega, e o servidor guarda as capas na memória (`server/share-images.ts`).
- **Decidido (12/12/2026) › Semana que abre:** Dashboard, Grupo e Perfil abrem na última semana com dados, e não numa mais nova que ficou vazia (sincronização pausada). Um aviso diz qual semana ainda não tem dados e que a tela mostra a última atualizada; quem quiser ainda abre a semana vazia pelo seletor. O resumo do perfil e o chart passam a mostrar a mesma semana. A contagem da próxima atualização continua como está enquanto o Last.fm estiver pausado (decidido deixar assim por enquanto).
- **Ajustes (02/12/2026):** o Compartilhar do topo do perfil só copia o link do perfil (a imagem fica no card Exportar); a Configuração abre sem nenhum campo em edição; a aba Membros voltou ao formato de 01/12; lixeira ao lado de "Trocar foto" remove a foto (enviada ou do Last.fm) com confirmação.
- **Decidido (02/12/2026) › Foto de perfil enviada:** em Configuração › Informações, "Enviar/Trocar foto". O navegador recorta o centro em quadrado e reduz para 512 px (WebP) antes de enviar; vai para o bucket público `avatares`, na pasta da conta (só a dona escreve). A foto antiga é apagada na troca e todas saem ao excluir a conta. Continua dando para usar a foto do Last.fm. Foto imprópria: denúncia de perfil.
- **Decidido (02/12/2026) › Modo claro Névoa:** botão sol/lua no cabeçalho alterna escuro e Névoa (paleta da proposta 5: fundo #d9cfe7, cartão #e9e2f3, texto #1a0b2e, roxo #5e0aae, lima #4fa800). Fica salvo só no navegador (não vai para a conta). Escuro continua o padrão. Cartões roxo-escuros (Match, avisos do Last.fm, resumo de gêneros) ficam escuros nos dois temas (classe `tema-escuro`).
