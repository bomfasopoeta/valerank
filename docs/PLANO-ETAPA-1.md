# Plano da etapa 1 — ValeRANK

> Documento de planejamento. Nenhum código de produção foi escrito ainda.
> Fonte da verdade: `PROMPT_ValeRANK.md`. Estado: `PROGRESSO.md`.
> Regra vigente desde 08/12/2026: a chave principal é explícita (8 ou 16 lados) e o organizador escolhe **direta**, **pré-fase** ou **repescagem**. As seções que descrevem P = maior potência de 2 ≤ N estão superadas; vale o `PROGRESSO.md`.

## 1. Resumo da entrega

A etapa 1 entrega o plano completo para aprovação:

1. Arquitetura do front-end sem build, publicado no GitHub Pages em `/valerank/`.
2. Modelo de dados do Supabase, com RLS, permissões e funções.
3. Mapa de telas e rotas por hash.
4. Especificação do motor de pontuação, do chaveamento e do registro de edição.
5. Plano do importador de histórico (três tipos de texto + blocos mistos).
6. Plano de testes, publicação, backup e operação.
7. Dúvidas de negócio com sugestão para cada uma.
8. Dados que faltam para começar.

Nada será enviado ao GitHub sem o "ok" de Arthur.

## 2. Arquitetura do front-end

### 2.1 Decisões

- **Sem build:** HTML, CSS e JavaScript ES Modules publicados como estão.
- **Roteamento por hash:** `#/...`, para não haver 404 no GitHub Pages.
- **Caminhos relativos:** o site fica em `https://bomfasopoeta.github.io/valerank/`.
- **Supabase JS por CDN**, com versão exata fixada (a versão será conferida na documentação oficial na etapa 2).
- **Cálculo no cliente:** pontos, ranking, desempate, chaveamento e parser são funções puras em `js/core/`, testáveis com `node --test`.
- **Banco como autoridade:** RLS e funções RPC validam permissões e regras críticas; esconder botão não é segurança.
- **Sem framework:** DOM direto com funções pequenas de renderização e `textContent` para dados de usuário.

### 2.2 Estrutura de pastas prevista

```
/
  AGENTS.md
  PROGRESSO.md
  PROMPT_ValeRANK.md
  README.md
  index.html
  css/
    tokens.css
    base.css
    componentes.css
    telas.css
  js/
    config.js              # URL e chave publicável do Supabase
    app.js                 # inicialização, sessão, rotas
    supabase.js            # cliente Supabase (CDN, versão fixa)
    router.js              # rotas por hash e guards
    auth.js                # login, cadastro, senha, sessão
    estado.js              # sessão, usuário, papel, cache simples
    api/                   # leitura/escrita por entidade
      batalhas.js
      temporadas.js
      mcs.js
      edicoes.js
      ajustes.js
      importacoes.js
      admin.js
    core/                  # funções puras, sem DOM e sem rede
      texto.js             # normalização, acentos, nomes
      datas.js
      pontuacao.js
      desempate.js
      chaveamento.js
      ranking.js
      validacao.js
    parser/
      blocos.js
      anual.js
      temporada.js
      titulos.js
      nomes.js
      conferencia.js
      index.js
    ui/
      componentes.js       # botão, campo, modal, toast, abas, tabela
      estados.js           # carregando, vazio, erro
      formatadores.js
    telas/
      inicio.js
      entrar.js
      cadastro.js
      aguardando.js
      senha.js
      batalha-publica.js
      mc-detalhe.js
      painel.js
      batalha-painel.js
      nova-edicao.js
      edicoes.js
      temporadas.js
      mcs.js
      regras.js
      equipe.js
      importar.js
      exportar.js
      admin.js
  sql/
    01_utilidades.sql
    02_perfis_papeis.sql
    03_batalhas_equipe.sql
    04_regras_temporadas.sql
    05_mcs.sql
    06_edicoes_confrontos.sql
    07_ajustes_rankings_importados.sql
    08_titulos_historicos.sql
    09_importacoes.sql
    10_rpcs.sql
    11_views_publicas.sql
    12_seed_demo.sql
    99_admin_inicial.sql
    99_senha_provisoria.sql
    README.md
  tests/
    pontuacao.test.js
    desempate.test.js
    chaveamento.test.js
    ranking.test.js
    parser-anual.test.js
    parser-temporada.test.js
    parser-titulos.test.js
    parser-blocos.test.js
    nomes.test.js
    fixtures/              # textos fictícios ou anonimizados
    permissoes/            # testes de RLS com contas fictícias
  docs/
    PLANO-ETAPA-1.md
    BATALHAS-FICTICIAS.md
    GUIA-ORGANIZADOR.md    # etapa 9
    OPERACAO.md            # backup, restauração, pausa do Supabase
```

### 2.3 Módulos e responsabilidades

- `config.js`: só a URL e a chave publicável. Nada secreto.
- `supabase.js`: cria o cliente uma vez; exporta `supabase`.
- `router.js`: tabela de rotas, parâmetros, guards (`exigirLogin`, `exigirOrganizador`, `exigirAdmin`), renderização e limpeza de listeners.
- `auth.js`: `entrar`, `cadastrar`, `sair`, `trocarSenha`, `sessaoAtual`, `perfilAtual`.
- `api/*`: funções pequenas que montam consultas e chamam RPCs; sem lógica de negócio pesada.
- `core/*`: funções puras, sem `window`, sem `fetch`, sem DOM; entram nos testes.
- `parser/*`: funções puras que recebem texto e devolvem blocos, linhas, avisos e sugestões.
- `ui/*`: componentes reutilizáveis e estados de tela.
- `telas/*`: uma tela por módulo, com `render(container, params)`.

### 2.4 Sessão e papéis no front-end

O front-end consulta o papel em `perfis` e as permissões por batalha em `batalha_coorganizadores`/`batalhas.responsavel_id`. O front-end nunca decide sozinho: as mesmas regras existem no banco. Se a consulta falhar, a tela mostra erro e não libera ação.

## 3. Rotas e telas

### 3.1 Rotas públicas

| Rota | Tela |
|---|---|
| `#/` | Inicial: explicação curta, busca, "Entrar", "Entrar como público" |
| `#/buscar?q=` | Resultado da busca por nome ou cidade (sem acentos) |
| `#/batalha/:slug` | Página pública, aba Ranking por padrão |
| `#/batalha/:slug?aba=ranking&temporada=:id` | Ranking de uma temporada |
| `#/batalha/:slug?aba=ranking&periodo=anual` | Ranking anual calculado (soma das temporadas do sistema) |
| `#/batalha/:slug?aba=edicoes` | Lista de edições publicadas |
| `#/batalha/:slug?aba=edicoes&edicao=:numero` | Chaveamento de uma edição |
| `#/batalha/:slug?aba=campeoes` | Campeões e títulos históricos |
| `#/batalha/:slug?aba=historico` | Histórico anual importado |
| `#/batalha/:slug/mc/:mcId?temporada=:id` | Detalhe do MC no ranking |
| `#/entrar` | Login |
| `#/cadastro` | Cadastro (nome, e-mail, senha, batalha pretendida) |
| `#/senha` | Senha esquecida: orientação e link de contato |
| `#/aguardando` | Conta pendente de liberação |
| `#/trocar-senha` | Troca de senha do usuário logado |

### 3.2 Rotas do organizador

| Rota | Tela |
|---|---|
| `#/painel` | Minhas batalhas (responsável ou co-organizador) |
| `#/painel/nova-batalha` | Criar batalha (organizador vira responsável) |
| `#/painel/batalha/:id` | Visão geral da batalha com atalhos |
| `#/painel/batalha/:id/nova-edicao` | Assistente de edição (destaque) |
| `#/painel/batalha/:id/edicoes` | Edições e rascunhos |
| `#/painel/batalha/:id/temporadas` | Temporadas |
| `#/painel/batalha/:id/mcs` | MCs, apelidos e união de duplicados |
| `#/painel/batalha/:id/regras` | Regras de pontuação |
| `#/painel/batalha/:id/equipe` | Co-organizadores e responsabilidade |
| `#/painel/batalha/:id/importar` | Importar histórico |
| `#/painel/batalha/:id/exportar` | Exportar dados da batalha |

