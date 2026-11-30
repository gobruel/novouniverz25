# Mapa de telas e fluxos

## Landing page

### Objetivo

Apresentar o UNIVER25 a visitantes e conduzir ao cadastro ou login.

### Elementos

- logo;
- proposta de valor;
- demonstração visual do produto;
- explicação de como funciona;
- CTA para cadastro;
- CTA para login;
- accordion ou seções explicativas;
- links legais e suporte.

### Interações

- Cadastro abre o fluxo de criação de conta.
- Login abre o fluxo de entrada.
- A seção explicativa alterna conteúdo e imagem conforme o tópico selecionado.
- A animação deve reforçar a identidade, sem prejudicar leitura e acessibilidade.

## Cadastro

### Objetivo

Criar uma conta na plataforma.

### Elementos

- cadastro por e-mail;
- senha;
- possibilidade de Google [ADIADO];
- confirmação de idade mínima (18 anos no teste, `MIN_AGE`);
- termos de uso;
- política de privacidade;
- link para login;
- etapa opcional para conectar o Last.fm por autorização (o vínculo também pode ser feito depois, no Dashboard);
- etapa "Seu perfil" (27/11/2026): nome, @ e foto, sugeridos pelo Last.fm quando conectado; depois dela, o Dashboard.

### Estados

- vazio;
- senha fraca;
- e-mail inválido ou já cadastrado;
- idade mínima não atingida;
- carregamento;
- confirmação de e-mail;
- sucesso;
- erro de conexão.

## Login

### Objetivo

Permitir a entrada de um usuário existente.

### Elementos

- e-mail;
- senha;
- mostrar ou ocultar senha;
- recuperação de senha;
- login social, se implementado;
- link para cadastro.

### Estados

- vazio;
- credenciais incorretas;
- usuário não encontrado;
- carregamento;
- sucesso;
- erro de conexão.

## Dashboard

### Objetivo

Ser o ponto de entrada após o login, reunindo grupos e resumos semanais.

### Elementos

- grupo selecionado;
- resumo da semana;
- estatísticas principais;
- acesso ao chart completo;
- lista de grupos do usuário, com indicação de grupos em rascunho;
- conexão com o Last.fm, quando ainda não feita;
- ação para criar grupo;
- ação para entrar em grupo.

### Interações

- Selecionar um grupo altera o resumo principal.
- Um card de ranking abre o grupo ou a categoria correspondente.
- Criar grupo abre modal ou fluxo dedicado.
- Entrar em grupo abre campo para código ou convite.
- Se o usuário atingiu o limite de grupos, o sistema explica o limite.

## Criação e entrada em grupo

### Criar grupo

- nome;
- identificador ou slug, se necessário;
- data inicial do grupo (o sistema mostra o ajuste para a sexta-feira mais próxima);
- tamanho do chart (10, 15 ou 25 itens);
- política de entrada de membros (definida na criação, sem alteração depois do início);
- confirmação;
- convite de membros (código, link ou notificação interna).

O grupo nasce **em rascunho**, sem membros. O administrador convida as pessoas e, quando todas tiverem entrado, usa a ação **Iniciar grupo**, que congela as semanas fechadas. Antes disso, cada entrada recalcula o chart de rascunho.

### Entrar em grupo

- código ou link;
- prévia do grupo;
- aviso de que a entrada pode afetar o chart;
- aviso, quando o grupo já foi iniciado, de que a pessoa passa a contar a partir da próxima semana;
- confirmação;
- tratamento para convite expirado ou inválido;
- tratamento para grupo com entradas fechadas ou lotado (limite de membros).

## Grupo

### Objetivo

Concentrar o chart coletivo e as funções sociais do grupo.

### Abas

- Chart;
- Feed;
- Conquistas;
- Membros;
- Configuração.

### Chart

- semana atual (aparece só depois de fechada);
- setas de semana e calendário no "Histórico": calendário comum, de domingo a sábado; clicar num dia abre a semana do chart que o contém, e os 7 dias dela (sexta a quinta) ficam destacados, atravessando duas linhas (decidido em 26/11/2026, no lugar das linhas de sexta a quinta);
- coluna à direita do ranking reservada para as estatísticas que entram depois da Fase 1 (Mix de gêneros, Match do grupo, Maiores ouvintes, Exportar), só no desktop;
- categorias: artistas, músicas e álbuns;
- busca;
- filtros de movimento;
- filtro de informações (mostrar ou ocultar plays, pontos e outros dados no card);
- etiquetas dos filtros ativos, removíveis, e opção de limpar tudo;
- compartilhamento;
- explicação de siglas e cálculos;
- ranking com 10, 15 ou 25 itens, conforme o tamanho escolhido para o grupo;
- estatísticas da semana;
- expansão de cada item;
- Chart Run;
- ouvintes que contribuíram (só quem tem o item no top 25);
- última sincronização visível e estado de sincronização em andamento;
- aviso de "nenhum dado" quando não houver histórico;
- comentários e reações, conforme prioridade.
- membro sem dados na semana não conta (0 pontos), sem aviso

### Interações do Chart

- Trocar categoria atualiza a lista.
- Trocar semana atualiza ranking, indicadores e período.
- Buscar filtra itens da categoria.
- Filtros de movimento exibem estreias, subidas, quedas, reentradas ou estáveis.
- O filtro de informações altera quais dados aparecem em cada card.
- Cada filtro ativo aparece como etiqueta que pode ser removida.
- Abrir um item revela informações adicionais.
- Abrir Chart Run mostra o histórico de posições.
- Ajuda explica estatísticas, siglas e cálculo.
- Compartilhar gera um link ou imagem, conforme implementação.
- Não há botão manual de atualização do grupo: o chart é calculado a partir dos rankings já sincronizados.

