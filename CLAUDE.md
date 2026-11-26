# UNIVER25

## Objetivo

Criar uma nova implementação do UNIVER25 baseada no redesign do Figma e na pesquisa realizada para o redesign.

## Fontes de verdade

- O protótipo e o style guide do Figma definem a referência visual.
- `docs/visao-do-univer25.md` descreve o produto e a sensação desejada.
- `docs/pesquisa-do-redesign.md` registra os achados e decisões de pesquisa.
- `docs/regras-do-univer25.md` registra a mecânica, as decisões aprovadas e as pendências.
- `docs/mapa-de-telas.md` registra rotas, telas e interações.
- `docs/prioridades.md` define o escopo por fases.
- `docs/passagem.md` registra o que já existe, onde está e o próximo passo. Ler no início de cada sessão e atualizar ao final de cada etapa.
- O site e o código antigos são referências, não fontes automáticas de novas regras.

## Legenda das regras

- **Decidido:** regra aprovada. Pode ser implementada.
- `[DECIDIR]`: decisão em aberto. Não implementar sem perguntar.
- **Adiado:** fica para outra fase. Não implementar agora.

## Regras de trabalho

- Não inventar regras de pontuação, semanas ou permissões.
- Não substituir Last.fm na primeira versão.
- Não implementar decisões marcadas como `[DECIDIR]` sem perguntar.
- Quando uma decisão for tomada, atualizar o documento correspondente em vez de criar um arquivo novo.
- Fazer o visual fiel ao Figma, usando capturas e style guide como referência.
- Criar componentes reutilizáveis.
- Usar dados fictícios tipados antes das integrações reais.
- Separar dados, regras de negócio e apresentação.
- Não espalhar dados fixos diretamente nos componentes.
- Criar estados de carregamento, vazio, erro, sucesso, aviso e imagem ausente.
- Garantir responsividade em desktop e celular.
- Não implementar o sistema inteiro em uma única alteração sem apresentar um plano.
- Antes de uma mudança grande, listar objetivo, arquivos afetados e riscos.
- Depois de cada etapa, informar arquivos alterados, testes executados e pendências.
- Se uma regra estiver ambígua, registrar a dúvida em vez de escolher silenciosamente.
- Não afirmar que testes passaram sem encontrar os arquivos ou resultados no projeto.

## Ordem recomendada

1. analisar documentação e protótipo;
2. criar design system e arquitetura;
3. implementar telas com dados fictícios tipados;
4. validar interações e responsividade;
5. implementar o motor do chart com testes, substituindo o resultado provisório dos dados fictícios;
6. fazer o teste pequeno com o Last.fm;
7. definir o modelo de dados e conectar o Supabase;
8. conectar o Last.fm e processar os charts reais;
9. recursos sociais;
10. revisar segurança, privacidade e acessibilidade.