### 3.3 Rotas do administrador

| Rota | Tela |
|---|---|
| `#/admin` | Pendentes |
| `#/admin/usuarios` | Usuários e papéis |
| `#/admin/batalhas` | Todas as batalhas, desativar, excluir/restaurar |
| `#/admin/backup` | Backup geral e restauração |

### 3.4 Comportamento das telas principais

**Inicial**
- Texto curto: o que é o ValeRANK, para quem serve, o que dá para consultar.
- Busca por nome da batalha ou cidade, ignorando acentos e caixa.
- Botões "Entrar" e "Entrar como público" (o segundo leva à busca sem cadastro).
- Lista de batalhas ativas em destaque ou resultados da busca.

**Página pública da batalha**
- Cabeçalho com nome, cidade, descrição, seletor de temporada e botão de compartilhar.
- Abas: Ranking, Edições, Campeões, Histórico anual.
- Ranking: seletor com as temporadas e a opção **"Anual (calculado)"**; posição, MC, pontos, twolalas; títulos, vices e participações em detalhe expansível. Ajustes aparecem como linha "Ajuste" no detalhe do MC, com valor e sem motivo. No anual, aviso de que o histórico importado não soma.
- Edições: cartões/lista por número e data, com campeão e link para o chaveamento.
- Chaveamento: no computador, colunas por fase; no celular, fases empilhadas em acordeão, sem rolagem horizontal.
- Campeões: títulos históricos por ano, com etiquetas, marca de edição especial e totais calculados; eventos sem número destacados.
- Histórico anual: anos do mais recente ao mais antigo, uma lista por métrica, com "Top 3" quando for parcial e observações do ano.
- Botão **Copiar ranking** em todas as abas de ranking.

**Detalhe do MC**
- Nome, apelidos e temporada selecionada.
- Total de pontos, twolalas, títulos, vices e participações.
- De onde veio cada ponto: edições (fase, confrontos vencidos, twolalas, bônus) e ajustes (valor; motivo oculto).
- Sem painel do MC; é só leitura.

**Painel do organizador**
- "Minhas batalhas" com papel em cada uma (responsável/co-organizador).
- Dentro da batalha, atalhos na ordem do uso: Nova edição, Edições e rascunhos, Temporadas, MCs, Regras, Equipe, Importar histórico, Exportar dados.
- Nova edição é o botão visualmente mais forte.

**Painel do administrador**
- Pendentes com nome, e-mail, batalha pretendida, data e ações aprovar/recusar.
- Usuários com papel, batalhas em que é responsável e ação de revogar.
- Batalhas com responsável, situação (ativa/inativa/excluída) e ações.
- Backup geral com exportação JSON e restauração com prévia e confirmação.

### 3.5 Estados obrigatórios

Toda tela que busca dados tem:
- carregando (esqueleto ou texto);
- vazio (o que fazer em seguida);
- erro (mensagem clara + botão tentar de novo);
- sem conexão (aviso e, no assistente de edição, indicação do rascunho local).

Nenhuma informação depende só de cor: posição, status e alertas usam texto e/ou ícone.

## 4. Modelo de dados

### 4.1 Princípios

- IDs `uuid` gerados no banco (`gen_random_uuid()`).
- Datas de calendário (`date`) para edições; carimbos (`timestamptz`) para criação/alteração, exibidos em America/Sao_Paulo.
- Toda tabela de domínio tem `criado_por`, `criado_em`, `atualizado_por`, `atualizado_em`.
- `batalha_id` é repetido nas tabelas filhas para simplificar RLS, índices e consultas; triggers garantem que o valor é o mesmo do pai.
- Exclusão de batalha é lógica (`excluida_em`), com restauração pelo administrador.
- Edição publicada pode ser editada com confirmação; o ranking é sempre calculado a partir dos registros, nunca de um total editável.
- Toda alteração crítica gera registro em `auditoria`.

### 4.2 Tabelas

**`perfis`** — espelho de `auth.users`, criado por trigger.
- `id` (PK = `auth.users.id`), `nome`, `email`, `batalha_pretendida`, `papel` (`pendente`, `publico`, `organizador`, `admin`), `criado_em`, `atualizado_em`.
- `email` só é visível para o próprio usuário e para o administrador.
- `papel` não pode ser alterado pelo próprio usuário; só por RPC de administrador ou script SQL.

**`batalhas`**
- `id`, `slug` único, `nome`, `cidade`, `descricao`, `responsavel_id`, `ativa`, `excluida_em`, `demo`, carimbos.
- `responsavel_id` é a fonte da verdade do responsável.
- `slug` nasce do nome e fica estável; mudança é permitida com aviso de que links antigos quebram.

**`batalha_coorganizadores`**
- `batalha_id`, `usuario_id`, `criado_por`, `criado_em`; PK composta.
- Só entra quem já é organizador liberado; o responsável não entra como co-organizador.
- Adição/remoção só por RPC, com e-mail exato, sem listar usuários.

**`regras`** — uma linha por batalha (regras atuais).
- `modo_pontuacao`: `colocacao` ou `acumulado`.
- `bonus_participacao` (padrão 0), `formato_padrao` (`1x1`, `dupla`, `trio`, `quarteto`, `quinteto`, `outro`), `tamanho_lado` (1 a 5, ou livre em `outro`), `rounds_padrao` (3 ou 5).
- `ponto_twolala` (padrão 1; aceita 0).
- `wo_vencedor_pontos` e `wo_ausente_pontos` (nulos até o organizador escolher; obrigatórios para publicar).
- `wo_como_twolala` (padrão não; nunca em 5 rounds).
- Pontos, twolala e título são **cheios para cada integrante** do lado; não há divisão na primeira versão.
- `ordem_desempate` (padrão `pontos, twolalas, titulos, vices`; participações é opcional).
- `atualizado_por`, `atualizado_em`.

**`regras_fases`** — valores por fase da batalha.
- `batalha_id`, `chave`, `nome`, `pontos`, `ordem`; PK (`batalha_id`, `chave`).
- Permite fases extras (16 avos, repescagem etc.) e nomes livres.
- O assistente exige que as fases usadas no chaveamento tenham valor.

**`temporadas`**
- `id`, `batalha_id`, `nome`, `numero`, `aberta`, `inicio`, `fim`, `origem` (`sistema` ou `importada`), carimbos.
- Índice único parcial garante no máximo uma aberta por batalha.
- Encerrada só é corrigida se reaberta; fechar com rascunho pendente é bloqueado (resposta de Arthur).

**`mcs`**
- `id`, `batalha_id`, `nome`, `nome_normalizado`, `apelidos`, `usuario_id` (nulo, para o futuro), `ativo`, carimbos.
- Único (`batalha_id`, `nome_normalizado`) para evitar duplicata acidental; o sistema sugere nomes parecidos e nunca une sozinho.
- `usuario_id` prepara o futuro vínculo com usuário sem criar o painel do MC agora.

**`edicoes`**
- `id`, `batalha_id`, `temporada_id`, `numero`, `data`, `formato`, `tamanho_lado`, `lados_por_confronto` (2 ou 3), `rounds`, `pre_fase`.
- `conta_pontos` (padrão verdadeiro): se falso, a edição é publicada como registro e não soma pontos; twolalas, título, vice e participação contam normalmente.
- `especial`, `especial_nome`, `especial_efeito` (`multiplicador`, `bonus`, `tabela`), `especial_multiplicador`, `especial_bonus`, `especial_tabela`, `especial_afeta_twolala`.
- `mvp_mc_id` (opcional): menção honrosa da edição, sem ponto.
- `status` (`rascunho`, `publicada`), `regras_snapshot` (JSONB com regras e fases usadas), `versao` (bloqueio otimista), `publicada_em`, `publicada_por`, carimbos.
- Único (`batalha_id`, `numero`).
- `temporada_id` obrigatório: só há edição dentro de temporada.

**`edicao_fases`**
- `id`, `edicao_id`, `batalha_id`, `chave`, `nome`, `ordem`, `pontos`, `tipo` (`pre`, `principal`, `terceiro`, `livre`).
- Cópia das fases da regra ou da tabela especial da edição.