### Feed

- atividades recentes;
- comentários;
- reações;
- eventos importantes do grupo.

### Conquistas

- conquistas coletivas;
- conquistas individuais relacionadas ao grupo;
- progresso e desbloqueios.

### Membros

- lista de integrantes;
- perfil resumido;
- plays da semana;
- indicação de quem entrou depois do início e passa a contar a partir da próxima semana;
- estado de sincronização de cada membro (por exemplo, "sincronizando histórico");
- convite;
- ações administrativas.

### Configuração

- nome e identidade do grupo;
- interruptor para fechar ou abrir novas entradas;
- política do grupo (somente leitura depois que o grupo é iniciado);
- ação **Iniciar grupo**, enquanto estiver em rascunho;
- permissões;
- privacidade (na v1, todos os grupos são privados);
- gestão de membros;
- transferência de administração;
- exclusão (com confirmação forte e aviso aos membros) ou saída.

## Perfil pessoal

### Objetivo

Mostrar os dados do próprio usuário sem misturar dados pessoais e coletivos.

### Elementos

- identidade e bio, se houver;
- resumo semanal;
- charts pessoais (sincronizados automaticamente);
- conquistas;
- grupos;
- privacidade;
- conexão com Last.fm (conectar por autorização, desconectar e reconectar);
- última sincronização e botão "Tentar novamente" em caso de falha.

### Decidido em 26/11/2026 (Parte A)

- Rota `/perfil`, aberta pelo menu do avatar no cabeçalho (Perfil e Sair).
- Abas: Charts, Conquistas ("em breve"), Amigos ("em breve") e Configuração.
- Cabeçalho: membro desde, nome, @usuário, Plays/Semana, Grupos, "Editar perfil" (leva à Configuração) e Compartilhar (desabilitado).
- Resumo semanal: Top 1 artista, música e álbum da última semana fechada, com "Esconder resumo semanal". Escondido, vira o botão compacto "Mostrar resumo" ao lado de "Semana #N"; aberto ou fechado fica lembrado no navegador (decidido em 28/11/2026).
- Chart pessoal: o ranking semanal da pessoa (até 25 itens), com semanas, categorias, busca, filtros e Chart Run. Mostra Plays, Pico e Semanas; **sem Pontos**.
- Configuração: Last.fm (conectar, desconectar, reconectar, última sincronização, "Tentar novamente"), editar nome e @usuário, excluir conta (confirmação forte e aviso de 30 dias).
- Amigos: "Encontrar amigos" (busca pelo @ completo), pedidos recebidos (Aceitar/Recusar), lista de amigos ("Amigo desde", "Visitar"; avatar e nome também abrem o perfil), sugestões "Dos seus grupos" e pedidos enviados (Cancelar).
- Configuração (como no Figma): Informações com "Editar" por campo (nome, @, e-mail simulado), Privacidade (explica o que os outros veem; opções na Fase 3), Last.fm, Personalização ("Em breve") e Zona de perigo ("Apagar este perfil").
- Menu do avatar: Exibir perfil, Configurações, Suporte e Sair.
- Fora desta etapa (estão no Figma): Últimas conquistas, Exportar e Compartilhar.

## Perfil visitado

### Elementos planejados

- top 5 de artistas, músicas e álbuns;
- grupos em comum;
- Match entre amigos (Match Mode);
- conquistas recentes.

Tudo deve respeitar as configurações de privacidade do usuário visitado. Essas opções entram na Fase 3.

### Decidido em 26/11/2026 (Parte A)

- Rota `/perfil/@usuario`; o próprio usuário é levado para `/perfil`.
- Quem divide um grupo ativo ou é amigo vê o perfil completo; os demais veem só nome, @ e "Adicionar amigo".
- Topo: membro desde, nome, @, Plays/Semana, Grupos e o botão de amizade (Adicionar amigo, Pedido enviado, Aceitar pedido ou Amigos).
- Top 5 de artistas, músicas e álbuns da última semana com dados (o #1 em destaque com a capa).
- Lateral: Últimas conquistas (reservado), Seus grupos em comum, Convidar para um grupo (copia o link de convite de um dos seus grupos com entradas abertas) e Match com você.
- Match com você: regra de regras-do-univer25 › Match entre amigos, na última semana fechada em que as duas pessoas têm dados. "Comparar com amigo" fica para a Fase 3. A frase abaixo do número segue as faixas de regras-do-univer25 › Match.

## Suporte

Parte A (27/11/2026): `/suporte` com o FAQ do Figma, respondido a partir das regras decididas. Fase 3, lote D (28/11/2026): aba Tutoriais com 6 guias em passos (acordeão, como o FAQ). Abrir ticket continua "em breve" (Discord, no futuro).


- FAQ;
- guias de uso;
- explicação da mecânica;
- solução de problemas de sincronização;
- abertura de suporte, se houver canal definido.

## Estados globais

O sistema precisa ter referências visuais para:

- carregamento;
- sucesso;
- erro;
- aviso;
- confirmação de ação destrutiva;
- imagem ausente ou quebrada;
- estado vazio;
- falta de dados do Last.fm;
- sincronização em andamento;
- falha na sincronização, com nova tentativa;
- grupo em rascunho;
- limite de grupos ou de membros atingido;
- semana em fechamento;
- entradas fechadas.