**`edicao_lados`**
- `id`, `edicao_id`, `batalha_id`, `nome` (opcional), `ordem`.
- Um lado é um MC, dupla, trio, quarteto, quinteto ou formato livre.

**`edicao_lado_mcs`**
- `edicao_id`, `lado_id`, `mc_id`, `batalha_id`; PK (`lado_id`, `mc_id`), único (`edicao_id`, `mc_id`).
- Garante que o mesmo MC não aparece em dois lados da mesma edição.

**`confrontos`**
- `id`, `edicao_id`, `batalha_id`, `fase_id`, `ordem`.
- Até três lados: `lado_1_id`, `lado_2_id`, `lado_3_id`.
- `rounds` (3 ou 5), `placar_1`, `placar_2`, `placar_3`, `vencedor_id`.
- `wo`, `wo_ausente_id`, `twolala` (calculado para 2 lados; manual em 3 lados).
- `status` (`pendente`, `concluido`).
- Links de avanço: `proximo_confronto_id` + `proximo_vencedor_vaga`; `proximo_perdedor_confronto_id` + `proximo_perdedor_vaga` para disputa de 3º lugar.
- Restrições: vencedor e ausente entre os lados; concluído exige vencedor; placar válido para 2 lados; sem lado repetido.

**`ajustes`**
- `id`, `batalha_id`, `temporada_id`, `mc_id`, `valor` (positivo ou negativo), `motivo`, `autor_id`, `criado_em`, `atualizado_em`.
- O público vê `valor`; `motivo` e `autor_id` só para a equipe, por view pública.

**`rankings_importados`**
- `id`, `batalha_id`, `escopo` (`anual` ou `temporada`), `ano`, `temporada_id`, `importacao_id`, `observacoes`, carimbos.
- Único por (`batalha_id`, `ano`) no escopo anual e por `temporada_id` no escopo temporada.
- Nunca soma no ranking calculado.

**`ranking_listas`**
- `id`, `ranking_id`, `batalha_id`, `metrica` (`pontos`, `twolalas`, `titulos`), `completa` (verdadeiro = lista completa; falso = Top 3/pódio), `ordem`.

**`ranking_itens`**
- `id`, `lista_id`, `batalha_id`, `posicao`, `posicao_derivada`, `mc_id` (nulo se texto livre), `nome_texto`, `valor`, `ordem`.
- Mantém a ordem e as posições do texto; não recalcula nem reordena.

**`titulos_historicos`**
- `id`, `batalha_id`, `numero` (nulo em evento sem número), `ano`, `data` (opcional), `temporada_id` (opcional), `nome_evento`, `etiqueta`, `especial`, `cancelada`, `importacao_id`, `texto_original`, carimbos.
- Não gera pontos; conta como título e entra no desempate só da temporada vinculada.
- Número repetido é permitido e alertado.

**`titulo_mcs`**
- `titulo_id`, `mc_id`; PK composta. Um título pode ter vários campeões.

**`importacoes`**
- `id`, `batalha_id`, `tipo` (`anual`, `temporada`, `titulos`, `misto`), `texto_original`, `texto_hash`, `status` (`concluida`, `desfeita`), `resultado` (JSONB), `backup` (JSONB para desfazer), `criado_por`, `criado_em`, `desfeita_em`, `desfeita_por`.
- Guarda o texto original, detecta repetição pelo hash e permite desfazer.

**`auditoria`**
- `id`, `batalha_id` (nulo quando global), `tabela`, `registro_id`, `acao`, `dados_antes`, `dados_depois`, `usuario_id`, `criado_em`.
- Preenchida por triggers nas tabelas críticas e pelas RPCs.

### 4.3 Relacionamentos principais

```
auth.users 1—1 perfis
perfis 1—N batalhas (responsavel_id)
perfis N—N batalhas (batalha_coorganizadores)
batalhas 1—1 regras
batalhas 1—N regras_fases
batalhas 1—N temporadas
batalhas 1—N mcs
batalhas 1—N edicoes
temporadas 1—N edicoes
edicoes 1—N edicao_fases
edicoes 1—N edicao_lados
edicao_lados N—N mcs (edicao_lado_mcs)
edicoes 1—N confrontos
confrontos N—1 edicao_fases
confrontos 1—N confrontos (links de avanço)
temporadas 1—N ajustes
batalhas 1—N rankings_importados
rankings_importados 1—N ranking_listas
ranking_listas 1—N ranking_itens
batalhas 1—N titulos_historicos
titulos_historicos N—N mcs (titulo_mcs)
batalhas 1—N importacoes
```

### 4.4 RLS e permissões (resumo)

Funções auxiliares no schema `private`, com `security definer` e `search_path = ''`:
- `private.eh_admin()`
- `private.eh_organizador()`
- `private.eh_responsavel(batalha_id)`
- `private.eh_coorganizador(batalha_id)`
- `private.pode_gerir(batalha_id)` = responsável ou co-organizador ou admin
- `private.pode_ver_batalha(batalha_id)` = ativa/não excluída ou membro/admin

| Tabela | Público/anon | Pendente | Equipe da batalha | Administrador |
|---|---|---|---|---|
| `perfis` | nada | só o próprio | só o próprio (nome via view) | tudo |
| `batalhas` | ativas e não excluídas | idem | idem + as suas, inclusive inativas | tudo |
| `batalha_coorganizadores` | nada | nada | nomes da própria equipe | tudo |
| `regras` / `regras_fases` | nada (regras não são públicas) | nada | leitura/escrita da própria batalha | tudo |
| `temporadas` | leitura das temporadas de batalha visível | idem | leitura/escrita | tudo |
| `mcs` | leitura dos que aparecem em edição publicada ou título | idem | leitura/escrita | tudo |
| `edicoes` | só `publicada` | idem | todas (rascunhos inclusive) | tudo |
| `edicao_*` / `confrontos` | só de edição publicada | idem | todas | tudo |
| `ajustes` | só `valor` por view | idem | tudo, inclusive motivo | tudo |
| `rankings_importados` / listas / itens | leitura | idem | leitura/escrita | tudo |
| `titulos_historicos` / `titulo_mcs` | leitura | idem | leitura/escrita | tudo |
| `importacoes` | nada | nada | leitura/escrita da própria batalha | tudo |
| `auditoria` | nada | nada | nada (consulta por RPC, se necessário) | tudo |

Regras adicionais:
- `anon` só recebe `GRANT SELECT` no que é público; nunca `INSERT/UPDATE/DELETE`.
- `authenticated` recebe grants de coluna quando necessário (ex.: `perfis.nome`), e RPCs para operações sensíveis.
- Toda tabela nova criada em `sql/` inclui `GRANT` explícito, `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` e políticas.
- O papel do usuário nunca vem de `user_metadata`.
- `service_role` não é usada no front-end nem em funções do projeto.

### 4.5 RPCs previstas

**Batalha e equipe**
- `criar_batalha(nome, cidade, descricao, slug)` — organizador/admin; cria batalha, regras iniciais e uma temporada 1 aberta (a confirmar).
- `atualizar_batalha(...)` — responsável/admin; campos de texto e slug.
- `transferir_responsabilidade(batalha_id, email)` — responsável/admin.
- `adicionar_coorganizador(batalha_id, email)` / `remover_coorganizador(...)` — responsável/admin.
- `desativar_batalha(batalha_id, ativa)` — admin.
- `excluir_batalha(batalha_id, nome_confirmado)` / `restaurar_batalha(batalha_id)` — responsável/admin e admin.

**Edição**
- `salvar_edicao(edicao_id, versao, payload JSONB)` — grava o rascunho inteiro em transação, valida e incrementa a versão.
- `publicar_edicao(edicao_id, versao)` — trava a linha, valida e publica uma única vez; segunda chamada não duplica.
- `excluir_edicao(edicao_id, confirmacao)` — confirma e audita.
- `prever_recalculo(edicao_id)` / `aplicar_recalculo(edicao_id, novas_regras)` — mostra antes/depois e aplica com confirmação.

**MCs**
- `unir_mcs(mc_principal_id, mc_duplicado_id)` — bloqueia se os dois participaram da mesma edição em lados diferentes; move participações, títulos e ajustes; audita.

**Importação**
- `aplicar_importacao(batalha_id, tipo, texto_original, payload_confirmado JSONB)` — grava tudo em transação.
- `desfazer_importacao(importacao_id)` — restaura o backup anterior.

**Administração**
- `aprovar_organizador(usuario_id)`, `recusar_organizador(usuario_id)`, `revogar_organizador(usuario_id)`.
- `promover_admin(usuario_id)` / `remover_admin(usuario_id)` — só admin, com proteção para não ficar sem administrador.
- `exportar_batalha(batalha_id)` / `exportar_tudo()` — JSON.
- `restaurar_backup(payload JSONB)` — admin, com prévia e confirmação (etapa 9).

### 4.6 Índices e restrições importantes

- `batalhas.slug` único.
- `temporadas` único parcial `(batalha_id) WHERE aberta`.
- `edicoes` único `(batalha_id, numero)`.
- `mcs` único `(batalha_id, nome_normalizado)`.
- `edicao_lado_mcs` único `(edicao_id, mc_id)`.
- `confrontos` único `(edicao_id, fase_id, ordem)`.
- `rankings_importados` únicos parciais por ano e por temporada.
- Índices de apoio em `batalha_id`, `temporada_id`, `edicao_id`, `mc_id`, `status`.
- Checks de tamanho: nome 80, cidade 80, descrição 2.000, motivo 500, etiqueta 80, texto importado 500.000 caracteres.
- Checks de valores: pontos >= 0, twolala >= 0, multiplicador > 0, rounds em (3,5), lados em (2,3), status válidos.

### 4.7 Views públicas

- `vw_batalhas_publicas`: batalhas ativas, não excluídas, com nome, cidade, descrição e slug.
- `vw_ajustes_publicos`: `id`, `batalha_id`, `temporada_id`, `mc_id`, `valor`, `criado_em` (sem motivo/autor).
- `vw_perfis_nomes`: `id`, `nome` (para a equipe; sem e-mail).
- `vw_titulos_publicos`: título + nomes dos campeões + ano + etiqueta + especial/cancelada.
- `vw_rankings_publicos`: ranking importado + listas + itens + nome do MC.
- As views são `security definer` controladas, com `GRANT SELECT` apenas nas colunas públicas; a lógica de acesso continua no banco.

### 4.8 Dados de demonstração

- `sql/12_seed_demo.sql` cria uma batalha fictícia (ex.: "Batalha Demonstração") com 8 MCs, uma temporada e uma edição publicada, marcada com `demo = true` (coluna em `batalhas`) e escondida da busca pública por padrão.
- Serve para os testes de tela e para Arthur ver o sistema funcionando sem misturar com dados reais.
- O seed pode ser removido por script, sem tocar em dados reais.

## 5. Motor de pontuação, desempate e chaveamento

### 5.1 Entradas do cálculo

O motor recebe apenas dados publicados:
- regras da edição (`regras_snapshot`), incluindo fases e valores;
- lados e MCs;
- confrontos concluídos, com vencedor, placar, WO e twolala;
- bônus de participação;
- efeito especial da edição;
- ajustes da temporada (valor, sem motivo);
- títulos históricos vinculados à temporada (só para desempate).

O ranking nunca lê um total gravado. Tudo é recalculado a partir desses registros.

### 5.2 Modo "colocação final"

1. Determinar a fase em que cada lado parou:
   - campeão: venceu a final (ou o último confronto do modo livre);
   - vice: perdeu a final;
   - semifinalistas: perderam a semifinal (os dois ficam com a mesma posição);
   - quartas, oitavas, pré-fase: idem, pela fase em que perderam;
   - quem não entrou em nenhum confronto não recebe pontos (mas conta participação).
2. Cada MC do lado recebe o valor da fase em que parou, uma única vez.
3. O ausente em WO recebe ou não os pontos da colocação em que parou, conforme `wo_ausente_pontos` (sem padrão; o organizador escolhe).
4. O vencedor de WO que depois perde recebe os pontos da fase em que efetivamente parou; o WO não muda a colocação final.
5. O bônus de participação é somado uma vez por MC, se configurado.
6. O efeito especial é aplicado sobre os pontos da fase (ver 5.5).

### 5.3 Modo "acumulado"

1. Para cada confronto vencido, o lado recebe o valor da fase daquele confronto.
2. Em WO, o vencedor recebe os pontos da fase somente se `wo_vencedor_pontos` for verdadeiro; se falso, a vitória conta para avançar e para twolala, mas vale 0 ponto naquele confronto.
3. Bye (classificação direta) não é confronto vencido: não soma pontos.
4. O ausente em WO não recebe pontos de colocação no modo acumulado.
5. O bônus de participação é somado uma vez por MC, se configurado.
6. O efeito especial é aplicado sobre os pontos dos confrontos (ver 5.5).

### 5.4 Twolala e WO

- Twolala automático: somente confronto de 2 lados, 3 rounds, placar 2x0, sem WO.
- Em 5 rounds nunca há twolala automático, mesmo que o placar comece 2x0; o placar válido é 3x0, 3x1 ou 3x2.
- Em confronto de 3 lados não há twolala automático; o organizador marca manualmente.
- WO como twolala: se a opção da batalha estiver ligada e o confronto for de 3 rounds, o WO conta como twolala; nunca em 5 rounds.
- O número de twolalas é sempre contado, mesmo quando `ponto_twolala = 0`.
- O twolala é atribuído a cada MC do lado vencedor, sempre cheio.
- Em ranking importado, os pontos do texto já incluem o twolala; o sistema guarda twolalas como informação extra e **nunca soma de novo**.

### 5.5 Edição especial e "somente registro"

Toda edição tem o interruptor **`conta_pontos`**:
- **Conta pontos (verdadeiro):** entra no ranking normalmente ou com um dos efeitos especiais abaixo.
- **Somente registro (falso):** a edição inteira aparece no histórico, inclusive a pré-fase e o chaveamento, mas **não soma pontos** no ranking. Twolalas, título, vice e participação continuam contando normalmente, e o campeão entra na galeria de títulos.

Se `conta_pontos` for verdadeiro e a edição for especial, três efeitos possíveis:
- **Multiplicador:** multiplica os pontos de fase da edição. Um interruptor separado decide se o multiplicador também vale para o ponto extra de twolala. A contagem de twolalas nunca é multiplicada.
- **Bônus:** valor fixo somado uma vez por MC participante.
- **Tabela própria:** a edição usa uma tabela de pontos por fase só dela; o restante das regras continua igual.

Exemplo da seção 7.3 com multiplicador 2 e twolala +1:
- só pontos multiplicados: A = 5×2 + 2 = 12;
- pontos e bônus de twolala multiplicados: A = (5+2)×2 = 14.

MVP é uma menção honrosa opcional da edição, guardada em `mvp_mc_id`, sem ponto e sem efeito no ranking.

### 5.6 Dupla, trio, quarteto e quinteto

- Cada integrante recebe os **pontos cheios** do lado. Exemplo: o lado venceu uma fase que vale 8; MC 1, MC 2 e MC 3 recebem 8 cada.
- Twolala e título também são cheios para cada integrante.
- Não há divisão de pontos na primeira versão.
- O ranking é sempre por MC, não por dupla; cada integrante aparece individualmente.
- Formatos previstos: 1x1, dupla, trio, quarteto, quinteto e "outro" com tamanho livre.

### 5.7 Desempate e posições

Ordem padrão: pontos, twolalas, títulos, vices. Participações pode entrar no fim, se o organizador quiser.

1. Ordenar por cada critério na ordem configurada, sempre do maior para o menor.
2. Se todos os critérios empatarem, os MCs dividem a posição.
3. Posição no estilo competição: 1º, 2º, 3º, 3º, 5º; quem empata no 3º faz o próximo ser 5º.
4. Títulos considerados no desempate da temporada: títulos de edições do sistema naquela temporada + títulos históricos vinculados à temporada. Títulos sem vínculo contam só na aba Campeões.
5. Vices: derrotas em final de edição do sistema na temporada.
6. Participações: edições publicadas da temporada em que o MC foi listado.
7. Ajustes somam apenas pontos; não alteram twolalas, títulos, vices nem participações.
8. Rankings importados não entram no cálculo nem no desempate.

### 5.8 Casos de teste obrigatórios (seção 7.3)

Com 8 MCs, 3 rounds, twolala +1, bônus 0:

| Fase | Confronto | Resultado |
|---|---|---|
| Quartas | A x B | A 2x0 |
| Quartas | C x D | C 2x1 |
| Quartas | E x F | E 2x0 |
| Quartas | G x H | H por WO (G ausente) |
| Semifinal | A x C | A 2x1 |
| Semifinal | E x H | E 2x0 |
| Final | A x E | A 2x0 |

**Colocação final** (campeão 5, vice 3, semi 2, quartas 1; ausente não recebe):
- A 7 (2 twolalas), E 5 (2), C 2, H 2, B 1, D 1, F 1, G 0.
- Posições: 1º, 2º, 3º, 3º, 5º, 5º, 5º, 8º.

**Acumulado** (vitória nas quartas 1, semi 2, final 3; vencedor por WO recebe):
- A 8, E 5, C 1, H 1, demais 0.

**Especial em dobro:**
- A 12 se o multiplicador não valer para o twolala;
- A 14 se valer.

Esses casos viram testes automatizados em `tests/pontuacao.test.js`, com os dois modos e as duas variações do multiplicador.

### 5.9 Chaveamento

**Fórmula padrão** (superada em 08/12/2026 — a regra vigente está no `PROGRESSO.md`)
- N = quantidade de lados (a partir de 2).
- P = maior potência de 2 menor ou igual a N.
- Pré-fase: N − P confrontos.
- Classificados diretos: 2P − N.
- Exemplos: N=8 → P=8, 0 confrontos de pré-fase e 8 diretos; N=11 → P=8, 3 confrontos de pré-fase e 5 diretos; N=17 → P=16, 1 confronto de pré-fase e 15 diretos; N=20 → P=16, 4 confrontos de pré-fase e 12 diretos.
- O sistema mostra a conta e o organizador pode mudar (inclusive desligar a pré-fase e montar manualmente).

**Montagem**
- Sorteio: embaralha os lados com `crypto.getRandomValues`, distribui os confrontos de pré-fase e os byes, e monta a chave principal.
- Manual: o organizador arrasta/escolhe quem joga quem e quem passa direto.
- A chave principal tem P posições; cada posição recebe um classificado direto ou o vencedor de um confronto de pré-fase.
- Quando dois classificados diretos caem no mesmo confronto, o organizador escolhe quem avança ou o sistema sorteia (a confirmar; ver dúvida 8).
- O vencedor avança sozinho pelos links `proximo_confronto_id`; o organizador pode corrigir manualmente no modo livre.

**Modo livre**
- Para formatos fora do padrão: repescagem, três lados, disputa de 3º lugar, fases com nomes próprios.
- O organizador cria fases e confrontos e escolhe quem avança.
- O sistema valida apenas o essencial: lados existentes, vencedor válido, sem lado repetido no mesmo confronto e sem MC em dois lados da mesma edição.

**Testes de chaveamento**
- 2 lados: final direta.
- 3 lados: 1 confronto de pré-fase + 1 classificado direto.
- 8 lados: quartas, semi, final.
- 11 lados: 3 confrontos de pré-fase + 5 diretos.
- 20 lados: 4 confrontos de pré-fase + 12 diretos.
- Testar também que nenhum lado aparece duas vezes e que todos os lados chegam à chave principal.

### 5.10 Pipeline do ranking

1. Buscar edições publicadas da batalha e da temporada.
2. Buscar lados, MCs, fases, confrontos, regras snapshot e ajustes.
3. Calcular pontos, twolalas, títulos, vices e participações por MC.
4. Somar ajustes.
5. Ordenar e atribuir posições com empate.
6. Devolver linhas com detalhamento por edição para o detalhe do MC.
7. Para o ranking anual, repetir o pipeline em todas as temporadas publicadas do sistema, excluindo pontos de edições com `conta_pontos=false` e ignorando qualquer dado importado.
8. O mesmo pipeline gera o texto do "Copiar ranking" e a prévia de recálculo.

### 5.11 Casos de borda previstos

- MC em dupla/trio que perde na mesma fase: ambos recebem o mesmo valor.
- MC que entrou só como participante e não jogou: recebe bônus de participação, se houver, e conta participação; não recebe pontos de fase.
- Edição com 3 lados: os dois perdedores param na mesma fase; o vencedor avança.
- WO em 5 rounds: nunca twolala.
- `ponto_twolala = 0`: twolala conta na estatística, mas não soma ponto.
- Ajuste negativo maior que os pontos: total pode ficar negativo; exibir normalmente.
- Ranking vazio: tela de estado vazio, sem tabela quebrada.
- Temporada sem edição publicada: ranking vazio, mas ajustes podem aparecer (a confirmar; sugestão: sim, ajustes valem mesmo sem edição).

### 5.12 Ranking anual automático

Arthur decidiu: **a primeira versão tem ranking anual automático**, mas o **histórico importado não soma nada** nesse ranking.

**Definição**
- O ranking anual calculado é a soma dos pontos das edições publicadas do sistema em todas as temporadas da batalha.
- Edições com `conta_pontos = false` não somam pontos, mas seus twolalas, títulos, vices e participações contam normalmente.
- Ranking anual importado, ranking de temporada importado e títulos históricos importados **não entram** no cálculo do ranking anual automático.
- Ajustes entram normalmente, porque pertencem a uma temporada do sistema.
- O ranking anual usa a mesma ordem de desempate do ranking de temporada: pontos, twolalas, títulos, vices e participações.
- A tela avisa: "Ranking anual calculado a partir das temporadas registradas no sistema. O histórico importado não soma."
- Temporadas só com ranking importado não contribuem para o anual calculado; a tela mostra um aviso quando existirem.

**Onde aparece**
- Na aba **Ranking**, o seletor de temporada ganha a opção **"Anual (calculado)"**, além das temporadas.
- A aba **Histórico anual** continua separada, só com os rankings anuais importados.
- O botão **Copiar ranking** funciona também no anual, com o rótulo "ANUAL".
- O detalhe do MC mostra a soma anual e a origem por temporada/edição.

**Nuance de títulos históricos**
- A seção 10.3 do prompt manda o título histórico importado entrar no desempate **da temporada vinculada**.
- Para o ranking anual automático, Arthur decidiu que histórico importado não soma. Portanto, o anual calculado usa apenas títulos de edições do sistema.
- O ranking de temporada continua podendo usar títulos históricos vinculados no desempate, conforme o prompt; a tela do anual não os inclui.

## 6. Registro de edição

### 6.1 Assistente em 7 passos

1. **Número, data e temporada.** Sugerir o próximo número (maior número do sistema + 1; considerar também o maior número histórico importado). Exigir temporada aberta. Mostrar temporada atual.
2. **Formato e quantidade de lados.** 1x1, dupla, trio, quarteto, quinteto ou outro; 2 ou 3 lados por confronto; rounds padrão 3 ou 5.
3. **Pré-fase.** Mostrar a conta da seção 5.9 e permitir mudar. Se o organizador desligar, a chave é montada com a próxima potência de 2 acima? (a confirmar; sugestão: exigir quantidade compatível ou usar modo livre).
4. **Edição especial e pontuação.** Nome, se conta pontos ou é somente registro, efeito (multiplicador, bônus ou tabela própria), valor, se o multiplicador vale para o twolala e MVP opcional (sem ponto).
5. **Participantes e chaveamento.** Cadastrar MC novo sem sair da tela; autocompletar; sorteio ou manual; montar pré-fase e chave principal.
6. **Resultados.** Botões grandes por confronto, placar, WO, twolala manual em 3 lados. O vencedor avança sozinho. Mudar vencedor avisa e limpa os confrontos seguintes afetados.
7. **Revisão e publicação.** Mostrar campeão, pontos, twolalas, títulos, MVP e avisos. Só entra no ranking ao publicar.

### 6.2 Rascunho e funcionamento offline

- Cada alteração no assistente salva um rascunho local em `localStorage` (chave por edição) e tenta salvar no Supabase.
- Indicador visível: "Salvo", "Salvando…", "Sem conexão — salvo neste aparelho".
- Ao voltar a conexão, o rascunho local é enviado; se o servidor tiver uma versão mais nova, a tela de conflito aparece e nada é sobrescrito em silêncio.
- Se o navegador fechar, o rascunho local é recuperado ao abrir a edição de novo.
- O rascunho local é apagado depois de publicado com sucesso.
- Sem service worker na primeira versão: o app precisa estar aberto para continuar offline; o rascunho fica no aparelho para quando voltar.

### 6.3 Concorrência e publicação

- `edicoes.versao` é incrementada a cada gravação; o cliente envia a versão que leu.
- `salvar_edicao` compara a versão em transação; se não bater, devolve conflito com as diferenças principais.
- `publicar_edicao` usa `SELECT ... FOR UPDATE` e confere o status; toque duplo ou conexão lenta não publica duas vezes nem duplica pontos.
- Publicar exige: regras completas (WO escolhido), todos os confrontos concluídos, campeão definido, nenhum lado repetido e temporada aberta.
- Editar edição publicada pede confirmação, mostra o que muda no ranking e audita.
- Excluir edição publicada pede confirmação com o número e o nome da batalha, audita e recalcula (o cálculo é sempre na leitura).
- Mudar o vencedor de um confronto limpa os confrontos seguintes afetados e pede confirmação antes.

### 6.4 Quem criou e alterou

- Colunas de autoria em todas as tabelas de domínio.
- `auditoria` registra criação, publicação, edição publicada, exclusão, união de MCs, transferência de responsabilidade, aprovação/revogação, importação e desfazer importação.
- A auditoria não é pública; o administrador pode consultar por RPC.

### 6.5 Regras snapshot e recálculo

- Ao criar a edição, o sistema copia as regras atuais para `regras_snapshot` e para `edicao_fases`.
- Mudar as regras da batalha não altera edições existentes.
- O organizador pode pedir "aplicar regras atuais a esta edição"; o sistema mostra antes/depois por MC e só aplica com confirmação.
- O recálculo de uma edição publicada é auditado.

## 7. Importação de histórico

### 7.1 Fluxo único

1. Organizador cola um texto grande no campo da área **Importar histórico**.
2. O parser divide em blocos, guarda o intervalo de linhas e o texto original.
3. Cada bloco recebe um tipo sugerido: `titulos`, `anual`, `temporada`, `derivada` (quadro de totais, recordes, cards) ou `nao_reconhecido`.
4. A prévia mostra:
   - tipo do bloco, com seletor para trocar;
   - linhas reconhecidas, editáveis, com adicionar/remover;
   - linhas vazias e itens sem nome, marcados como vazios;
   - blocos não reconhecidos destacados como "fora da primeira versão", sem descarte;
   - avisos de nomes parecidos, número repetido, valor fora de ordem e conferência de totais.
5. O organizador liga cada nome a um MC existente ou cria um novo; sugestões em conjunto, nunca união automática.
6. Só os blocos marcados são importados, em transação, com o texto original e o hash guardados.
7. A tela de importações permite desfazer, com restauração do estado anterior.

### 7.2 Estrutura do parser

- `blocos.js`: remove/ignora formatação do WhatsApp (`*`, `_`, `~`), emojis, separadores (`➖`, `━━`, linhas vazias), identifica títulos de ano (`*_2019_*`, `*2025*`, "RANKING ANUAL 2026") e títulos de seção.
- `anual.js`: listas agrupadas por valor, pódio com medalhas e empates por `/`, linha única, listas sem rótulo de métrica, cabeçalhos vazios, anos só com títulos.
- `temporada.js`: bloco próprio ou subtítulo dentro do ano, metadados opcionais (início, edição de abertura, finalização, edição final), "única temporada", pódio só com 🥇.
- `titulos.js`: histórico de títulos, numeração contínua, campeões separados por `e`, vírgula, `/` ou espaço, etiquetas entre parênteses, `*CANCELADA*`, `<nº>-` vazio, evento sem número, 👑 antes do número, número repetido.
- `nomes.js`: normalização (caixa, acentos, pontuação, prefixo "MC"), similaridade (Levenshtein) e sugestões; `Nando` e `Nandy` ficam separados até confirmação.
- `conferencia.js`: calcula totais de títulos a partir do histórico e compara com o quadro de totais do texto; divergências viram avisos, não bloqueios.
- `index.js`: orquestra, devolve `{ blocos, avisos, sugestoes, resumo }`, sem gravar nada.

### 7.3 Regras por tipo

**Ranking anual**
- Um registro por ano e batalha.
- Cada métrica tem lista própria, completa ou Top 3.
- Manter ordem e posições do texto; posição derivada é marcada.
- **Os pontos do texto são finais:** já incluem o ponto de twolala, quando houver. O sistema não soma twolala de novo. Twolalas ficam como métrica/informação separada.
- **O ranking anual importado não entra no ranking anual calculado.** São duas coisas separadas: o calculado soma as temporadas do sistema; o importado é histórico.
- Não somar temporadas importadas; no máximo avisar se o anual for menor que uma temporada.
- Reimportar pergunta, por métrica, se substitui; métricas que não vieram são preservadas.
- Vários anos no mesmo texto: separar e confirmar cada um.
- Lista sem rótulo de métrica: pedir confirmação, não adivinhar.
- Texto livre no lugar do nome vira observação do ano, não linha.

**Ranking de temporada**
- Bloco próprio ou dentro do ano; metadados opcionais.
- Métricas: pontos e twolalas. Títulos só no anual.
- Com edição final e finalização, a temporada está encerrada; sem esses dados, perguntar.
- Nada vira saldo inicial: o ranking importado é base e registro, identificado como importado, e nunca soma.
- Associar a temporada existente ou criar uma já encerrada, com nome e intervalo.
- Reimportar substitui, nunca soma; a lista completa substitui o pódio, por métrica, com confirmação.
- O intervalo de edições sugere vínculo das edições históricas, sempre com confirmação.

**Histórico de títulos**
- Numeração contínua entre anos; número opcional em evento sem número.
- Cada nome da linha recebe o título (inclusive com `/`, sem tratamento especial).
- Etiqueta entre parênteses guardada como texto livre.
- `*CANCELADA*`: edição cancelada, sem título; guardar para exibir, não contar.
- `<nº>-` vazio: avisar e ignorar.
- Número repetido: importar as duas linhas e alertar.
- Não gera pontos; conta título e entra no desempate só da temporada vinculada; sem vínculo, só na aba Campeões.
- Eventos sem número contam como título e guardam nome/tipo.
- Listas derivadas (quadro de totais, maiores campeões, sequência) não são importadas; servem de conferência e de lista de nomes oficiais.

### 7.4 Decisões do parser

- Linha única com pontos e twolalas: os pontos são finais e o twolala é informação extra; não somar. A posição da lista de twolalas, quando criada, é derivada da ordem das linhas e marcada com aviso.
- Vice e MVP de edições especiais importadas: MVP é menção honrosa sem ponto; na importação, fica no texto original e não bloqueia a primeira versão. Em edição registrada no sistema, o MVP é um campo opcional.
- Ranking só de pódio: aceitar como Top 3 (dúvida 2).
- Vínculo de edições a temporadas pelo intervalo (dúvida 3).

### 7.5 Testes do parser

- Fixtures fictícias cobrindo todos os exemplos da seção 10 e os casos da seção 10.7.
- Textos reais de Arthur ficam fora do repositório público ou anonimizados; os testes usam uma cópia local não versionada.
- Cada teste compara blocos, linhas, avisos e sugestões, não apenas "não quebrou".
- Teste de reimportação: pódio seguido de lista completa; ano só com pódio seguido de nova métrica; texto repetido.
- Teste de conferência: total calculado igual ao quadro de totais e divergência apontada.

## 8. Segurança

### 8.1 Banco

- RLS em todas as tabelas, sem exceção.
- Papel do usuário em `perfis.papel`, fora de `user_metadata`.
- Funções auxiliares em schema `private`, com `security definer`, `search_path = ''` e `GRANT EXECUTE` mínimo.
- Escritas sensíveis por RPC com validação explícita, não por update direto.
- `anon` só lê o que é público; nunca escreve.
- `authenticated` não altera o próprio papel, não transfere responsabilidade, não desativa batalha e não exclui batalha por update direto.
- E-mails e motivos de ajuste não aparecem em views públicas.
- Rascunhos, importações e auditoria não são públicos.
- Exclusão de batalha é lógica, com digitação do nome e restauração pelo administrador.
- Toda função que grava valida se o chamador pode gerir a batalha.

### 8.2 Front-end

- Dados de usuário sempre via `textContent`; nada de `innerHTML` com texto colado.
- Limites de tamanho nos campos e no texto importado.
- Links externos com `rel="noopener noreferrer"`.
- Nenhuma chave secreta no repositório; só a publicável em `js/config.js`.
- CSP por meta tag, permitindo apenas o próprio site, o CDN do Supabase JS e o domínio do Supabase.
- Sem `eval`, sem script inline.
- Mensagens de erro não revelam detalhes internos do banco.

### 8.3 Autenticação

- Cadastro com nome, e-mail, senha e batalha pretendida; confirmação de e-mail desativada.
- Conta nasce `pendente`; vê a tela de aguardando com o link do Instagram.
- Aprovação vira `organizador`; recusa/revogação vira `publico`.
- Senha esquecida: tela orienta falar com o administrador; administrador define senha provisória pelo SQL Editor (script `99_senha_provisoria.sql`).
- Usuário logado troca a própria senha em `#/trocar-senha`.
- Primeiro administrador: script `99_admin_inicial.sql` com o e-mail dele, executado por Arthur no SQL Editor (o e-mail não fica no repositório público).
- Nenhum fluxo depende do envio de e-mail do Supabase.

## 9. Visual e usabilidade

### 9.1 Identidade

- Nome **ValeRANK** apenas em texto; sem logo, sem ícone improvisado.
- Fundo `#0A0A0A`; amarelo neon `#F5FF00`; verde neon `#39FF14`.
- Degradê suave amarelo→verde no título, nos botões principais e no pódio; texto preto sobre o degradê.
- Textos longos em branco suave (`#F5F5F5`) sobre fundo escuro; apoio em cinza (`#A3A3A3`).
- Superfícies `#141414`, bordas `#262626`, erro `#FF5C5C`, sucesso `#39FF14`.
- Tipografia do sistema, com pesos fortes no título e números tabulares no ranking.

### 9.2 Componentes

- Botões e campos com no mínimo 44 px de altura.
- Ações principais ao alcance do polegar no celular; barra inferior curta no painel.
- Tabela de ranking sem rolagem horizontal em 360 px: colunas Posição, MC, Pontos, 2x0; títulos/vices/participações em detalhe expansível.
- Chaveamento: colunas no computador, acordeão por fase no celular.
- Modal com `<dialog>` nativo, foco preso e fechamento por Esc.
- Toasts com `aria-live="polite"`; erros com `role="alert"`.
- Estados de carregamento com esqueleto; vazio com orientação; erro com "tentar de novo".
- Formulários com `label` associado, `inputmode` adequado (e-mail, numérico, busca) e mensagens de erro junto ao campo.

### 9.3 Acessibilidade

- Contraste mínimo AA; neon sobre preto e preto sobre neon passam.
- Foco visível em todos os elementos interativos.
- Navegação por teclado no assistente, nas abas e nos modais.
- Status nunca só por cor: texto ("Publicada", "Rascunho", "Cancelada") e ícone.
- Áreas de toque de 44×44 px.
- Respeitar `prefers-reduced-motion`.

### 9.4 Responsividade

- Primeiro em 360 px; depois 390, 768, 1024 e 1440 px.
- No computador, aproveitar a largura no chaveamento e nas tabelas.
- Nada de rolagem horizontal na página; apenas dentro de componentes próprios, quando inevitável (e evitado no ranking).

## 10. Testes

### 10.1 Testes automatizados com `node --test`

- **Pontuação:** todos os casos da seção 7.3, nos dois modos e com as duas variações do multiplicador.
- **Twolala:** 2x0 em 3 rounds conta; 2x0 em 5 rounds não conta; 3 lados não conta automático; WO como twolala respeita a regra.
- **WO:** vencedor recebe/não recebe pontos; ausente recebe/não recebe colocação; nunca twolala em 5 rounds.
- **Desempate:** pontos, twolalas, títulos, vices, participações; empate total divide posição; posições 1º, 2º, 3º, 3º, 5º.
- **Chaveamento:** 2, 3, 8, 11 e 17 lados; contagem de pré-fase e byes; nenhum lado duplicado; todos os lados na chave.
- **Ranking:** edição publicada entra, rascunho não entra; edição com `conta_pontos=false` não soma pontos, mas conta título, vice, participação e twolala; ajuste soma; ranking importado não soma; título histórico só desempata na temporada vinculada; dupla/trio recebe pontos cheios por integrante.
- **Ranking anual automático:** soma as temporadas do sistema, ignora todo histórico importado, exclui pontos de edições `conta_pontos=false` e usa a mesma ordem de desempate.
- **Importação:** pontos do texto são finais e não recebem twolala de novo; twolalas ficam como métrica separada.
- **Edição e exclusão:** excluir remove do ranking; editar recalcula; publicar duas vezes não duplica.
- **Parser:** casos da seção 10.7 e fixtures dos três tipos.
- **Nomes:** normalização de acentos/caixa/"MC"; `Nando` ≠ `Nandy`; sugestão de grafias parecidas sem unir.
- **Validação:** placares válidos, rounds, lados, campos obrigatórios.

Comando previsto: `node --test` na raiz (com `package.json` `"type": "module"`).

### 10.2 Testes de permissão

- Scripts em `tests/permissoes/` usando `supabase-js` e contas fictícias.
- Cada linha da tabela da seção 5 vira um teste: tentar acessar o banco direto, sem interface, com `anon`, pendente, co-organizador, responsável e admin.
- Verificar leitura e escrita: público não vê rascunho, e-mail, motivo de ajuste, importação ou auditoria; co-organizador não transfere responsabilidade, não exclui batalha, não desativa; admin pode.
- Rodar antes de entrarem dados reais, em uma batalha fictícia.
- Credenciais de teste em arquivo local não versionado; nunca no repositório.

### 10.3 Testes manuais no celular

- Abrir a página inicial em 360 px.
- Buscar batalha com e sem acento.
- Ver ranking, edições, chaveamento, campeões e histórico anual sem login.
- Entrar como público e conferir que não há ações de edição.
- Cadastrar conta, ver tela de aguardando, aprovar no admin, entrar no painel.
- Configurar batalha, regras, temporada, MCs e registrar uma edição inteira.
- Publicar, copiar ranking e colar no WhatsApp.
- Importar um texto de teste, conferir a prévia e desfazer.
- Exportar e restaurar um backup de teste (etapa 9).

### 10.4 Critério de "pronto"

Nenhuma etapa é considerada pronta sem:
- testes automatizados passando;
- build não se aplica (sem build), mas o site abrir no GitHub Pages;
- teste manual no celular de Arthur;
- `PROGRESSO.md` atualizado e commit feito.

## 11. Publicação e operação

### 11.1 GitHub Pages

- Repositório `bomfasopoeta/valerank`, branch `main`, pasta raiz.
- Pages configurado para publicar a raiz da branch.
- `index.html` na raiz; caminhos relativos (`./css/...`, `./js/...`).
- `.nojekyll` na raiz para evitar processamento do Jekyll.
- Sem build, sem Actions obrigatórias.
- O envio ao GitHub só acontece com o "ok" de Arthur.

### 11.2 Supabase

- Projeto já indicado na seção 4.2.
- Conferir que a confirmação de e-mail está desativada.
- Executar os scripts `sql/` na ordem, um por vez, no SQL Editor, conferindo o resultado.
- Cada script explica o que faz, como conferir e como reverter quando possível.
- A chave publicável fica em `js/config.js`; a secreta nunca é usada.
- O projeto gratuito pausa após 7 dias sem atividade: documentar como reativar no painel.
- Sem backup diário no plano gratuito: exportação JSON é a proteção; documentar frequência sugerida (após cada edição e antes de importações grandes).

### 11.3 Documentação

- `README.md`: instalação local, publicação, primeiro administrador, redefinição de senha, backup, restauração e reativação do Supabase.
- `docs/GUIA-ORGANIZADOR.md`: uma página, com o fluxo de criar batalha, temporada, MCs, regras e registrar uma edição.
- `sql/README.md`: ordem dos scripts e o que conferir em cada um.
- `docs/OPERACAO.md`: pausa, backup, restauração, o que fazer se o site cair.

### 11.4 Rotina de backup

- Exportar JSON da batalha após cada edição publicada.
- Exportar backup geral antes de importações grandes e antes de mudanças de regra que afetem o passado.
- Guardar o arquivo fora do repositório (computador ou nuvem pessoal).
- Testar a restauração em uma batalha fictícia antes de confiar no processo.

## 12. Etapas de execução

| Etapa | O que eu faço | O que Arthur faz manualmente | Pronta quando |
|---|---|---|---|
| 1 | Este plano, `AGENTS.md`, `PROGRESSO.md` e dúvidas | Lê o plano, reativa o Supabase e aprova; textos reais podem ficar para antes da etapa 8 | Arthur aprova |
| 2 | Estrutura base, visual, `config.js`, cliente Supabase, roteador, tela inicial vazia, `.nojekyll` | Confere a confirmação de e-mail desativada no Supabase; autoriza o envio ao GitHub | Site abre no celular dele em `/valerank/` |
| 3 | Login, cadastro, aguardando, troca de senha, aprovação, papéis, painel do admin e testes de permissão | Cria a própria conta; executa o script do primeiro administrador; testa aprovar uma conta fictícia | Testes de permissão passam |
| 4 | Batalha, regras, equipe, temporadas, MCs e união de duplicados | Cria uma batalha fictícia e configura tudo sozinho | Um organizador configura tudo sem ajuda |
| 5 | Motor de pontuação, desempate, chaveamento e testes da seção 7.3 | Confere os resultados dos casos de teste | Casos da seção 7.3 passam |
| 6 | Assistente de edição, rascunho offline, publicação idempotente, edição/exclusão e auditoria | Registra uma edição inteira pelo celular | Uma edição completa é publicada pelo celular |
| 7 | Páginas públicas, busca sem acentos, abas, ranking anual calculado, detalhe do MC e "Copiar ranking" | Vê o ranking sem login e cola o texto no WhatsApp | Ranking público correto, anual calculado e texto copiável |
| 8 | Parser dos três tipos, prévia editável, conferência, reimportação e desfazer | Envia os textos reais e confere a prévia | Textos reais importados corretamente |
| 9 | Backup/restauração, revisão final, README e guia do organizador | Restaura um backup de teste | Arthur restaura um backup de teste |

Cada etapa termina com `PROGRESSO.md` atualizado, commit local e um resumo do que Arthur deve testar. O envio ao GitHub só ocorre com o "ok" dele.

## 13. Dúvidas e respostas

### 13.1 Respondidas por Arthur

| # | Resposta |
|---|---|
| 21 | **Ranking anual automático na primeira versão.** O histórico importado não soma nada nesse ranking. |
| 22 | **Edição "somente registro":** aparece tudo, inclusive a pré-fase; não soma pontos no ranking, mas o título entra na galeria normalmente. Twolalas, vice e participação contam. |
| 23 | **MVP:** guardar como campo opcional da edição, sem ponto. |
| 24 | **WO:** confirmada a semântica: vencedor só no acumulado, ausente só na colocação, twolala independente. |
| 25 | **Bônus de edição especial:** para todos os MCs participantes. |
| 5 | Dupla, trio, quarteto e quinteto: pontos cheios para cada integrante. Exemplo: lado ganha 8, cada MC recebe 8. Sem divisão. |
| 9 | Fechar temporada com rascunho pendente: bloquear até publicar. |
| MVP | É menção honrosa, sem ponto. Vou guardar como campo opcional da edição registrada no sistema; a importação de MVP das edições especiais antigas fica para depois. |
| Twolala | Nos textos prontos, o ponto de twolala já está incluído no valor. Twolala é informação extra e nunca soma de novo. |
| Pré-fase | Confirmado: N lados, P = maior potência de 2 ≤ N, pré-fase = N − P. Exemplo: 20 lados → 4 pré-fases para fechar 16. |
| Edição especial | Pode contar pontos ou ser somente registro; o organizador escolhe em cada edição. |
| Batalhas fictícias | Autorizado criar algumas para demonstração e testes, com textos no formato real. |
| Supabase | Confirmação de e-mail desativada; projeto **pausado** (precisa reativar antes da etapa 2). |
| GitHub | Repositório existe e está pronto. |

### 13.2 Dúvidas restantes (seguem a sugestão, salvo se Arthur discordar)

| # | Dúvida | Sugestão |
|---|---|---|
| 2 | Ranking só de pódio: aceitar como "Top 3"? | Sim; marcar como parcial. |
| 3 | Vincular edições históricas a temporadas pelo intervalo? | Sugerir o vínculo e pedir confirmação. |
| 8 | Dois classificados diretos no mesmo confronto: quem avança? | O organizador escolhe na prévia; no sorteio automático, sorteia e registra "classificado sem jogo". |
| 10 | Confronto de 3 lados: registrar placar? | Só vencedor e twolala manual; os dois perdedores param na mesma fase. |
| 11 | Batalha desativada: o que o link direto mostra? | Some da busca; o link direto mostra "batalha desativada" sem dados. |
| 12 | Numeração de edição: única por batalha? | Sim para edições do sistema; histórico importado pode repetir e só alerta. |
| 13 | Revogar organizador responsável: bloquear? | Sim, até transferir a responsabilidade. |
| 14 | Formato do "Copiar ranking": posso definir? | Exemplo: `🏆 RANKING — BDP — 4ª TEMPORADA` / `📅 02/12/2026` / `1º MC Alfa — 46 pts — 3 twolalas`. |
| 15 | Busca: só nome e cidade da batalha? | Sim. |
| 16 | Unir MCs que foram parceiros no mesmo lado? | Permitir se sempre estiveram no mesmo lado; bloquear se em lados diferentes. |
| 17 | Temporada com ranking importado e edições do sistema: o que mostrar? | Ranking calculado como principal; importado em bloco separado "Base importada". |
| 18 | Ajuste em temporada sem edição publicada conta? | Sim. |
| 19 | Batalha de demonstração aparece na busca? | Não; acesso por link direto. |
| 20 | Restauração de backup: substituir ou mesclar? | Restauração completa em projeto vazio, com prévia e confirmação; mesclagem depois. |

## 14. Dados que faltam

1. **Textos reais da primeira batalha** (BDP): não são mais bloqueantes para a etapa 2. Arthur autorizou criar batalhas fictícias no formato real; os textos reais serão pedidos antes da etapa 8 para validar o parser.
2. **Textos de pelo menos duas outras batalhas:** mesma situação; podem vir antes da etapa 8.
3. **Reativar o projeto Supabase:** Arthur confirmou que está pausado. Antes da etapa 2, entrar no painel do Supabase e usar a opção de restaurar/reativar o projeto.
4. **E-mail do primeiro administrador:** não deve ficar no repositório público. Na etapa 3, Arthur executa `99_admin_inicial.sql` no SQL Editor, trocando o e-mail no lugar indicado.
5. **GitHub:** confirmado que o repositório existe e está pronto; o envio continua dependendo do "ok".
6. **Batalhas fictícias:** eu vou criar 2 ou 3, com formatos diferentes (1x1 com pré-fase, dupla/trio, edição especial sem pontos), usando os formatos de texto da seção 10.

## 15. Próximos passos imediatos

1. Arthur reativa o projeto no painel do Supabase.
2. Arthur dá o "ok" no plano.
3. Eu inicio a etapa 2: estrutura base, visual, conexão com o Supabase e primeira publicação, sem enviar ao GitHub antes do "ok".

## 16. O que não será feito na primeira versão

- Painel do MC.
- Ranking unificado entre batalhas.
- Pagamentos, anúncios e logo.
- Login social, SMTP e recuperação de senha por e-mail.
- Importação de vice/MVP de edições especiais, cards, recordes e competições externas (fica no texto original como "não reconhecido").
- Saldo inicial vindo de importação.
- Aplicativo nativo ou PWA completo com service worker.
