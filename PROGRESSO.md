# PROGRESSO — ValeRANK

## Estado atual

- **Etapa 2 — Base do front-end, visual e conexão com o Supabase:** concluída e publicada em 07/12/2026 em `https://bomfasopoeta.github.io/valerank/`.
- **Etapa 3 — Login, liberação, permissões e painel do administrador:** concluída, testada no banco real e publicada em 08/12/2026 na mesma URL. Scripts SQL rodados; contas fictícias removidas; site publicado validado por Arthur.
- **Etapa 4 — Batalhas, foto, regras, temporadas e equipe:** concluída, testada no banco real e publicada em 08/12/2026 na mesma URL. Os scripts `sql/05_batalhas_equipe.sql` e `sql/06_regras_temporadas.sql` foram executados e conferidos no Supabase. Todas as telas e fluxos foram testados por Arthur, incluindo excluir e restaurar. Modo de pontuação: **somente colocação final**.
- **Etapa 5 — Motor de pontuação e chaveamento:** concluída, testada e publicada em 08/12/2026 na mesma URL. O motor é puro, sem tela, usa chave explícita de 8 ou 16 com direta/pré-fase/repescagem, cobre de 6 a 26 lados e o caso da seção 7.3.
- **Etapa 6 — Registro de edição:** em andamento em 08/12/2026; núcleo, banco e telas prontos. O passo 4 virou uma chave visual editável com pré-fase, repescagem e bracket 1-2 à esquerda / 3-4 à direita (1-4 / 5-8 na chave de 16); a primeira fase não tem vaga reservada (quem vence a pré-fase entra na lista de nomes e o organizador coloca no confronto que quiser), cada MC só pode ocupar um lado da edição e a conta fecha com o total de MCs distintos (chave + confrontos de pré-fase). O passo 5 mostra o pódio e a lista de resultados por fase, sem repetir o bracket. O teste real logado no navegador salvou a chave com 9 MCs distintos e conferiu o ranking em 08/12/2026. Publicada no GitHub Pages em 08/12/2026 depois do “ok” de Arthur.
- **Etapa 7 — Páginas públicas, busca e “Copiar ranking”:** concluída, testada por Arthur e publicada em 09/12/2026 na mesma URL. O ranking é calculado no navegador a partir das edições publicadas. Como o banco ainda não tem edição publicada, o estado vazio foi testado na batalha real e o ranking preenchido foi conferido com dados fictícios fora do Git. Ajustes manuais ficaram para a futura aba de MCs.
- **Contas de MC - cadastro, vínculo e perfil:** concluída, testada por Arthur no banco real e publicada em 09/12/2026 na mesma URL. SQL 09 e SQL 10 rodados; o fluxo de MC (cadastro, aprovação, busca, pedido, fila e resumo) funcionou. O cadastro único ficou só com organizador e MC; visitante navega sem conta.
- **Cidade do MC e busca no chaveamento:** concluída, testada por Arthur no banco real e publicada em 14/12/2026 (`?v=20261209f`). O MC informa “Cidade e UF” no perfil; a cidade aparece no perfil público, no ranking e na busca do organizador, e escolher a conta no passo 4 grava o vínculo na hora.
- **Aba de MCs do organizador:** implementada, SQL 12 aplicado e testada no banco real em 15/12/2026 (lista, busca, desvínculo, re-vínculo, união de duplicados e, com fixture, edições repetidas, bloqueios, admin só acompanhando e co-organizador gerenciando). Corrigido o nome no diálogo de união. Fixture apagado e conferido, e aba publicada no GitHub Pages em 15/12/2026 depois do “ok” de Arthur (`?v=20261214a`).
- **Etapa 8 — importador de histórico:** concluída, testada no banco real e publicada em 15/12/2026 na mesma URL (`?v=20261215b`, run `49620626219`, jobs `build`/`report-build-status`/`deploy` com sucesso). Arthur confirmou as decisões do parser e da revisão; **edição especial nunca é pré-marcada por emoji (👑) nem por dedução automática** — a marcação é manual na tela de revisão. Prontos: parser em `js/core/importador.js` (limpeza do WhatsApp, blocos, títulos, ranking anual/temporada, eventos, canceladas, derivadas e avisos), tela de revisão (`js/telas/batalha-importar-html.js`), controlador (`js/telas/batalha-importar.js`), dados (`js/dados/importador.js`), SQL 14, aba “Importar” e integração pública do histórico nas abas **Campeões** e **Histórico anual** (sempre fora do ranking calculado). **297 testes passando** em 15/12/2026. SQL 14 aplicado e SQL 13 reaplicado; importar, reimportar, texto repetido, desfazer, ranking de temporada, união de MCs e leitura pública testados no banco real numa batalha temporária, que foi apagada de vez em 15/12/2026 (todas as contagens em 0; batalha real com 85 MCs e 0 importações). A calibração do parser com os textos reais fica para quando Arthur conseguir mais textos.
- **Etapa 9 — backup, restauração e documentação:** implementada, **testada no banco real em 15/12/2026**, com a cópia de teste apagada de vez e **publicada no GitHub Pages em 15/12/2026** (`?v=20261215c`, run `49630772780`). Prontos: `sql/15_backup_exportacao.sql` (exportar batalha e backup geral), `sql/16_backup_restauracao.sql` (validação, prévia e restauração só para admin, com confirmação `RESTAURAR`), `js/core/backup.js`, `js/dados/backup.js`, telas Exportar da batalha e Backup do admin, rota `/batalhas/:id/exportar`, CSS, `tests/backup.test.js` e a documentação (`docs/OPERACAO.md`, `docs/GUIA-ORGANIZADOR.md`, `README.md` e `sql/README.md`). **309 testes passando** em 15/12/2026 e o fluxo SQL 01–16 passou no PGlite (exportar, prévia, confirmação errada, restaurar, desfazer importação restaurada, backup geral, backup geral atômico, permissões e arquivo inválido).
- **Ajustes manuais (bônus e punição) por temporada e MC:** implementados no cliente e no `sql/13_ajustes_mc.sql` em 15/12/2026; **262 testes passando**. Entram no ranking e no detalhe do MC, o público vê temporada, tipo e valor sem motivo nem autor, e só responsável/co-organizador gerencia com a temporada aberta (admin só acompanha). O SQL 13 e um fixture temporário foram aplicados no Supabase e os testes reais de criar/editar/excluir, união movendo ajuste, admin só lendo, ranking/detalhe público, cópia do ranking e 360 px passaram em 15/12/2026. Fixture apagado e conferido, e ajustes publicados no GitHub Pages em 15/12/2026 depois do "ok" de Arthur (`?v=20261215a`, run `49579814403`).
- **Redesign visual (direção "Cartaz de rua"):** aplicado em 15/12/2026 ao projeto inteiro e **publicado no GitHub Pages em 15/12/2026** (run `49677474967`, `?v=20261215g`) depois do "ok" de Arthur. Parte da limpeza do "unslop" e assume estética hip-hop: asfalto escuro (`#0E0B08`) com papel creme (`#F2E7D3`), azul bic como cor de ação, ouro só para troféu/1º lugar e verde/vermelho só semânticos. Títulos em **Anton** self-hosted (`fonts/anton-latin-400.woff2`, OFL), corpo e números em IBM Plex Sans/Mono. Cartazes de papel com meio-tom, sombra dura de impressão e fita adesiva; tabelas de ranking em papel; selos com "CAMPEÃO" azul. A skill **Astryx** foi instalada em `~/.config/opencode/skills/astryx/` e usada como referência de tokens semânticos e de tema (é React 19 + StyleX, então não entra como dependência no projeto vanilla sem build). Referências pesquisadas: capas de rap dos anos 90 (De La Soul, EPMD, Dr. Dre, Pen & Pixel) e lambe-lambe/cartaz popular brasileiro. Conferido em 1281 px e 360 px: home, busca, entrar, cadastro, ranking, edições, campeões, histórico, MC público, painel e importar; sem rolagem horizontal (`scrollWidth = innerWidth`); **309 testes passando** e nenhum teste afrouxado. Admin/backup não reverificados porque a sessão de admin expirou (telas usar os mesmos componentes já conferidos).
- **Perfil público geral do MC e cidade do DDD 12:** implementado e **publicado no GitHub Pages em 15/12/2026** (run `49677474967`, `?v=20261215g`) depois do "ok" de Arthur. A rota pública `#/mc/:mcId` abre no modo **Geral**, lista as batalhas com temporada aberta (vínculo aprovado) e leva ao detalhe por batalha; a aba **Histórico** mostra as temporadas encerradas e o histórico importado. A cidade do MC virou um select obrigatório com as **38 cidades do DDD 12**, salvas como "Cidade, SP". **340 testes passando**. O SQL 17 foi aplicado no Supabase por Arthur em 15/12/2026 (`funcao_perfil_publico = true`, `anon_le_perfil_publico = true`) e o perfil real do Bomfim foi conferido no localhost e no site publicado em 1281 px e 360 px, nas duas abas, sem erros no console e sem rolagem horizontal.
- **Busca pública de MCs:** implementada e **publicada no GitHub Pages em 15/12/2026** (run `49681013735`, `?v=20261215h`) depois do SQL 18 e do "ok" de Arthur. A página `#/buscar` ganhou as abas **Batalhas** e **MCs**; a aba MCs procura por nome, apelido ou cidade, mostra uma linha por conta com cidade e número de batalhas e abre o perfil geral em `#/mc/:mcId`. Conta aprovada sem nome vinculado aparece sem link; nome sem conta só aparece com edição publicada; a função nunca devolve `usuario_id`. **348 testes passando** e SQL 18 testado no PGlite e no Supabase.
- **Login social (somente Google):** implementado localmente em 16/12/2026 (`?v=20261216b`), com **Continuar com Google** em `#/entrar` e **Cadastrar com Google** em `#/cadastro`, retorno OAuth com PKCE e tela de onboarding `#/completar-cadastro`. O provedor Google está ativado no Supabase (`external.google = true`; demais provedores sociais desativados) e o `sql/19_login_social_perfil.sql` está aplicado (a RPC `completar_cadastro_social` existe e recusa `anon` com `42501`). **367 testes passando**; validado localmente em 360 px e desktop, incluindo o redirecionamento real até a tela de login do Google. O primeiro teste real com a conta Google de Arthur em 16/12/2026 parou no bloqueio do próprio Google (`org_internal`: "ValeRANK can only be used within its organization"), porque o app está com **User type = Internal** no Google Auth Platform; depois de avançar para **External**, o Google passou a pedir o **Branding** (nome, e-mail de suporte e URLs da página inicial e da Política de Privacidade) para publicar o app em produção. A **Política de Privacidade** está em `privacidade.html` e foi **publicada no GitHub Pages em 16/12/2026** junto com o link no rodapé de `index.html` (`?v=20261216c`, commits `32b7afa..741aaac`), então `https://bomfasopoeta.github.io/valerank/privacidade.html` já está no ar. Em 16/12/2026 Arthur concluiu o Google Auth Platform e **confirmou o login real com Google funcionando**. Veja [`docs/LOGIN-SOCIAL.md`](docs/LOGIN-SOCIAL.md).
- **Edição avulsa, ranking anual e títulos em destaque do MC (parte 1):** implementada em 16/12/2026 (`?v=20261216d`, commits locais `c8be723` e `4238771`), **testada no banco real em 16/12/2026** e ainda **sem publicar**. Cria `sql/20_edicao_avulsa_destaques_mc.sql` (edições avulsas sem temporada com rótulo livre, ranking anual opcional, `destaques_mc` e RPCs) e atualiza `sql/15_backup_exportacao.sql`/`sql/16_backup_restauracao.sql`; o SQL 20 final já foi aplicado por Arthur no Supabase e os SQLs 15 e 16 foram reexecutados. Validado no PGlite (salvar/publicar avulsa sem temporada, normal em temporada encerrada, duplicidade, títulos, destaques, posse negada, título cancelado, exportar/restaurar e backup inválido) e nos testes reais locais (edições avulsas “Teste sorteio 16/12” e “Teste avulsa fora 16/12” na Batalha Teste Etapa 4, com ranking anual, temporada, campeões, perfil/histórico dos MCs e backup conferidos).
- **Sorteio em todas as fases (parte 2):** implementado em 16/12/2026 (`?v=20261216e`, **401 testes passando**), **testado no banco real em 16/12/2026** e ainda **sem publicar**. No lugar de “Lados por confronto” no passo 2 entra o checkbox **Sorteio em todas as fases** (`edicoes.sorteio_fases`, booleano padrão falso, também no backup 15/16); a primeira fase e a pré-fase/repescagem continuam como hoje e, nas fases seguintes, cada vaga recebe por select um vencedor da fase anterior (“Vencedor do confronto N — Nome”), sem repetir, exigindo todos e liberando a fase seguinte só quando a anterior está completa. O cliente valida no salvamento (`validarSorteioDasFases` + `resumoPublicacao`) e o banco recusa a publicação (`publicar_edicao`) se algum vencedor de fase não final não aparecer na seguinte. O SQL 20 final (com `sorteio_fases` e a validação de publicação) e os backups 15/16 passaram no PGlite (persistência da flag, recusa de tipo inválido, publicação com vencedores remapeados, recusa de lado inválido e round-trip do backup com avulsa/sorteio). Prévia visual e interação dos selects conferidas no Chrome em 360×800 e 1280×900 (passo 2, passo 4 com 8 e 16, opção usada desabilitada, escolha inválida em vermelho, fase seguinte bloqueada e detalhe público somente leitura), sem rolagem horizontal da página e sem erros no console. Teste real local em 16/12/2026 na Batalha Teste Etapa 4: edição avulsa “Teste sorteio 16/12” criada com sorteio, 7 confrontos decididos (semifinais e final por selects de vencedores), publicada como `PONTUA NO ANUAL` e conferida no público; edição avulsa “Teste avulsa fora 16/12” sem sorteio e sem pontos publicada e conferida como `FORA DO RANKING`. Falta a conferência com conta admin da restauração real e o “ok” de Arthur para publicar.

## Feito

- [x] `PROMPT_ValeRANK.md` copiado para o repositório (fonte da verdade).
- [x] `AGENTS.md` criado.
- [x] `PROGRESSO.md` criado.
- [x] `docs/PLANO-ETAPA-1.md` criado e atualizado com arquitetura, modelo de dados, telas, segurança, testes e implantação.
- [x] Respostas de Arthur incorporadas: pontos cheios em dupla/trio/quarteto/quinteto; twolala já incluído no texto; MVP sem ponto; edição especial com "conta pontos"; pré-fase N−P; fechar temporada com rascunho bloqueado; batalhas fictícias autorizadas.
- [x] `docs/BATALHAS-FICTICIAS.md` criado com três batalhas de demonstração e textos de teste.
- [x] Ranking anual automático incluído na primeira versão; histórico importado não soma nele.
- [x] Edição "somente registro" definida: aparece tudo, inclusive pré-fase; não soma pontos; título entra na galeria normalmente.

### Etapa 2

- [x] `index.html` com cabeçalho, rodapé, região de conteúdo e CSP (sem `frame-ancestors`, que é ignorado em `<meta>`).
- [x] Visual completo: tokens de cor/tipografia/espaçamento, base, componentes (botões, campos, cartões, selos, tabelas, abas, toasts, estados) e telas.
- [x] Tela inicial com hero, busca, exemplo de ranking, recursos, passos e chamada para cadastro.
- [x] Roteador por hash com rotas, parâmetros, consulta e tela 404.
- [x] Cliente Supabase com versão fixa (`@supabase/supabase-js@2.120.0` via jsDelivr) e chave publicável.
- [x] Sessão do usuário (`auth.js`) e cabeçalho que muda com login/logout.
- [x] Placeholders de login, cadastro, senha, aguardando liberação, troca de senha, painel, admin, busca e página da batalha.
- [x] Servidor local `dev-server.js` com suporte a `BASE_PATH` (testado em `/valerank/`, igual ao GitHub Pages).
- [x] `README.md` com instruções de execução, estrutura, Supabase e publicação.
- [x] `.nojekyll` para o GitHub Pages não processar com Jekyll.
- [x] Testes automatizados: 11 testes em `node --test` (config, roteador, escape de HTML), todos passando.

### Correções após o teste de Arthur (07/12/2026)

- [x] Corte das letras "o" de "calculado" e "K" de "ValeRANK": o fundo gradiente agora cobre a tinta das letras (padding e espaçamento ajustados).
- [x] Faixa de recursos: virou grade de 4 colunas no desktop e 2×2 no celular; acabou o 3+1 desequilibrado.
- [x] Margem/rolagem lateral: o brilho decorativo do hero ultrapassava a tela (31px no celular e 13px no desktop); agora fica preso ao bloco e o `body` usa `overflow-x: clip`.
- [x] Testado em 360px, 768px e 1296px: sem rolagem horizontal, faixa equilibrada, letras inteiras e toasts alinhados.
- [x] Sobreposição do "g" de "ranking" com o "b" de "batalha": entrelinha do título aumentada para 1.04.
- [x] Animação flutuante leve no título (sobe 6px em 6s), desligada para quem usa "reduzir movimento".
- [x] Entrelinha reforçada para 1.12 para funcionar também com a fonte do celular (Roboto/SF Pro), não só na fonte do Windows.
- [x] Links de CSS com versão (`?v=20261207b`) para furar o cache de 10 minutos do GitHub Pages.

### Etapa 3 (concluída em 08/12/2026)

- [x] `sql/01_utilidades.sql`: schema `private`, tabela `auditoria` e função de carimbo `atualizado_em`.
- [x] `sql/02_perfis_papeis.sql`: tabela `perfis`, RLS, políticas de leitura, preenchimento de contas antigas e trigger `ao_criar_usuario`.
- [x] `sql/03_funcoes_admin.sql`: funções `aprovar_organizador`, `recusar_organizador` e `revogar_organizador`, com grants.
- [x] `sql/04_garantir_perfis.sql`: garantia da função `private.eh_admin()`, das duas políticas e do trigger, com conferência no fim.
- [x] `sql/99_admin_inicial.sql`: promove a primeira conta a administradora pelo e-mail, com proteção contra o e-mail de exemplo.
- [x] `sql/99_senha_provisoria.sql`: define senha provisória via `extensions.crypt`, sem e-mail.
- [x] `sql/README.md`: ordem de execução, conferência, papéis e reversão.
- [x] `js/core/validacao-auth.js`: validação de nome, e-mail, batalha, senha e confirmação; tradução dos erros do Supabase.
- [x] `js/estado.js`: sessão, perfil e papel em um só lugar, com assinatura para o cabeçalho.
- [x] `js/auth.js`: entrar, cadastrar, conferir senha atual, trocar senha, sair e observar sessão.
- [x] `js/guards.js`: decisão de acesso por papel, destino seguro e caminho inicial.
- [x] `js/router.js`: suporte a rotas protegidas e `recarregarRota()`.
- [x] `js/ui/layout.js`: cabeçalho por papel (Aguardando, Conta, Painel ou Admin) e sair.
- [x] Telas: entrar, cadastro, senha esquecida, aguardando, sem acesso, perfil indisponível, trocar senha, conta, painel e admin.
- [x] Painel do administrador: abas Pendentes e Usuários, busca por nome/e-mail, aprovar, recusar, liberar e revogar com confirmação.
- [x] CSS de formulários, perfil, painel, diálogo e botão de perigo; versão dos CSS atualizada para `?v=20261207c`.
- [x] 46 testes em `node --test`: validação, guards, formatação, resumo de perfil, HTML do admin e testes anteriores.

## Verificações feitas na etapa 2

- Supabase ativo: `GET /auth/v1/health` responde 200.
- Chave publicável válida: consulta REST a tabela inexistente retorna 404 `PGRST205` (não 401).
- Site local em `http://localhost:8080/` e em `http://localhost:8081/valerank/`: renderiza, sem erros no console.
- Rotas testadas no navegador: `#/`, `#/buscar?q=...`, `#/entrar`, `#/batalha/foo`, rota inexistente.
- Layout em 360px: sem rolagem horizontal; botões com pelo menos 44px de altura.
- Nenhum caminho absoluto (`/css`, `/js`) que quebre no subdiretório `/valerank/`.

## Verificações feitas na etapa 3

- `node --test`: 46 testes passando (config, roteador, escape, validação, guards, formato, perfil e HTML do admin).
- Telas de entrar, cadastro e senha esquecida em 360px: sem rolagem horizontal, campos com 52px e botões com pelo menos 44px.
- Tela de entrar em 1296px: cartão de 480px centralizado, sem rolagem horizontal.
- Guards testados no navegador sem sessão: `#/admin`, `#/conta`, `#/aguardando` e `#/painel` redirecionam para `#/entrar?destino=...`.
- Formulário vazio mostra erros por campo e foca o primeiro campo inválido.
- E-mail inválido mostra mensagem específica; troca de erro de campo por erro geral limpa o anterior.
- “Mostrar senhas” alterna todos os campos de senha do formulário.
- Login com credenciais inexistentes mostra “E-mail ou senha incorretos” e reabilita o botão.
- Cadastro com senha curta e confirmação diferente mostra os dois erros.
- Painel do administrador testado com dados fictícios em `tmp/previa-admin.html` (arquivo fora do Git): abas Pendentes (2) e Usuários (3), busca por nome/e-mail (inclusive sem acento), estado de “nenhum encontrado” e botões de 44px em 360px.
- Diálogo de confirmação testado no navegador: abre com foco em Cancelar, confirma, fecha com Escape e remove o elemento do DOM.
- Painel do administrador em 1296px: lista de 1180px, sem rolagem horizontal.
- Diagnóstico em 07/12/2026: o cadastro criou a conta no Auth, mas o script `02_perfis_papeis.sql` não chegou aos grants, às políticas e às RPCs. O app mostrou “Perfil não encontrado” porque `authenticated` não tinha `SELECT` em `public.perfis`. O `99_admin_inicial.sql` também falhou porque a troca global do e-mail de exemplo trocou a comparação do próprio guarda.
- Correções aplicadas: o script 02 agora cria RLS, grants, políticas, RPCs e o preenchimento de perfis antes do trigger de `auth.users`; o trigger antigo é removido com `DROP FUNCTION ... CASCADE` (o `DROP TRIGGER` direto exige ser dono de `auth.users`); os scripts 99 usam `COLOQUE-O-EMAIL-AQUI` e `TROQUE` com validação por formato/tamanho, sem comparar o valor com ele mesmo.
- Novo diagnóstico em 07/12/2026 depois de rodar o 02 corrigido: RLS, grant de leitura, política do próprio perfil e backfill funcionaram. A conta fictícia lê o próprio perfil (`200`, papel `pendente`) e a conta antiga ganhou perfil. O SQL Editor mostrou “Success. No rows returned”, mas as RPCs continuaram ausentes, o que é compatível com o editor não ter executado o arquivo inteiro. O trigger de cadastro ainda não foi conferido.
- Ainda faltavam as três RPCs: `PGRST202` na API e `42883` na consulta de conferência. Criei o `sql/03_funcoes_admin.sql` isolado, com pré-requisito verificado, `security definer`, grants e um select final de conferência.
- Arthur rodou o 03: o select final mostrou as três funções com `authenticated_pode_executar = true`, e o 99 promoveu a conta dele a `admin`. O cabeçalho e o painel passaram a abrir como Admin.
- Sintoma novo em 08/12/2026: no painel, só a própria conta aparece em Usuários e a conta fictícia não aparece em Pendentes. A API, com a conta fictícia, confirma que o perfil dela existe como `pendente` e que as RPCs rejeitam não-admin com `42501`. O comportamento é compatível com a política `perfis_admin_le_todos` não estar valendo: o admin recebe só a própria linha.
- Criei `sql/04_garantir_perfis.sql`: recria `private.eh_admin()` e as duas políticas de leitura, roda o backfill e confere (tentando criar) o trigger de cadastro, com um select final mostrando políticas, `security definer`, trigger e contagens por papel. É idempotente.
- O Arthur rodou o 04: o resumo mostrou as duas políticas, `eh_admin` como `security definer` e dono `postgres`, trigger ativo, 1 admin, 1 pendente. Depois disso, a conta de teste apareceu em Pendentes e foi aprovada pelo painel, virando organizadora.
- Em 08/12/2026 foram testados no banco real: login de organizador caindo em `#/painel` com selo Organizador; troca de senha pela tela com toast “Senha alterada” (a senha antiga passou a ser recusada); logoff; RLS (organizador vê só o próprio perfil); RPCs de admin recusadas para não-admin com `42501`; `PATCH`, `INSERT` e `DELETE` em `perfis` negados para `authenticated`; `auditoria` ilegível pelo site; e o trigger de cadastro criando sozinho o perfil `pendente` da segunda conta fictícia “Teste Fluxo”.
- O painel executou revogar, liberar, recusar e liberar de novo com os diálogos de confirmação; a auditoria registrou as 5 ações na ordem certa (aprovar, revogar, aprovar, recusar, aprovar), cada uma com o papel resultante.
- `99_senha_provisoria.sql` testado na conta “Teste Fluxo”: o login com a senha provisória passou e a senha anterior foi recusada; o perfil continuou `organizador`.
- Limpeza feita em 08/12/2026: as duas contas fictícias foram apagadas no painel e a auditoria de teste foi removida. Restaram 1 conta, 1 perfil (admin) e 0 linhas de auditoria; os logins das contas de teste passaram a ser recusados.
- Publicação em 08/12/2026: push para `main` (commit `8acf949`); o site em `https://bomfasopoeta.github.io/valerank/` já serve a etapa 3. Conferido no navegador: `#/entrar` e `#/cadastro` renderizam, um login inválido chega ao Supabase e mostra “E-mail ou senha incorretos”, sem erro de CSP.
- Nenhuma pendência da etapa 3. Arthur validou o site publicado em 08/12/2026.

### Etapa 4 (concluída em 08/12/2026)

- [x] Corte revisado com Arthur: batalha com nome, cidade, endereço, dia (ou "sem dia fixo"), frequência e foto; checklist só com foto e pontos; regras só para chaves de 8 e 16; sem rounds, formato, WO ou bônus de participação nas regras da batalha; sem MC nesta etapa.
- [x] `sql/05_batalhas_equipe.sql` escrito: tabelas `batalhas` e `batalha_coorganizadores`, RLS, bucket público `batalhas` (JPEG/PNG/WebP até 2 MB, upload só pela equipe), RPCs e substituição de `revogar_organizador`.
- [x] `sql/06_regras_temporadas.sql` escrito: `regras` (twolala, pré-fase e desempate), `regras_fases` (colocação final nas chaves 8 e 16) e `temporadas` (no máximo uma aberta), com o checklist foto/pontos.
- [x] Arthur rodou o `05` em 08/12/2026; conferência: `tabelas = 2`, `politicas = 3`, `funcoes = 12`, `bucket_publico = true`, `politicas_fotos = 4`.
- [x] Arthur rodou o `06` em 08/12/2026; conferência: `tabelas = 3`, `politicas = 4`, `funcoes = 6`, `indice_uma_aberta = 1`, `trigger_temporadas = 1`. Todas as suposições foram confirmadas.
- [x] Conferir tabelas, RPCs e políticas pela API real; falta testar upload e leitura da foto com uma conta de equipe.
- [x] `js/core/batalhas.js`: validação de batalha, foto, regras e temporada; payloads; rótulos; URL pública da foto; checklist e temporada aberta.
- [x] `js/telas/painel.js` e `painel-html.js`: “Minhas batalhas” com foto, cidade, papel, estado e atalho para criar.
- [x] `js/telas/batalha-form.js`, `batalha-nova.js` e `batalha-editar.js`: criar e editar com frequência “outra”, foto opcional, prévia e validação.
- [x] `js/telas/batalha.js` e `batalha-html.js`: resumo, checklist (foto e pontos), foto (enviar/trocar/remover), excluir e restaurar.
- [x] `js/telas/batalha-regras.js` e `batalha-regras-html.js`: twolalas, pré-fase, cinco critérios de desempate e chaves de 8/16 sem valores padrão.
- [x] `js/telas/batalha-temporadas.js` e `batalha-temporadas-html.js`: criar, renomear, encerrar e reabrir, com uma aberta por vez.
- [x] `js/telas/batalha-equipe.js` e `batalha-equipe-html.js`: listar, adicionar, remover e transferir responsabilidade.
- [x] Aba Batalhas do admin em `admin.js`, `admin-html.js` e `admin-batalha-html.js`: busca, responsável, desativar/reativar, restaurar e painel de transferência.
- [x] Rotas da etapa 4 registradas em `js/app.js`; CSP com a imagem do Supabase; CSS atualizado para `?v=20261208b`.
- [x] 74 testes em `node --test`, todos passando.
- [x] Conferência visual com dados fictícios em `tmp/` (fora do Git) em 360px e 1296px: painel, criar, resumo, editar, regras, temporadas, equipe e aba Batalhas do admin.
- [x] Formulário conferido no navegador com eventos reais: “outra” mostra/oculta a explicação, prévia da foto aparece, campos vazios apontam erro e um envio válido chega ao manipulador.
- [x] Arthur testou com a conta real: criar batalha, foto, salvar regras, criar/encerrar/reabrir temporada, adicionar co-organizador, aprovar conta, transferir responsabilidade e desativar/reativar.
- [ ] Retestar excluir e restaurar com a conta real depois da correção do handler.
- [ ] Publicar no GitHub Pages somente depois do “ok” de Arthur.

### Verificações no Supabase real (08/12/2026)

- 05 executado no SQL Editor com a linha final esperada.
- API com a chave publicável: anon lê `batalhas` (`200`, lista vazia), não lê `batalha_coorganizadores` (`401`, `42501`), não executa `minhas_batalhas` nem `criar_batalha` (`401`, `42501`).
- Bucket `batalhas` responde “Object not found” para um caminho inexistente (ou seja, o bucket existe e é público).
- 06 executado no SQL Editor com a linha final esperada.
- API: anon lê `temporadas` (`200`, lista vazia); `regras` e `regras_fases` são negadas (`401`, `42501`); as seis RPCs de regras/temporadas existem e são negadas para anon (`401`, `42501`).

### Verificações locais da etapa 4 (08/12/2026)

- `05_batalhas_equipe.sql` e `06_regras_temporadas.sql` executados num Postgres 19 local (PGlite) com stubs de `auth.users`, `auth.uid()`, `storage.buckets`, `storage.objects` e `storage.foldername`.
- Passaram no 05: criação por organizador (slug e sufixo), coorganização por e-mail, leitura da equipe, edição, bloqueio para público, transferência (antigo vira coorganizador), bloqueio de revogação de responsável, revogação com remoção do vínculo, exclusão lógica/restauração, desativação/reativação, RLS pública, definição de foto e upload permitido/negado no bucket.
- Conferência final do 05: `tabelas = 2`, `politicas = 3`, `funcoes = 12`, `bucket_publico = true`, `politicas_fotos = 4`.
- Passaram no 06: salvar as duas chaves, checklist com foto/pontos, apagar a chave 16 ao salvar só a 8, recusa de fase faltando/repetida, pontos negativos, desempate repetido e nenhuma chave; criar/renomear/encerrar/reabrir temporada; bloqueio de duas abertas e de renomear encerrada; leitura pública só de batalha ativa; equipe lendo batalha desativada; bloqueio em batalha excluída; e `INSERT` direto negado para `authenticated`.
- Conferência final do 06: `tabelas = 3`, `politicas = 4`, `funcoes = 6`, `indice_uma_aberta = 1`, `trigger_temporadas = 1`.
- Ainda falta testar no Supabase real: upload e leitura da foto com uma conta de equipe (o bucket e as políticas já existem).
- Suposições do 06 confirmadas por Arthur em 08/12/2026: pontos por twolala obrigatórios e sem padrão; pré-fase só com o aviso de twolala; desempate com os cinco critérios, todos obrigatórios e sem repetir; checklist de pontos completo quando pelo menos uma chave está inteira; enviar `null` numa chave apaga as fases dela; nenhuma temporada é criada automaticamente; temporada encerrada precisa ser reaberta para renomear.

### Verificações locais das telas (08/12/2026)

- `node --test`: 74 testes passando (os 58 anteriores mais os novos de batalhas, HTML das telas e painel de transferência).
- Preview em `tmp/` com dados fictícios: `painel`, `nova`, `batalha`, `editar`, `regras`, `temporadas`, `equipe` e `admin` (aba Batalhas), em 360px e 1296px.
- Em 360px: sem rolagem horizontal; abas do admin e das telas de batalha ajustadas para caber; desempate em uma coluna; campos e botões com pelo menos 44px.
- Em 1296px: painel e telas de batalha em colunas; cartões não esticam mais para preencher a linha; admin com busca, foto pequena e cartões de batalha alinhados.
- Correção: `[hidden]` agora usa `display: none !important`, porque o `display: grid` das classes mostrava a prévia da foto vazia e a chave de 16 MCs mesmo ocultas.
- Correção: o botão nativo de escolher arquivo foi estilizado para o tema escuro.
- Formulário de batalha montado no navegador: “Outra frequência” mostra a explicação e “Semanal” oculta e limpa o campo; um PNG de teste mostrou a prévia via `blob:`; o envio vazio marcou nome, cidade, endereço e frequência; o envio válido entregou os valores e o arquivo ao manipulador.
- Painel de transferência da aba Batalhas: o botão abre o painel e o Cancelar fecha e esvazia; os cliques usam delegação porque o painel e os botões são criados depois da montagem.
- Batalha excluída: a página fica somente leitura (sem abas, sem trocar foto, sem editar ou gerenciar equipe); só o administrador vê a restauração.
- App em `http://localhost:8080/`: carrega sem erro no console; `#/painel` sem sessão redireciona para `#/entrar?destino=%2Fpainel`.
- Ainda não testado com sessão real: editar batalha e leitura pública da foto por uma conta fora da equipe.

### Teste real da etapa 4 (08/12/2026)

- Passaram com a conta de Arthur: criar conta, aprovar como organizador, criar batalha, enviar foto, salvar regras, criar/encerrar/reabrir temporada, adicionar co-organizador, transferir responsabilidade e desativar/reativar.
- Excluir falhou: o botão não demonstrava ação e a batalha continuava ativa. Causa: `evento.currentTarget` vira `null` depois do `await confirmar(...)`; o handler tentava desabilitar o botão e parava antes de chamar a RPC. Corrigido em `js/telas/batalha.js` capturando o botão antes do `await`, nos três handlers: excluir, restaurar e remover foto.
- Verificado no navegador com Supabase simulado: excluir chama `excluir_batalha`, restaurar chama `restaurar_batalha` e remover foto chama `definir_foto` com `p_path: null` e apaga o arquivo do bucket. Nenhum erro no console; os 74 testes continuam passando.
- A exclusão grava apenas `excluida_em`; a coluna `ativa` permanece `true` de propósito. A interface e a RLS tratam `excluida_em` como exclusão, então a batalha deve aparecer como “Excluída” depois do reteste.
- Reteste em 08/12/2026: excluir e restaurar funcionaram na conta real. A batalha excluída apareceu como “Excluída” e voltou ao painel ao ser restaurada. Arthur autorizou prosseguir com a publicação.

### Publicação da etapa 4 (08/12/2026)

- Push para `main` de `c38091f` até `a8f9fd2`; o GitHub Pages passou a servir a etapa 4 em `https://bomfasopoeta.github.io/valerank/`.
- Conferido no site publicado: a página inicial carrega sem erros no console e sem rolagem horizontal; `js/telas/batalha.js` publicado contém a correção do botão antes do diálogo.
- Foto real da batalha de teste: leitura pública respondeu `200`, `image/png`, com 28 KB.
- Arthur conferiu a versão publicada no celular em 08/12/2026 e autorizou prosseguir.

### Etapa 5 — Motor de pontuação e chaveamento (implementada em 08/12/2026)

- [x] `js/core/chaveamento.js`: chave principal explícita de **8 ou 16 lados**; o organizador escolhe o formato **direta**, **pré-fase** ou **repescagem**. Na pré-fase, com N lados e chave M: confrontos de pré-fase = N − M e classificados diretos = 2M − N; a chave de 8 aceita até 16 lados e a de 16 até 26. Na repescagem, N < M: confrontos originais = floor(N/2), vagas abertas = M − N, preenchidas depois com quem perdeu; o mínimo é 6 lados na chave de 8 e 11 na de 16. Chaves de 2 e 4 não existem. `ordem` decide quem entra na pré-fase/repescagem e `embaralhar: false` preserva a ordem; as fases são `primeira`/`segunda`/`semifinal`/`final` e as referências de vencedor usam `proximoId`.
- [x] `js/core/pontuacao.js`: modo único **colocação final**; pré-fase vale 0; twolala automático só em confronto de 2 lados, 3 rounds e placar 2x0; twolala manual em confronto de 3 lados; WO com ausente e WO como twolala; 5 rounds nunca tem twolala; ausente só pontua se a edição permitir; final de 3 lados dá vice aos dois perdedores; dupla/trio recebem pontos cheios; edição especial com multiplicador (e multiplicador do twolala) e bônus; edição somente registro mantém twolalas, títulos, vices e participações sem somar pontos.
- [x] `js/core/ranking.js`: ordena pelos critérios configurados e divide a posição no empate (1º, 2º, 3º, 3º, 5º).
- [x] Testes: 108 no total, incluindo o caso da seção 7.3 (A 7, E 5, C/H 2, B/D/F 1, G 0; posições 1º, 2º, 3º, 3º, 5º, 5º, 5º, 8º), 2x0 em 5 rounds, dobro 12/14, pré-fase, WO, 3 lados, dupla/trio, repescagem com perdedor voltando (inclusive campeão) e chaveamentos de 8 direta, 16 direta, 13→8 (5+3), 12→8 (4+4), 15→8 (7+1), 16→8 (8+0), 17→16 (1+15), 26→16 (10+6), repescagem 6→8, 7→8, 11→16 e 13→16.
- [x] Decisão registrada: o modo acumulado foi descartado na etapa 4 e não foi implementado.
- [ ] Integrar o motor ao registro de edição (etapa 6).
- [x] Publicada no GitHub Pages em 08/12/2026, depois do “ok” de Arthur.

### Verificações locais da etapa 5 (08/12/2026)

- `node --test`: 108 testes passando (74 anteriores + 34 novos de chaveamento, pontuação e desempate).
- Chaveamento: 8 direta, 16 direta, 13→8 (5+3), 12→8 (4+4), 15→8 (7+1), 16→8 (8+0), 17→16 (1+15), 26→16 (10+6), repescagem 6→8 (3 jogos + 2 vagas), 7→8 (3 jogos + 1 espera + 1 vaga), 11→16 (5 jogos + 1 espera + 5 vagas) e 13→16 (6 jogos + 1 espera + 3 vagas); os vencedores da pré-fase apontam para o jogo certo da chave principal.
- Chaveamento recusa 2, 4 e 32 lados, formato desconhecido, quantidade incompatível, 5 lados na repescagem de 8, 10 na repescagem de 16, 17 na pré-fase de 8, 27 na pré-fase de 16, lados repetidos e ordem incompleta; `preencherRepescagem` fecha as vagas e respeita a lista de permitidos.
- Pontuação: caso 7.3 com twolalas e WO; 2x0 em 5 rounds não é twolala; edição em dobro 12/14; pré-fase sem pontos; ausente em WO; WO como twolala; final de 3 lados; dupla/trio; edição somente registro; bônus; fase `segunda` da chave de 16; repescado que perde a repescagem fica na primeira fase e repescado que vence segue pontuando até onde parar, inclusive campeão.
- Desempate: ordem configurada, empate dividindo posição e próxima posição pulando (1º, 1º, 3º).

### Publicação da etapa 5 (08/12/2026)

- Push para `main` de `7597673` até `1afa061`; o GitHub Pages passou a servir a etapa 5 na mesma URL.
- Conferido no site publicado: página inicial `200`; `js/core/pontuacao.js` `200` com `repescagem`; `js/core/chaveamento.js` `200` com `preencherRepescagem` e `quantidadeRepescagem`.
- O motor ainda não é importado por nenhuma tela; a etapa 5 não muda a interface. A validação é pelos 108 testes.

### Etapa 6 — Registro de edição (em andamento em 08/12/2026)

Plano em partes:
1. Núcleo puro `js/core/edicao.js` — concluído.
2. Banco `sql/07_edicoes_confrontos.sql` — rodado por Arthur; alterado depois para aceitar lados nulos no rascunho, precisa ser rodado de novo.
3. Telas (lista, assistente, chave visual e publicação) — concluídas localmente.
4. Testes locais — concluídos; teste real logado no navegador pendente.

- [x] `js/core/edicao.js`: valida número, data, temporada, formato do lado, lados por confronto, rounds, chave 8/16, formato direta/pré-fase/repescagem, edição especial (multiplicador ou bônus), WO e somente registro; valida participantes e MC repetido; monta a estrutura da chave com origem de cada espaço; decide vencedor por placar 0–2 em 3 rounds e 0–3 em 5 rounds ou W.O.; marca twolala (2x0 em 3 rounds, nunca em 5); sincroniza os vencedores para a fase seguinte; monta a entrada do motor de pontuação e o resumo de publicação.
- [x] Testes do núcleo, da simulação de chave e das telas: `tests/edicao.test.js`, `tests/formato.test.js`, `tests/edicao-html.test.js` e `tests/edicao-chave-html.test.js`; total **154 testes passando** em 08/12/2026.
- [x] SQL das tabelas `mcs`, `edicoes`, `edicao_fases`, `edicao_lados`, `edicao_lado_mcs` e `confrontos`, com RLS, índices, auditoria e RPCs `salvar_mc`, `salvar_edicao`, `publicar_edicao` e `excluir_edicao`.
- [x] Arthur rodar `sql/07_edicoes_confrontos.sql` no SQL Editor do Supabase em 08/12/2026; conferência final com as 10 colunas `true`.
- [x] Telas: lista de edições, assistente de 6 passos (cabeçalho, formato, especial e W.O., chave visual, conferência e revisão), visão da edição publicada e cartão de resumo.
- [x] Integração com o Supabase: `js/dados/edicao.js`, rotas em `js/app.js`, aba “Edições” nas telas da batalha, CSS e versão `?v=20261208g`.
- [x] Arthur rodar de novo o SQL alterado (rascunho com lados nulos e estrutura inicial sem lados) — aplicado e usado no teste real.
- [x] Teste real logado no navegador cobrindo direta 8, pré-fase 3, repescagem 6 e 7, chave 16, dupla, 5 rounds, W.O., twolala, validações e pontos — concluído em 08/12/2026.
- [ ] Commitar as correções do teste real e publicar no GitHub Pages só com o “ok” de Arthur.

Decisões desta parte:
- O assistente padrão usa **2 lados por confronto**; 3 lados fica para o modo livre, porque o gerador de chave atual é de 2 lados. A RPC recusa 3 lados nesta versão.
- Edição especial nesta versão: **multiplicador ou bônus**; tabela própria fica para depois.
- O passo 4 é a **chave visual editável**: o organizador monta a chave, digita os MCs nos espaços e lança os resultados no próprio chaveamento. O passo 5 é somente leitura, para conferência.
- Cada espaço aceita **MC cadastrado ou nome novo**. O sistema associa pelo nome normalizado e cria o MC na hora quando preciso.
- Na **pré-fase**, o organizador informa quantos confrontos aconteceram; o sistema mostra esses confrontos, os vencedores e a chave principal. Cada vencedor entra no espaço ligado ao seu confronto de origem.
- Na **repescagem**, o organizador informa quantos lados entraram; os espaços de repescagem também aceitam nome de MC. O sistema valida que o lado perdeu a primeira fase e que não volta em duas vagas.
- O placar de cada lado vai de **0 a 2 em 3 rounds** e de **0 a 3 em 5 rounds**; o vencedor avança sozinho. **W.O.** é uma opção por confronto, com o ausente escolhido. **Twolala** é 2x0 em 3 rounds (no W.O., vale `wo_como_twolala`); em 5 rounds nunca há twolala.
- A primeira fase inteira precisa estar preenchida para salvar a chave; as fases seguintes completam sozinhas conforme os vencedores são definidos.
- `salvar_edicao` grava o rascunho inteiro (cabeçalho, fases, lados e confrontos) em uma transação; o rascunho pode ficar incompleto. `publicar_edicao` exige a chave completa, uma final com campeão e nenhuma vaga de repescagem aberta.
- A versão da edição (`versao`) impede sobrescrita silenciosa; publicar duas vezes devolve o estado atual sem duplicar.
- Edição publicada não é editada nem excluída nesta etapa; a correção com recálculo fica para a etapa de ranking.
- `edicao_fases` guarda a cópia dos pontos usados (primeira, semifinal, vice, campeão e, na chave de 16, segunda); os confrontos usam as fases do chaveamento (pré, primeira, segunda, semifinal, final).

### Verificações locais da etapa 6 (08/12/2026)

- `node --test`: **154 testes passando**, incluindo a simulação dos 10 formatos de chave (direta 8/16, pré-fase 9/16→8 e 17/26→16, repescagem 6/7→8 e 11/15→16), a renderização dos seis passos do assistente, a chave visual e a lista de edições.
- `node --check` passou em todos os arquivos alterados.
- A simulação fechou todos os formatos com campeão definido e calculou a pontuação.
- Corrigidos os botões “Apagar chave” e “Excluir rascunho” para capturar o botão antes do `await` do diálogo, evitando o mesmo problema de `currentTarget` da etapa 4.
- Ainda não testado no navegador com o Supabase real; depende de Arthur rodar de novo o SQL alterado.

### Correção após o primeiro teste da etapa 6 (08/12/2026)

- O botão “Nova edição” caía numa rota literal `/edicoes/nova` que não passava `edicaoId` ao controlador; ele tentava abrir uma edição com id vazio. A rota literal foi removida: `/edicoes/nova` agora é capturada por `/edicoes/:edicaoId` e o controlador reconhece `nova`.
- O controlador também trata `edicaoId` ausente como edição nova, para não repetir o problema.
- `node --test`: 131 testes passando; correção no commit `641e541`. Aguardando o novo teste de Arthur para confirmar.

### Chave visual do passo 4 (08/12/2026)

- O passo 4 foi redesenhado como chave visual: colunas por fase (pré-fase, primeira, segunda, semifinal e final), com rolagem horizontal no celular a partir de 360px.
- Cada espaço mostra o MC (ou os MCs, em dupla/trio), o placar de 0 a 2, o selo de twolala e o W.O. com “quem faltou”.
- Os espaços de vencedor da fase anterior são somente leitura e mostram de qual confronto vieram (ex.: “Vencedor do confronto 2”).
- A montagem da chave fica na mesma tela: direta não pede nada; pré-fase pede a quantidade de confrontos; repescagem pede a quantidade de lados.
- “Recomeçar chave” apaga confrontos e lados e mantém os MCs cadastrados.
- O renderer novo está em `js/telas/batalha-edicao-chave-html.js`; os testes dele estão em `tests/edicao-chave-html.test.js`.
- Corrigido o `sincronizarVencedores` para ligar cada vencedor da pré-fase ao espaço certo usando `origem`/`links`, em vez de preencher os primeiros espaços vazios. Teste de regressão incluído.
- Validações do cliente: lado repetido na mesma fase, lado que não jogou a primeira fase na repescagem, lado que venceu a primeira fase voltando na repescagem e mesmo lado duas vezes no mesmo confronto.
- Teste visual feito no navegador com dados simulados (repescagem 6, repescagem 7 e pré-fase 3): sem erros no console e layout correto em 1200px. O teste logado com o Supabase real ainda depende de Arthur.

### Teste real completo da chave visual (08/12/2026)

Testado logado, com o Supabase real, na edição “Edição 1” da “Batalha Teste Etapa 4”:

- **Pré-fase 3** (11 lados): limites 1–8 recusando 0 e 9; montagem; validação de lado repetido na mesma fase e no mesmo confronto; W.O. com ausente; twolala; avanço automático; persistência sem a configuração temporária da sessão; passo 5 somente leitura; pontos corretos no passo 6.
- **Direta 8**: placares inválidos 2x2, 1x0, 3x0, um lado só e 0x0; W.O. sem ausente e sem lado preenchido; W.O. válido; twolala ligado/desligado; campeão e pontos.
- **5 rounds**: 2x0 recusado com “precisa de um lado com 3”; placares 3x0, 3x1 e 3x2 aceitos; zero twolalas; pontos corretos.
- **Repescagem 6**: limites 6–7 recusando 5 e 8; nome que não jogou a primeira fase; mesmo lado em duas vagas; vencedor voltando; repescado válido; campeão repescado; pontos 8/6/4/3/1.
- **Repescagem 7**: montagem com lado direto (bye) + repescado; duplicidade; correção do lado direto; semis e final; campeão com 9 pontos (7 + 2 twolalas).
- **Chave 16**: 8+4+2+1 confrontos; avanço em todas as fases; pontos 1/3/5/7/9 + twolalas (campeão 11, vice 8).
- **Dupla**: lado parcial (1 de 2 MCs) recusado com “Preencha os 2 MCs…”; mesmo MC em dois lados recusado; W.O. com rótulos “MC1 + MC2”; pontos cheios para cada integrante.
- **Duplicidade pré-fase × primeira fase**: o vencedor da pré-fase reutiliza o próprio lado ao entrar na primeira fase, então o resultado e o twolala da pré-fase continuam valendo. Desde 08/12/2026 o mesmo **MC** não pode ser colocado em outro lado da edição: a chave de 8 com 1 confronto de pré-fase tem **9 MCs distintos**. A regra antiga de melhor campanha fica só para dados já salvos com repetição.
- **Fluxo do assistente**: “Recomeçar chave” cancelar preserva e confirmar apaga; trocar formato/tamanho apaga a chave com aviso; trocar rounds propaga para todos os confrontos; MVP salvo; passo 6 sem publicar.

Correções aplicadas depois do teste real:

- `resultadoDoConfronto` passou a receber `rounds`: 3 rounds 0–2/vencedor 2; 5 rounds 0–3/vencedor 3.
- O renderer mostra “N rounds” em cada confronto e o `max` correto do placar.
- `batalha-edicao.js` passa `edicao.rounds`/`confronto.rounds` ao validar e propaga os rounds aos confrontos existentes no passo 2, com aviso de conferência dos placares.
- `validarLadosRepetidos` e `validarRepescagem` foram movidos para `js/core/edicao.js`; checam o lado direto do confronto de repescagem, sem barrar o repescado legítimo. A checagem entre pré-fase e primeira fase saiu quando o vencedor da pré-fase passou a reutilizar o próprio lado.
- `node --test`: **154 testes passando**; `index.html` em `?v=20261208g`.

### Bracket 1-2 / 3-4, vaga da pré-fase e um MC por lado (08/12/2026)

- O passo 4 agora desenha um bracket de verdade: na chave de 8, confrontos 1 e 2 ficam à esquerda, 3 e 4 à direita, com as semifinais nas laterais e a final no centro; na chave de 16, 1–4 à esquerda e 5–8 à direita, com segunda fase e semifinais espelhadas.
- A pré-fase continua em uma seção separada acima do bracket principal. A chave de 8 cabe inteira no desktop; no celular, o bracket rola na horizontal.
- A primeira fase não tem vaga reservada nem select de classificado: todos os espaços são livres e o organizador digita/escolhe o MC em qualquer confronto. Quem vence a pré-fase entra na lista de nomes (`datalist`) como qualquer outro MC, e a lista se atualiza na hora conforme o placar da pré-fase é digitado (o nome digitado na pré-fase também entra ao sair do campo).
- Quando o nome colocado em um espaço vazio da primeira fase é o vencedor da pré-fase, o cliente reaproveita o mesmo id de lado (promoção), então o resultado e o twolala da pré-fase continuam valendo na campanha. Trocar o nome nesse espaço não é mais ignorado: `preencherSlots` compara também os MCs digitados antes de promover o lado.
- Cada MC só pode estar em um lado da edição. `validarParticipantes` recusa o MC repetido em lados diferentes (com o nome no aviso) e `validarTotalDeMcs` confere a conta: chave de 8 com 1 confronto de pré-fase tem **9 MCs distintos**, chave de 8 direta tem 8 e a repescagem desconta as vagas abertas. A dica da chave mostra essa conta.
- `validarVencedoresDaPreFase` exige que o vencedor de cada confronto de pré-fase esteja na primeira fase. O mesmo id de lado continua recusado duas vezes na mesma fase e em duas vagas de repescagem.
- O ranking conta só a campanha em que o MC chegou mais longe (campeão > vice > semifinal > segunda > primeira > pré), sem somar pontos nem twolalas. A regra de melhor campanha fica para dados antigos com MC repetido.
- O cliente cria um lado novo para cada aparição em rascunhos antigos que reaproveitavam o mesmo id; o banco segue permissivo (`sql/08_mc_repetido_edicao.sql`, rodado por Arthur em 08/12/2026), mas o salvamento novo com MC repetido é bloqueado antes de chegar ao banco.
- `node --test`: **163 testes passando**. `index.html` em `?v=20261208o`.
- Teste real no navegador (08/12/2026): chave de 8 com 1 confronto de pré-fase refeita pelo “Recomeçar chave” com **9 MCs distintos** — pré MC 1 2x0 MC 2; primeira fase MC 1/MC 3, MC 4/MC 5, MC 6/MC 7 e MC 8/MC 9 (todos 2x0); semis MC 1 2x0 MC 4 e MC 6 2x0 MC 8; final MC 1 2x0 MC 6. Todos os salvamentos responderam HTTP 200. Ranking: MC 1 campeão 11 pts / 4 twolalas (contando o twolala da pré-fase), MC 6 vice 7/2, MC 8 e MC 4 semi 4/1, MC 9, MC 3, MC 5 e MC 7 primeira fase 1/0 e MC 2 pré-fase 0 — **9 MCs**. Também foram testados no navegador o MC repetido (“MC 1 aparece em mais de um lado…”) e o vencedor da pré-fase fora da primeira fase (“O vencedor da pré-fase 1 (MC 1) precisa ser colocado…”). Nada enviado ao GitHub.

### Passo 5 separado e fases junto dos confrontos (08/12/2026)

- O passo 5 deixou de repetir o bracket do passo 4: agora mostra o pódio (campeão e vice) e a lista de resultados por fase, com placar, vencedor destacado, twolala e W.O.
- Os rótulos de fase saíram da linha solta no topo do bracket e entraram no cabeçalho de cada confronto (“Primeira fase · Confronto 1 · 3 rounds”, “Semifinal · …”, “Final · …”), então semifinal e final ficam colados no jogo.
- A final ganhou destaque próprio: borda dourada de 2px, brilho ao redor, fundo em gradiente e o selo “Final” no cabeçalho. Vale para a chave de 8 e a de 16.
- Testes: **166 passando**. `index.html` em `?v=20261208q`.
- Conferência visual em 08/12/2026: chave de 8 real no navegador e chave de 16 renderizada em `tmp/teste-chave-16.html` (fora do Git).
- Publicado no GitHub Pages em 08/12/2026 depois do “ok” de Arthur: push de `f6215d1` para `8bad003` na `main`, execução “pages build and deployment” do commit `8bad003` concluída com sucesso e o site passou a servir `?v=20261208q`, com “Conferir resultados” no passo 4, “Conferência dos resultados” no passo 5, a fase dentro de cada confronto e o destaque da final (`chave-conf--final`).

### Chave de 16 contida no cartão (08/12/2026)

- Correção do estouro à direita: o formulário do passo 4 é um grid e a coluna automática esticava até a largura mínima do bracket (1358px), então o lado direito da chave e a dica saíam do fundo do cartão. O formulário passou a usar `grid-template-columns: minmax(0, 1fr)` e os itens do grid podem encolher.
- A chave de 16 passou a usar colunas de no mínimo `9rem` com gap de `1rem`; as 7 colunas cabem inteiras nos 1130px internos do cartão no desktop. Cabeçalhos, slots e inputs da chave ganharam `min-width: 0` para não estourar o card.
- No celular, a chave rola dentro do cartão (sem estourar a página) e a dica “Deslize para o lado para ver a chave inteira.” aparece; no desktop ela fica oculta quando a chave inteira cabe.
- Conferido no navegador em 08/12/2026: chave real de 16 (repescagem) no desktop com `scrollWidth = clientWidth = 1130` e nada fora do cartão; no celular (390px) a rolagem ficou em 1104px dentro de 321px, com a página em 375px sem estouro.
- Testes: **166 passando**. `index.html` em `?v=20261208v`.
- Publicado no GitHub Pages em 08/12/2026 depois do “ok” de Arthur: push de `9686436` para `15c947a` na `main`; a execução “pages build and deployment” do commit `15c947a` terminou com sucesso e o site passou a servir `?v=20261208v`, com o formulário em `minmax(0, 1fr)`, as colunas compactas da chave de 16 e a dica de rolagem.

### Placar dentro do card e fase acima de cada coluna (08/12/2026)

- Na chave de 16 compacta, o quadrado do placar estava saindo do slot porque o rótulo e o input não cabiam nos 148px da coluna. O placar da chave de 16 passou a ter `2.25rem`, o gap da linha caiu para `0.3rem` e o rótulo para `0.6rem`; os 30 placares ficaram dentro dos slots no desktop e no celular.
- O nome da fase saiu de dentro de cada confronto: agora é um selo preso 5px acima do primeiro confronto de cada coluna (Primeira fase, Segunda fase, Semifinal e Final, nas duas laterais), como no exemplo de bracket. Um selo vazio mantém a altura das linhas alinhada nas demais posições.
- A final continua com o selo dourado e o card com borda e brilho.
- Conferido no navegador em 08/12/2026: chave real de 16 (repescagem) e chave de 8; nenhum placar fora do slot, sete selos de fase na chave de 16 e cinco na de 8, todos a 5px do card; nada fora do cartão e página sem estouro.
- Testes: **166 passando**. `index.html` em `?v=20261208x`.
- Publicado no GitHub Pages em 08/12/2026 depois do “ok” de Arthur: push de `7843c87` para `fb9f128` na `main`; a execução “pages build and deployment” do commit `fb9f128` terminou com sucesso e o site passou a servir `?v=20261208x`, com os selos de fase acima do primeiro card de cada coluna e o placar da chave de 16 dentro do slot (`2.25rem`).

### Rótulos “Lado 1/2” removidos (09/12/2026)

- Os espaços livres da chave não mostram mais “Lado 1”/“Lado 2”: não existe regra que dê significado a esses rótulos. A linha fica só com o placar, alinhado à direita (`chave-slot__linha--so-placar`).
- Os rótulos com significado continuam: “Vencedor do confronto X” nas vagas de vencedor e “Repescado” nas vagas de repescagem.
- Arthur pediu para remover também os “Lado 1/2” restantes: o seletor “Quem faltou?” do W.O. agora usa “Espaço 1/2”, os rótulos de acessibilidade falam “espaço 1/2”, a mensagem de preenchimento fala “espaço”, e o cabeçalho “Lado N” saiu da lista de lados (o cartão mostra só os nomes dos MCs).
- Conferido no navegador em 09/12/2026: chave real de 16 no desktop e chave de 16 renderizada no celular (390px) sem nenhum “Lado 1/2”; 16 linhas só-placar, 0 placares fora do slot, nenhum estouro e rolagem de 1104px dentro de 321px no celular.
- Testes: **167 passando** (o teste da chave agora garante que “Lado 1/2” não aparece em nenhum lugar do HTML). `index.html` em `?v=20261208z`.
- Arthur autorizou publicar direto em 09/12/2026: push de `fab3c83` para `9a9d9e6` na `main`; a execução “pages build and deployment” disparada pelo push terminou com sucesso e o site passou a servir `?v=20261208z`. Conferido por HTTP: o CSS não tem mais `.edicao-lado__titulo`, o JS não tem mais “Lado ${indice + 1}” nem “Subir o lado”/“Descer o lado”, e o seletor de W.O. usa “Espaço 1/2”.

### Etapa 7 — Páginas públicas, busca e “Copiar ranking” (09/12/2026)

- [x] Núcleo puro `js/core/publico.js`: busca sem acentos por nome/cidade, filtro que esconde batalha `demo`, ranking agregado por MC, campeões por ano, totais de títulos e texto do “Copiar ranking” no formato `🏆 RANKING — Batalha — TEMPORADA` / `📅 DD/MM/AAAA` / `1º MC — 46 pts — 3 twolalas`.
- [x] Leitura pública `js/dados/publico.js`: batalha pelo slug, temporadas, edições publicadas, MCs, lados, vínculos e confrontos; consulta em bloco e sem SQL novo (as políticas de RLS já liberavam os dados públicos).
- [x] Renderer `js/telas/batalha-publica-html.js`: cabeçalho, abas Ranking/Edições/Campeões/Histórico anual, seletor de temporada + “Anual (calculado)”, tabela posição/MC/pontos/twolalas, cartões de edição, chaveamento somente leitura, campeões por ano, totais de títulos, detalhe do MC e estados vazios/“não encontrada”.
- [x] No celular, o chaveamento público usa fases empilhadas em acordeão (`<details>`), sem rolagem horizontal; no desktop continua em colunas.
- [x] Controlador `js/telas/batalha-publica.js`, rotas `/batalha/:slug` e `/batalha/:slug/mc/:mcId` e busca real em `js/telas/busca.js`.
- [x] CSS das classes `.publico__*`, `.tabela--publica`, acordeão e estados no `css/telas.css`; assets em `?v=20261209a`.
- [x] Estados testados no navegador: batalha real sem edição publicada, abas Edições e Campeões vazias, link de batalha inexistente e busca com “jacarei” (sem acento).
- [x] Ranking, chaveamento, campeões e detalhe do MC conferidos com dois itens fictícios em `tmp/publico-fixture.html` (fora do Git), no desktop e em 390px/360px.
- [x] Testes: **199 passando** (32 novos em `tests/publico.test.js` e `tests/batalha-publica-html.test.js`), `node --check` limpo e `git diff --check` limpo.
- [x] Arthur testou no navegador/celular e deu o “ok” para publicar em 09/12/2026.
- [x] Publicado no GitHub Pages em 09/12/2026: commit `0dd0d2b`, push `5c8fce8..0dd0d2b` na `main`; a execução “pages build and deployment” do commit terminou com sucesso e o site passou a servir `?v=20261209a`.
- [x] Conferido por HTTP: `index.html` 200 com `?v=20261209a`; `busca.js`, `batalha-publica.js`, `publico.js` e `telas.css` 200 com os símbolos novos. Conferido anonimamente no navegador: topo só com “Entrar”, busca “jacarei” com “1 batalha encontrada”, abas e estados vazios corretos e link inexistente com “Batalha não encontrada”, sem erros no console.
- Decisão de Arthur em 09/12/2026: os **ajustes manuais** ficam para quando ele fizer a **aba de MCs**. Até lá, o ranking público soma só edições publicadas. Quando os ajustes forem criados, entram no ranking e no detalhe do MC sem mostrar o motivo ao público.

### Contas de MC — cadastro, vínculo e perfil (09/12/2026)

Plano em partes:
1. SQL 09 (conta de MC) — concluído; aguarda Arthur rodar no Supabase.
2. Front da conta de MC (cadastro, estado, guardas, conta, admin) — concluído e testado (parte 1, 208 testes).
3. SQL 10 (vínculo e pedidos) — concluído; aguarda Arthur rodar no Supabase.
4. Área do MC e fila do organizador no front-end — concluído e testado (228 testes).
5. Teste ponta a ponta com o banco real — depende dos SQLs 09 e 10.

- [x] Uma conta é **só MC ou só organizador**; para os dois, outro e-mail. Modelo com `perfis.tipo_conta` (`organizador`/`mc`) + papéis `mc_pendente` e `mc`; o trigger de cadastro lê o tipo dos metadados e ninguém escolhe o próprio papel. Não existe cadastro de público: quem não tem sessão navega pelo site normalmente; o papel `publico` continua sendo o estado de quem foi recusado ou revogado.
- [x] `sql/09_contas_mc.sql`: `tipo_conta`, coerência tipo × papel, trigger atualizado, RPCs `aprovar_conta_mc`, `recusar_conta_mc` e `revogar_conta_mc`, e proteção em `aprovar_organizador`/`recusar_organizador` para não aceitar conta de MC.
- [x] Cadastro único com escolha entre organizador e MC; só o organizador pede batalha e o MC nasce `mc_pendente`. Topo, guardas, tela de aguardando, conta e aba MCs do admin ajustados.
- [x] `sql/10_vinculos_mc.sql`: `mcs.usuario_id`, tabela `mc_reivindicacoes`, helpers `private.eh_organizador_da_batalha`/`private.eh_conta_mc`, RLS, RPCs `buscar_nomes_mc`, `solicitar_vinculo_mc`, `cancelar_reivindicacao_mc`, `listar_minhas_reivindicacoes_mc`, `listar_reivindicacoes_batalha`, `aprovar_vinculo_mc` e `recusar_vinculo_mc`.
- [x] Regras do vínculo: o MC só pede depois de aprovado; a busca mostra só nomes de edições publicadas de batalhas ativas e não excluídas; vários MCs podem pedir o mesmo nome e o organizador escolhe; aprovar grava `mcs.usuario_id` e recusa os outros pedidos pendentes do mesmo nome; a mesma conta não pede o mesmo nome duas vezes; só o responsável/co-organizador decide (o admin vê a fila, mas não aprova/recusa).
- [x] Área do MC em `/mc`: dados da conta, busca do nome, pedidos (com cancelamento do pendente) e resumo por batalha com posição, pontos, twolalas, títulos, vices, participações e link público — **sem somar pontos entre batalhas**.
- [x] Fila do organizador em `/batalhas/:id/mcs` com a aba “MCs” e contador de pendentes; abas extraídas para `abasBatalha` em `batalha-html.js`.
- [x] `index.html` em `?v=20261209c`; CSS novo para área do MC/fila, `.nota--erro` e espaçamento das seções.
- [x] Fallback temporário em `js/estado.js`: se a coluna `tipo_conta` ainda não existe (`42703`), a conta é tratada como organizadora, mantendo o site local funcionando antes do SQL 09.
- [x] Testes: **228 passando** (novos `tests/mc.test.js` e `tests/mc-html.test.js`, ajustes em `batalha-html.test.js`), `node --check` limpo e `git diff --check` limpo.
- [x] Conferência visual local: painel abre com o fallback; a batalha mostra a aba “MCs”; a fila sem o SQL 10 mostra erro amigável; fixture em desktop e 390px sem overflow horizontal (só as abas roláveis) em `tmp/mc-fixture.html` e `tmp/iframe-mc-390.html` (fora do Git).
- [x] Arthur rodou `sql/09_contas_mc.sql` e depois `sql/10_vinculos_mc.sql` no SQL Editor do Supabase em 09/12/2026 e conferiu os selects finais.
- [x] Teste ponta a ponta no banco real em 09/12/2026: o fluxo de MC (cadastro, aprovação no admin, busca do nome publicado, pedido, fila do organizador e resumo por batalha) funcionou, conforme confirmado por Arthur.
- [x] Senha do administrador redefinida em 09/12/2026 pelo `sql/99_senha_provisoria.sql`, sem depender de e-mail; senha provisória trocada em `#/trocar-senha`.
- [x] Publicado no GitHub Pages em 09/12/2026 depois do “ok” de Arthur.

### Login único com escolha do tipo (09/12/2026)

- A tela de entrar deixou de ter dois links de cadastro: agora tem só **“Criar conta”**. A escolha do tipo fica dentro do cadastro.
- O cadastro oferece **organizador ou MC**, com uma explicação curta em cada opção. Só o organizador pede batalha; o MC esconde o campo.
- **Não existe conta de público:** quem não tem sessão navega pelo site normalmente (busca, ranking, batalhas e perfis públicos). O papel `publico` continua existindo só como estado de conta recusada ou revogada.
- Chegou a ser implementada uma terceira opção “Público”, mas Arthur decidiu em 09/12/2026 removê-la por ser desnecessária. O `sql/09_contas_mc.sql` voltou a aceitar só `organizador` e `mc` e converte eventuais contas de teste do tipo `publico` para `organizador` ao rodar.
- `index.html` em `?v=20261209e`. Testes: **228 passando**; conferido no navegador em 1296px e 390px: duas opções, campo de batalha some para MC, rótulo “Nome de MC” só no MC, sem rolagem horizontal e sem erros no console.

### Publicação das contas de MC (09/12/2026)

- Arthur testou o fluxo de MC no banco real, redefiniu a senha do administrador pelo `99_senha_provisoria.sql` e deu o “ok” para publicar.
- Push de `3965367` para `dd59608` na `main`; a execução “pages build and deployment” do commit `dd59608` (id `48378268197`) terminou com sucesso e o site passou a servir `?v=20261209e`.
- Conferido por HTTP: `index.html` com `20261209e`; `cadastro.js` sem a opção `publico`, com organizador e MC; `entrar.js` com um só “Criar conta” e sem `cadastro?tipo=mc`.
- Conferido anonimamente no navegador publicado: página inicial com busca e topo só com “Entrar”; `#/cadastro` com duas opções; `#/buscar` funcionando e “1 batalha encontrada”; sem erros no console.

### Cidade do MC e busca no chaveamento (09/12/2026)

- O MC agora tem o campo opcional **“Cidade e UF”** na área dele (`#/mc`), em texto livre no formato “Jacareí, SP”. O campo aceita de 2 a 80 caracteres e pode ser limpo.
- A cidade aparece no **perfil público do MC**, embaixo do nome no **ranking público** e no bloco “MCs cadastrados” do chaveamento.
- No **passo 4 (Participantes)**, cada espaço de MC virou um combobox: o organizador digita pelo menos 2 letras e vê **“Nome — Cidade”** das contas de MC aprovadas. A busca olha nome e cidade, sem acentos e sem diferenciar maiúsculas.
- Escolher uma conta na lista **grava o vínculo na hora**, sem pedido nem aprovação do MC, e cria/atualiza um pedido aprovado para o resumo da área do MC continuar funcionando. O nome digitado sem escolher uma conta continua sendo cadastrado sem vínculo.
- Se o nome já estiver vinculado a outra conta na mesma batalha, o vínculo é bloqueado com o aviso “Este nome já está vinculado a outra conta nesta batalha.”.
- `sql/11_cidade_mc_chaveamento.sql` cria `perfis.cidade`, `salvar_minha_cidade`, `buscar_mcs_cadastrados`, `vincular_mc_na_batalha`, `cidades_mcs_da_batalha` e `cidades_mcs_publicas`. Conferido pela API em 14/12/2026: as cinco funções **já existem** no projeto, as quatro de organizador/MC recusam `anon` com `42501` e `cidades_mcs_publicas` responde para `anon` sem erro (lista vazia). Ou seja, o SQL 11 já está aplicado.
- `index.html` em `?v=20261209f`. Testes: **231 passando**. Conferido no navegador com uma fixture em 1296px e 390px: cidade no ranking, no perfil e nos espaços da chave; combobox visível e dentro da tela; sem erros no console e sem rolagem horizontal na página (a chave mantém a rolagem interna no celular).
- Arthur confirmou em 14/12/2026 que todos os testes do roteiro funcionaram no banco real: cidade no perfil, busca por nome/cidade, vínculo automático, bloqueio de nome já vinculado e cidade no ranking/perfil público.
- Publicado em 14/12/2026: push `d0e5cfe..849878c` para `main`. O run do Pages `49438737339` concluiu com sucesso em 2026-12-15T01:29:58Z e o site passou a servir `?v=20261209f`.
- Conferido por HTTP e no navegador publicado: `index.html` com `20261209f`; CSS com `.chave-busca`, `.publico__mc-cidade` e `.edicao-mcs__cidade`; JS com `buscarMcsCadastrados` e `vincularMcNaBatalha`; ranking público de “Batalha Teste Etapa 4” abriu sem erros no console.

### Aba de MCs do organizador (14/12/2026)

- A aba **MCs** da batalha (`#/batalhas/:id/mcs`) agora tem a seção **“MCs da batalha (N)”**, com busca local por nome, apelido, conta ou cidade (sem acentos e sem diferenciar maiúsculas).
- Cada cartão mostra a conta vinculada e a cidade, quantas edições usam o nome (com quantas estão publicadas), os pedidos pendentes e o selo **Conta vinculada** ou **Sem conta**. Conta vinculada que não está mais aprovada como MC ganha um aviso.
- **Desvincular conta**: só responsável e co-organizador veem o botão; o administrador apenas acompanha. A desvinculação limpa `mcs.usuario_id`, marca o pedido aprovado como `cancelada` (motivo “Desvinculado pelo organizador no gerenciamento de MCs.”) e mantém o nome e o histórico na batalha.
- **Unir nomes duplicados**: formulário com “Nome que fica” e “Nome que some” (o segundo já vem selecionado), confirmação antes de executar. Move participações, apelidos, MVP e pedidos para o nome que fica e apaga o duplicado. Bloqueia quando os dois nomes têm contas diferentes ou estão no mesmo lado de uma edição. Se o nome que fica passar a estar em mais de um lado da mesma edição (dado antigo ou importado), aparece um aviso informando que o ranking conta só a melhor campanha.
- `sql/12_aba_mcs.sql` cria `listar_mcs_da_batalha`, `desvincular_mc_da_batalha` e `unir_mcs_da_batalha`, com grants só para `authenticated`. A permissão de gerenciar usa `private.eh_organizador_da_batalha`, então o admin não desvincula nem une.
- Sem o SQL 12, a aba continua abrindo a fila de pedidos e mostra “Rode sql/12_aba_mcs.sql no SQL Editor.” no lugar da lista.
- `index.html` em `?v=20261214a`. Testes: **239 passando** (`node --test`). Conferido no navegador com fixture em 1296px e 390px: busca filtra “jacare” para 1 e “zzz” para o estado vazio, formulário de união cabe em 304px, sem rolagem horizontal e sem erros no console.
- **Testes reais no banco (15/12/2026):** SQL 12 aplicado no Supabase e conferido pela API (as três funções existem e recusam `anon` com `42501`). Com a sessão do organizador responsável no servidor local: lista com **85 MCs**; busca por nome e cidade (“santa branca” → 1, “DEZ” → 16, “zzz” → vazio); aprovação do pedido pendente do “Bomfim” (conta Bomfim, Santa Branca/SP); desvínculo pela tela (selo “Sem conta”, histórico “CANCELADO” com o motivo, nome e edição mantidos); re-vínculo pelo chaveamento; união de um nome de teste com `<b>` e aspas ao “Bomfim” (escape correto no cartão, nas opções e no diálogo, duplicado apagado e Bomfim intacto); bloqueios de mesmo id, nome inexistente, desvínculo inexistente e nome sem conta. Sem erros no console e sem rolagem horizontal em 985px.
- **Correção achada no teste:** o diálogo de união usava o texto da opção e mostrava “Bomfim — Santa Branca, SP”; agora as opções levam `data-nome` e o diálogo mostra só “Bomfim”.
- **Testes reais com fixture (15/12/2026):** Arthur rodou `tmp/teste_aba_mcs.sql`, que criou a batalha inativa `teste-agente-mcs-1412` (fora do site). Com a sessão do organizador responsável no navegador local: a união “Unir Alfa” + “Unir Beta” pela tela moveu o lado (lados 1 e 2 da edição), o MVP (passou para Alfa), os apelidos (Alfa Um, Beta Dois, Comum) e os pedidos (o antigo virou cancelado com “Unido ao nome principal.” e o pendente virou aprovado com “Vinculado ao unir nomes.”) e mostrou o aviso de **1 edição repetida**; “Unir Gama” + “Unir Delta” bloqueou por contas diferentes e “Unir Eps” + “Unir Zeta” bloqueou por mesmo lado (mensagens inline e toast, dados intactos); “Unir Eta” + “Unir Teta” passou a conta Bomfim e o pedido aprovado para o Eta.
- **Testes reais de admin/co-organizador (15/12/2026):** com a sessão da conta admin no navegador local, a batalha real ficou em modo de acompanhamento (85 MCs, sem formulário nem botões, aviso na tela, `pode_gerenciar` e `pode_decidir` falsos, e as RPCs `desvincular_mc_da_batalha` e `unir_mcs_da_batalha` recusadas com `42501`, dados intactos). No fixture, onde a conta admin entrou como co-organizadora, a tela mostrou o formulário e os botões e o admin gerenciou: uniu “Unir Lambda” + “Unir Mu” (toast de 1 pedido; pedido aprovado da outra conta cancelado com o motivo “O nome foi unido e ficou vinculado a outra conta.”) e desvinculou “Unir Eta” (selo “Sem conta”, pedido cancelado com o motivo padrão e histórico mantido).
- Commits locais da aba (a partir de `7b10a03`) e o registro dos testes com fixture ainda **não enviados** ao GitHub; falta só o “ok” de Arthur para publicar.

### Ajustes manuais (15/12/2026 — testados, limpos e publicados)

- **Decisões aplicadas como padrão (confirmadas por Arthur em 15/12/2026):**
  - Só o responsável ou um co-organizador lança, edita e exclui; admin e demais equipe só leem (incluindo motivo e autor), como na aba de MCs.
  - Só temporada aberta aceita lançar, editar ou excluir ajuste; com a temporada encerrada é preciso reabrir antes.
  - Tipos `bonus` (soma) e `punicao` (subtrai); valor inteiro de 1 a 999; motivo obrigatório de 2 a 300 caracteres (texto puro normalizado); autor é a conta logada; criar, editar e excluir vão para a auditoria.
  - O ajuste entra na hora no ranking e no detalhe do MC, sem rascunho; não altera twolalas, títulos, vices nem participações; MC com ajuste e sem edição aparece no ranking; o anual soma todas as temporadas; o “Copiar ranking” continua no formato posição/nome/pontos/twolalas.
  - Editar muda só tipo, valor e motivo (temporada e MC ficam fixos); excluir pede confirmação; unir nomes move os ajustes do duplicado para o nome que fica.
- **Cliente:** `js/core/ajustes.js` (tipos, limites, efeito, texto do valor, validação e bloqueio por temporada encerrada); `js/core/publico.js` (ranking soma bônus/punição, cria linha para MC só com ajuste e guarda em `linha.ajustes` só `id`, `temporadaId`, `tipo`, `valor` e `efeito`); `js/core/mc.js` (resumo do MC com ajustes e mensagens da união); `js/dados/publico.js` (lê os ajustes públicos, com fallback vazio se o SQL 13 faltar); `js/dados/mc.js` (RPCs da equipe); `js/telas/batalha-publica.js` e `batalha-publica-html.js` (filtro por temporada/anual, nota do ranking e bloco “Ajustes manuais” sem motivo); `js/telas/mc-html.js` e `batalha-mcs.js` (seção, formulário, edição, exclusão com confirmação, aviso quando o SQL 13 não foi rodado); `css/telas.css` (estilos e ajustes até 360px).
- **SQL 13 (`sql/13_ajustes_mc.sql`):** tabela `public.ajustes_mc` com FKs compostas (temporada e MC da mesma batalha), checks de tipo/valor/motivo, RLS sem grants diretos, índices e trigger de carimbo; RPCs `listar_ajustes_mc_publicos` (só `id, temporada_id, mc_id, tipo, valor, criado_em`, de batalha ativa e não excluída), `listar_ajustes_mc_batalha` (equipe, com nomes de temporada/MC/autor, motivo, `temporada_encerrada_em` e `pode_gerenciar`), `criar_ajuste_mc`, `editar_ajuste_mc` e `excluir_ajuste_mc`; política `mcs_ajustes_publicos` para o nome de MC com ajuste aparecer mesmo sem edição publicada; `unir_mcs_da_batalha` redefinida para mover os ajustes; conferência final e `notify pgrst, 'reload schema'`.
- **Testes:** `tests/ajustes.test.js` criado e `tests/publico.test.js`, `tests/mc.test.js`, `tests/batalha-publica-html.test.js` e `tests/mc-html.test.js` ampliados; **262 testes passando** (`node --test`). `index.html` em `?v=20261215a`.
- **Conferência local no navegador (15/12/2026):** com o SQL 13 ainda ausente, a aba MCs da batalha real abriu com 85 MCs, “Ajustes manuais (0)” e o aviso para rodar `sql/13_ajustes_mc.sql`, sem formulário e sem rolagem horizontal em 1296px (o 404 da RPC nova no console é esperado até o SQL 13 ser rodado). Com fixture fora do Git em 360px: formulário em uma coluna, botões com largura total, cartões em coluna, sem rolagem horizontal e sem erros de JS; o detalhe público do MC com ajustes mostrou Bônus +10 e Punição -3, total 7, sem vazar motivo/autor e sem rolagem horizontal.
- **Testes reais no banco (15/12/2026):** Arthur rodou o `sql/13_ajustes_mc.sql` e o fixture `tmp/teste_ajustes_agente.sql`; o select final mostrou `batalhas_fixture = 3`, `ajustes_fixture = 6`, `mcs_batalha_a = 6`, `admin_coorganizador_a = 1` e `ajustes_batalha_real = 0`.
- **Segurança/`anon`:** a RPC pública da batalha A devolveu 4 ajustes só com `id, temporada_id, mc_id, tipo, valor, criado_em` (sem motivo/autor); B (inativa) e C (excluída) devolveram `[]`; a leitura de `mcs` mostrou só os 3 nomes com ajuste; select/insert/update/delete direto em `ajustes_mc` e as RPCs da equipe foram recusados com `42501`.
- **Administração (admin co-organizador da batalha A do fixture, sem pedir senha):** criou bônus 5 para “Aberto Dois” com motivo normalizado; “Cancelar edição” restaurou o formulário; editou para punição 2 e o cartão/API mudaram; a exclusão mostrou o diálogo com nome/tipo/valor e “auditoria”, cancelou uma vez sem alterar e confirmou depois; a união “Unir Principal” + “Unir Duplicado” moveu 1 ajuste, mostrou o toast “(1 ajuste manual)” e deixou 5 MCs e 4 ajustes. A temporada fechada ficou sem botões e com o aviso de reabrir. `criar_ajuste_mc` direto normalizou `"  Linha   um\nLinha dois  "` para `"Linha um Linha dois"`.
- **Admin só leitura:** na batalha B (inativa), a seção mostrou “Ajustes manuais (1)” com motivo/autor, aviso de acompanhamento, sem formulário/botões, e as RPCs de escrita foram recusadas com `42501`; na batalha real, “Ajustes manuais (0)”, 85 MCs e o mesmo modo de acompanhamento.
- **Público/`anon`:** temporada aberta com Aberto Um 10, Unir Principal 4 e Fechado Um -3; temporada fechada com Fechado Um 7; anual com Aberto Um 10, Fechado Um 4 e Unir Principal 4; o detalhe de “Fechado Um” no anual mostrou 4 pontos e os ajustes +7/-3 sem motivo/autor; “Copiar ranking” gerou o texto no formato posição/nome/pontos/twolalas; B e C responderam “Batalha não encontrada”. Em 360 px não houve rolagem horizontal da página (a tabela pública rola alguns pixels dentro do próprio quadro) e o detalhe ficou em uma coluna.
- **Auditoria:** as ações de criar/editar/excluir e a união gravam em `public.auditoria`, mas a tabela não tem leitura pela API; o `tmp/limpar_teste_ajustes.sql` mostra a contagem antes de apagar (esperado: `criar_ajuste 2`, `editar_ajuste 1`, `excluir_ajuste 2`, `unir_mcs 1`, `total 6`, `admin 6`). Arthur rodou a limpeza em 15/12/2026 e confirmou que estava tudo ok.
- **Limpeza e conferência (15/12/2026):** depois da limpeza, a API confirmou `batalhas_fixture = 0`, `mcs`/RPC pública da batalha A vazios e as batalhas B/C fora do site; a batalha real ficou com 85 MCs, ativa, sem exclusão e com 0 ajustes.
- **Publicação (15/12/2026):** commits `cbd58f6..350f9ef` enviados ao GitHub; run `49579814403` com `build`, `deploy` e `Supabase Preview` concluídos com sucesso (deployment `8572464753`). O site publicado serve `index.html` em `?v=20261215a`, `js/core/ajustes.js`, `js/dados/mc.js` e o SQL 13; a página real abriu em 360 px sem rolagem horizontal e o endereço do fixture passou a mostrar “Batalha não encontrada”.

### Etapa 8 — Importador de histórico (15/12/2026 — concluída e publicada)

- **Parser (`js/core/importador.js`):** limpa a formatação do WhatsApp guardando a linha bruta, divide o texto em blocos por cabeçalho, separa títulos por ano em blocos próprios, interpreta edições numeradas, eventos sem número, etiquetas, canceladas, vazias, derivadas, datas em português, metadados de temporada, listas agrupadas por valor, pódio/Top 3, linha única, posições derivadas e faixas vazias. `interpretarBloco(texto, tipo)` permite forçar o tipo escolhido na revisão. **O parser sempre devolve `especial: false`**: a coroa 👑 nunca marca edição especial.
- **Revisão (`js/telas/batalha-importar-html.js`):** página com “Colar o texto”, blocos com tipo editável, “Importar este bloco”, ano/temporada, tabelas editáveis de títulos e rankings, adicionar/remover linhas e listas, mapa de nomes (MC existente ou criar novo), avisos por bloco, lista das últimas importações com desfazer e confirmação de repetição. A dica “A coroa 👑 não marca edição especial sozinha” aparece na tela.
- **Controlador e dados (`js/telas/batalha-importar.js` e `js/dados/importador.js`):** carrega batalha, MCs, temporadas, equipe e importações; analisa, edita, troca tipo (reinterpretando o texto), monta o payload, valida ano/rótulo/temporada e chama as RPCs. Só responsável e co-organizador importam/desfazem; o admin analisa, mas a gravação fica bloqueada. Rota `/batalhas/:id/importar` registrada e aba **Importar** adicionada à batalha, com atalho no resumo.
- **Integração pública:** `listar_historico_publico` é lida junto com os dados públicos (falha vira lista vazia se o SQL 14 faltar). A aba **Campeões** ganhou a seção “Títulos do histórico importado” (fora dos totais e do ranking) e a aba **Histórico anual** mostra os rankings importados por ano, com métrica, “Lista completa”/“Top 3” e posições do texto. `montarHistoricoPublico` usa o nome atual do MC quando o vínculo existe e sinaliza que nada entra no ranking calculado.
- **SQL 14 (`sql/14_importacoes_historico.sql`):** tabelas `importacoes`, `rankings_importados`, `ranking_listas`, `ranking_itens`, `titulos_historicos` e `titulo_mcs`; RLS e grants só pelas RPCs; `importar_historico` grava em transação, detecta texto repetido por hash, reimporta substituindo por métrica (listas) e por ano (títulos), guarda o texto original e registra auditoria; `desfazer_importacao` desativa a importação, reativa a versão anterior das listas e dos títulos do ano e trata “já desfeita”; `listar_importacoes_batalha` para a equipe e `listar_historico_publico` para `anon`. Escrita usa `private.eh_organizador_da_batalha` (admin não importa nem desfaz).
- **SQL 13 atualizado:** `unir_mcs_da_batalha` agora move também `ranking_itens.mc_id` e `titulo_mcs.mc_id`, com guarda `to_regclass` para bancos antigos; a mensagem da união cita itens de ranking e títulos históricos movidos.
- **Testes:** **297 passando** em 15/12/2026 (`node --test`), incluindo `tests/importador.test.js` (22), `tests/importador-html.test.js` (7), histórico público em `tests/publico.test.js`/`tests/batalha-publica-html.test.js` e a união em `tests/mc.test.js`.
- **Conferência no navegador (15/12/2026):** a página real abriu com a conta admin, 3 blocos (títulos/anual/temporada), aviso de SQL 14 ausente e bloqueio de gravação; editar campeão, marcar “Especial” à mão, adicionar/remover linha e trocar o tipo do bloco funcionaram; mapa de nomes ligou “MC Alfa” e “MC Beta” aos MCs existentes e deixou os demais como “Criar novo MC”; nenhuma edição especial veio pré-marcada. Fixtures fora do Git em 360 px: revisão em uma coluna, tabelas rolando dentro do quadro (sem rolagem horizontal da página), banners “Especial”/“Cancelada” corretos e abas públicas de Campeões/Histórico sem estouro de largura. Console só com o 404 esperado da RPC do SQL 14.
- **Testes reais no banco (15/12/2026):** depois de Arthur aplicar o SQL 14 e reaplicar o SQL 13, a leitura pública respondeu `{"titulos":[],"rankings":[]}` para a batalha real e `anon` foi recusado nas RPCs de escrita com `42501`. Numa batalha temporária criada pelo app (conta admin como responsável, id `1e618539-7bdf-436c-969d-5c39b8238f6d`): importou títulos de 2025 (5 edições, uma cancelada) e ranking anual (pontos e twolalas) com sucesso; o mesmo texto de novo mostrou o diálogo “Este texto já foi importado” e a reimportação **substituiu** (continuou 5 títulos e 1 ranking, sem somar); desfazer marcou a versão nova como `DESFEITA` e reativou a anterior; o ranking de temporada foi vinculado à “Temporada 2026” e apareceu no público; desfazer removeu o ranking de temporada sem tocar nos títulos. A união “Teste Gama” → “Teste Alfa” moveu itens de ranking e títulos históricos (a mensagem citou “2 itens de ranking e 2 títulos históricos”, contando também a versão inativa) e o público passou a mostrar o nome atual. As abas **Histórico anual** (2025 e 2026) e **Campeões** (títulos importados separados, sem tabela de títulos do sistema) renderizaram sem erro e sem estouro em 985 px. Na batalha real, a conta admin viu só o aviso de bloqueio, sem botão de importar e sem erro no console (o 404 do SQL 14 sumiu). A batalha temporária foi excluída pela tela; a limpeza definitiva depende de `tmp/limpar_teste_importador.sql`.
- **Publicação (15/12/2026):** commits `b090a31..c31cbcf` enviados ao GitHub; run `49620626219` com `build`, `report-build-status` e `deploy` concluídos com sucesso. O site publicado serve `?v=20261215b`, `js/telas/batalha-importar.js` e `js/dados/importador.js`; a rota de importação sem sessão redireciona para `#/entrar?destino=...`; as abas Campeões e Histórico anual da batalha real abriram com o histórico vazio, sem erros no console e sem rolagem horizontal (1296 px). A limpeza definitiva da batalha temporária foi feita no mesmo dia. **Pendente só a calibração quando surgirem textos reais.**

### Etapa 9 — Backup, restauração e documentação (em andamento em 15/12/2026)

Decisões confirmadas com Arthur:

- A restauração cobre **dados de batalha**, não o projeto inteiro. Contas de login não são recriadas porque `perfis` referencia `auth.users` e isso exigiria a chave secreta, que é proibida.
- O backup geral inclui nome, e-mail, papel, tipo de conta, cidade e data de criação dos perfis **apenas como registro**; a restauração ignora os perfis.
- As cópias restauradas pertencem ao administrador que restaura, como responsável; a autoria de ajustes e importações passa a ser a conta dele.
- Não são restaurados: foto, equipe/co-organizadores e vínculos de conta dos MCs. A prévia avisa.
- A confirmação é a palavra **RESTAURAR** (o banco aceita maiúsculas/minúsculas e espaços; a interface exige a palavra).
- A restauração cria cópias novas com slug `-restaurado`, `-restaurado-2` etc.; **nada existente é apagado**.
- O JSON usa nomes e índices internos em vez de UUIDs. Cada lista de ranking guarda `importacao_indice`, então desfazer uma importação continua funcionando depois da restauração; as temporadas guardam `criado_em` para manter a ordem de exibição.

Implementação:

- **`sql/15_backup_exportacao.sql`:** `private.montar_backup_batalha`, `public.exportar_batalha` (equipe da batalha) e `public.exportar_tudo` (só admin). Exporta batalha, regras, temporadas, MCs, edições, fases, lados, confrontos, ajustes, importações, rankings, listas, itens e títulos. O backup geral traz as batalhas não excluídas e o registro dos perfis; não inclui a foto.
- **`sql/16_backup_restauracao.sql`:** `private.array_texto_backup`, `private.validar_batalha_backup`, `private.validar_backup`, `private.slug_restaurado`, `private.restaurar_batalha_backup`, `public.previa_restauracao_backup` e `public.restaurar_backup`. Só admin; valida o arquivo, monta a prévia com contagens e avisos, cria a cópia em transação e grava auditoria. **A restauração inteira é atômica: se uma batalha falhar, nenhuma cópia do arquivo fica gravada** (verificado no PGlite).
- **Cliente:** `js/core/backup.js` (validação local, resumo, nome do arquivo, bytes, confirmação e mensagens de erro); `js/dados/backup.js` (RPCs e download); `js/telas/batalha-exportar.js` e `batalha-exportar-html.js` (aba **Exportar** da batalha); `js/telas/admin-backup.js` e `admin-backup-html.js` (aba **Backup** do admin, com prévia e resultado). Integrações em `js/app.js`, `batalha-html.js`, `admin.js`, `admin-html.js` e `css/telas.css`.
- **Testes:** `tests/backup.test.js` criado; **309 testes passando** em 15/12/2026 (`node --test`). O script `check.mjs` no PGlite aplicou os SQL 01–16 com mocks de `auth`/`storage` e passou: exportação de batalha, prévia, confirmação errada sem criar nada, restauração com contagens, placar, listas, dono das listas, títulos substituídos, desfazer a importação restaurada, backup geral com duas batalhas, permissões de organizador/anon e arquivo inválido.
- **Documentação:** `docs/OPERACAO.md` (rotina de backup, exportar, restaurar, pausa do Supabase e o que fazer se o site cair), `docs/GUIA-ORGANIZADOR.md` (uma página), `README.md` e `sql/README.md` atualizados.
- **Teste real (15/12/2026):** SQL 15 e 16 aplicados por Arthur; o select do 16 mostrou as sete funções. O agente baixou o backup geral (22 KB: 3 perfis ignorados e 1 batalha com 85 MCs, 1 temporada e 2 edições) e o backup da batalha (20 KB), conferiu a prévia (slug `-restaurado`), viu a confirmação errada manter o botão desabilitado e restaurou uma cópia (`024cb72c-f597-4b8a-861d-3581921aa995`). A cópia abriu no painel, o ranking público e a aba Edições ficaram idênticos aos da batalha real, e o JSON exportado da cópia só difere do original em `foto_path` (nulo, como documentado). O backup geral capturado antes é idêntico à exportação atual da batalha real, que segue ativa e intacta. A cópia foi excluída pela tela e **apagada de vez por Arthur no SQL Editor em 15/12/2026**: o select final mostrou `copias_restauradas = 0` e só a batalha real, com 85 MCs e 2 edições; o admin passou a listar apenas a batalha real. O desfazer de importação restaurada não teve caso real porque a batalha tem 0 importações; segue coberto no PGlite.

- **Publicação (15/12/2026):** commits `0e92c7d..b383538` enviados ao GitHub depois do “ok” de Arthur; run `49630772780` do GitHub Pages concluído com sucesso. O site publicado serve `?v=20261215c`; `js/telas/admin-backup.js`, `js/telas/batalha-exportar.js`, `js/core/backup.js` e `js/dados/backup.js` respondem `200`; a página pública da batalha real abriu com as 8 linhas do ranking, as abas de sempre e sem erros no console. A tela de backup do admin no domínio publicado exige login; o fluxo real foi conferido no site local com a sessão do admin antes da publicação.

### Redesign visual — "Cartaz de rua" (15/12/2026, não publicado)

Pedido de Arthur: instalar e interpretar a skill **Astryx** e dar mais vida e cor ao ValeRANK com estética hip-hop, com referências pesquisadas.

- **Astryx:** repositório clonado, `SKILL.md` instalado em `~/.config/opencode/skills/astryx/SKILL.md` e CLI `@astryxdesign/cli@0.7.25` instalada globalmente (`astryx theme list`, `astryx docs color`, `astryx docs typography`). A biblioteca é React 19 + StyleX e não roda no projeto vanilla sem build; foi usada como **referência** de arquitetura de tokens (papéis semânticos, superfícies, status) e de tema/tipografia.
- **Referências:** capas de rap dos anos 90 (De La Soul, "On the Rap Tip", EPMD, Dr. Dre, Pen & Pixel) e lambe-lambe/cartaz popular brasileiro. O que ficou: palavra como imagem, poucas cores saturadas, contraste alto, marcas de impressão (meio-tom, fita, sombra dura) e selos recortados.
- **Direção "Cartaz de rua":** asfalto escuro `#0E0B08`, papel creme `#F2E7D3`, tinta quente `#171008`, azul bic `#2F55D4` para ação, ouro `#F2B53C` só para troféu/1º lugar, verde `#4FBF8B` só sucesso e vermelho `#F26B5E` só erro. Títulos em **Anton** (`fonts/anton-latin-400.woff2`, OFL em `fonts/anton.LICENSE.txt`); corpo e números em IBM Plex Sans/Mono. Sem gradientes decorativos, glows, pills, emojis ou `backdrop-filter`.
- **Onde mudou:** `css/tokens.css` (paleta e fontes), `css/base.css` (Anton, textura de pontos, topo, marca e foco), `css/componentes.css` (botões, campos, busca em papel, selos, tabelas, toasts e abas) e a camada final de `css/telas.css` (home, auth, ranking, edições, MC, painel e responsivo). Em `js/telas/inicio.js`, kicker "Ranking de batalha de rima", "ranking" destacado em azul e kickers de seção; em `js/telas/batalha-publica-html.js`, o ranking público virou `tabela-wrap--papel`. `index.html` com `theme-color #0E0B08` e assets `?v=20261215f`.
- **Revisão visual:** home, busca, entrar, cadastro, ranking, edições, campeões, histórico, MC público, painel e importar conferidos em 1281 px e em 360 px; sem rolagem horizontal (`scrollWidth = innerWidth = 360`) e sem erros no console. Contraste: creme sobre azul 5,09; tinta sobre ouro 10,28; cidade no 1º lugar sobre ouro 5,63; texto fraco sobre fundo 6,29. O perfil do MC fecha a última linha de números ocupando as duas colunas no celular; o selo "CAMPEÃO" das edições ficou azul.
- **Pendências:** admin/backup não foram reverificados depois do redesign porque a sessão de admin expirou; usam os mesmos componentes (cartões, tabelas, campos e botões) já conferidos. Publicado em 15/12/2026 junto com o perfil geral do MC (run `49677474967`, `?v=20261215g`); o site publicado foi conferido na home e no perfil do Bomfim.

### Perfil público geral do MC e cidade do DDD 12 (15/12/2026, publicado)

Pedido de Arthur: a página de MC abre no modo **geral**, mostra as batalhas em disputa e, ao clicar em uma, os detalhes; uma aba com o histórico (temporadas e anos já fechados); e a cidade vira uma lista só com as cidades do DDD 12 para evitar grafias diferentes.

Decisões confirmadas com Arthur:

- O perfil geral é **público, por conta**, mas a URL usa o id público de um nome (`#/mc/:mcId`); o banco resolve a conta e **nunca devolve `usuario_id`**.
- "Em disputa" = batalha ativa, vínculo aprovado e pelo menos uma temporada aberta.
- O histórico mostra as temporadas encerradas por batalha (a melhor campanha entre os nomes da conta, **sem somar** nomes diferentes) e o histórico importado casado por `mc_id`, nome ou apelido.
- A cidade do MC é um **select obrigatório** com as 38 cidades do DDD 12, salvas como "Cidade, SP"; uma cidade antiga fora da lista aparece como "Manter a cidade atual".

Implementação:

- **`sql/17_perfil_publico_mc.sql`:** `public.listar_batalhas_do_mc_publico(uuid)`, `security definer`, devolve batalha (id, nome, slug, cidade, demo), nome do MC (id, nome, apelidos), cidade pública da conta e a temporada aberta. Só batalhas ativas; nome sem conta mostra só ele mesmo; permissão para `anon` e `authenticated`. Testado no PGlite: conta com duas batalhas, batalha desativada, outra conta, nome sem conta, id nulo/inexistente, `anon` e execução repetida.
- **`js/core/cidades.js`:** lista das 38 cidades, normalização sem acentos/UF e valor sempre "Cidade, SP".
- **`js/core/mc-publico.js`:** agrupa as batalhas da conta, separa disputa/histórico, calcula a temporada aberta e as temporadas encerradas e filtra o histórico importado; `apelidosDaConta` junta os nomes de todas as batalhas.
- **Telas:** `js/telas/mc-publico.js` e `mc-publico-html.js` (cabeçalho, abas Geral/Histórico, cartazes por batalha, números, temporadas encerradas e anos importados); rota `/mc/:mcId` em `js/app.js`; RPC em `js/dados/mc.js`.
- **Links:** o ranking público, a área `#/mc` e a página por batalha agora apontam para o perfil geral ("Ver perfil geral"); o perfil geral leva ao detalhe de cada batalha.
- **CSS:** `.mc-geral` em `css/telas.css`, com números em 6/3/2 colunas e cartazes de papel; `index.html` em `?v=20261215g`.
- **Testes:** `tests/cidades.test.js`, `tests/mc-publico.test.js` e `tests/mc-publico-html.test.js` criados; **340 testes passando** em 15/12/2026 (`node --test`). Nenhum teste afrouxado.
- **Revisão visual:** prévia com dados fictícios em 1281 px e 360 px, nas duas abas, sem rolagem horizontal (`scrollWidth = innerWidth = 360`).
- **Teste real (15/12/2026):** com o SQL 17 aplicado no Supabase, o perfil do Bomfim (`#/mc/06850f95-8cd8-4492-92b6-f06c7c762682`) abriu em 1281 px com título "Bomfim — ValeRANK", "Perfil geral · 1 batalha", a batalha "BATALHA TESTE ETAPA 4" (Temporada 1, 1º lugar, 10 pts, 3 twolalas, 1 título, 0 vices, 1 participação) e o link "Ver detalhes desta batalha"; a aba Histórico mostrou o estado vazio "Nenhum histórico ainda" (o Bomfim ainda não tem temporada encerrada nem histórico importado). Em 360 px as duas abas ficaram sem rolagem horizontal (`scrollWidth = 345`, `innerWidth = 360`) e sem erros no console. O select de cidade da área do MC (`#/mc`) foi conferido com o renderer real e o perfil do Bomfim em 1281 px e 360 px: 39 opções ("Sem cidade" + 38 cidades do DDD 12), "Santa Branca, SP" selecionada e sem rolagem horizontal.
- **Publicação (15/12/2026):** Arthur deu o "ok" e os commits foram enviados ao GitHub (`25fb57d..42dac32`); o run `49677474967` ("pages build and deployment") concluiu com sucesso e o site passou a servir `?v=20261215g`. Conferido no site publicado: perfil do Bomfim nas abas Geral e Histórico em 1281 px e 360 px (sem rolagem horizontal), links do ranking e da página por batalha para `#/mc/...`, home com o redesign e a fonte Anton carregada. Único erro no console: `favicon.ico` 404 na raiz do domínio (o projeto não tem ícone por decisão), sem relação com a feature.

### Busca pública de MCs (15/12/2026, publicado)

Pedido de Arthur: "não tem como pesquisar um MC". Até aqui a busca pública `#/buscar` procurava só batalhas e a busca por nome de MC existia apenas dentro da área logada `#/mc`.

Decisões confirmadas com Arthur:

- A busca de MC fica na **própria página de busca**, com abas **Batalhas** e **MCs**; a busca da home continua abrindo Batalhas.
- Aparecem **todas as contas de MC aprovadas**, mesmo sem edição publicada.
- Os resultados são **um por conta** (nome, cidade e número de batalhas); nomes sem conta aparecem sozinhos.

Implementação:

- **`sql/18_busca_publica_mcs.sql`:** `public.buscar_mcs_publicos(text)`, `security definer`, mínimo de 2 caracteres, no máximo 30 resultados. Uma linha por conta aprovada (casa por nome da conta, cidade ou nome/apelido vinculado em batalha ativa) e uma linha por nome sem conta ou de conta não aprovada (só com edição publicada). Devolve `mc_id` (de um nome da conta ou nulo), `nome`, `cidade`, `outros_nomes` e `batalhas`; nunca devolve `usuario_id`. Testado no PGlite: conta com dois nomes, busca por cidade, conta sem nome, nome sem conta com e sem edição, conta não aprovada, batalha desativada, termo curto, `anon` e execução repetida.
- **`js/dados/mc.js`:** wrapper `buscarMcsPublicos(termo)`.
- **`js/telas/busca.js`:** lê `?aba=mcs`, só chama a RPC com 2+ letras e mantém o termo ao trocar de aba.
- **`js/telas/batalha-publica-html.js`:** abas Batalhas/MCs, formulário e estados da busca de MCs, cartões com cidade, apelidos (até 4 + "e mais N") e número de batalhas; conta sem nome vinculado vira cartão sem link ("Ainda sem perfil público").
- **`css/telas.css`:** cartão sem perfil não levanta no hover.
- **`index.html`:** assets em `?v=20261215h`.
- **Testes:** 8 testes novos no renderer (`tests/batalha-publica-html.test.js`); **348 testes passando** em 15/12/2026 (`node --test`). Nenhum teste afrouxado.
- **Revisão visual:** prévia fora do Git com 4 MCs fictícios em 1281 px e 360 px, sem rolagem horizontal. No localhost, a aba MCs mostra o aviso "Busca de MCs indisponível" até o SQL 18 ser aplicado (404 esperado da RPC).
- **Teste real e publicação (15/12/2026):** Arthur rodou o SQL 18 no Supabase e o select final confirmou `funcao_busca_mcs = true` e `anon_busca_mcs = true`; o PostgREST precisou de alguns instantes para atualizar o cache e a RPC passou a responder (antes disso, `PGRST202`). No localhost: "bomfim" → 1 MC (Bomfim, Santa Branca, 1 batalha, link do perfil), "santa branca" → mesmo resultado pela cidade, "bomfim poeta" → mesmo resultado pelo apelido, "zzzz" → "Nenhum MC encontrado", "a" → "Digite pelo menos 2 letras", o formulário mantém `?aba=mcs&q=...` e o clique abre `#/mc/06850f95-...`. Em 360 px, sem rolagem horizontal. Com o "ok" de Arthur, os commits `7a489d0..d463a53` foram enviados; o run `49681013735` concluiu com sucesso e o site publicado passou a servir `?v=20261215h`. Conferido no site publicado: "bomfim" e "santa branca" retornam o Bomfim, o link abre o perfil e 360 px fica sem rolagem horizontal; sem erros no console.

### Aviso de busca de MCs na home (15/12/2026, publicado)

Pedido de Arthur: "na barra de busca não tem nada falando que também é possível localizar MCs". A busca da home continua procurando só batalhas (misturar MC no mesmo campo geraria resultado vazio), então o aviso virou um link direto para a aba MCs.

- **`js/telas/inicio.js`:** a nota abaixo da barra passou a dizer "Também dá para procurar um MC", com link para `#/buscar?aba=mcs`.
- **`css/telas.css`:** `.hero__nota a` em `--azul-claro`, sublinhado, dourado no hover e `white-space: nowrap` para o link não quebrar no meio.
- **`index.html`:** assets em `?v=20261215i`.
- **Testes:** `tests/inicio.test.js` novo, garantindo o aviso e o link; **349 testes passando** em 15/12/2026 (`node --test`).
- **Revisão visual:** home no localhost em 1281 px (link inteiro em uma linha, sem rolagem horizontal) e 360 px (`scrollWidth = 345`, `innerWidth = 360`); o clique abre `#/buscar?aba=mcs` com a aba MCs selecionada. Sem erros no console além do `favicon.ico` 404 conhecido.
- **Publicação (15/12/2026):** com o "ok" de Arthur, o commit `56ea5e9` foi enviado; o run `49682455809` concluiu com sucesso e o site passou a servir `?v=20261215i`. Conferido no site publicado: a nota mostra "Também dá para procurar um MC", o link inteiro fica em uma linha em 1281 px e 360 px fica sem rolagem horizontal (`scrollWidth = 345`, `innerWidth = 360`), e o clique abre a aba MCs. Único erro no console: `favicon.ico` 404 na raiz do domínio, sem relação com a mudança.

### Vírgula do destaque da home (15/12/2026, publicado)

Arthur apontou que a vírgula de "RANKING," saía para fora da faixa azul e encostava na linha de baixo. Medição no navegador: em Anton, a tinta da vírgula desce cerca de **0,09em** abaixo da caixa do destaque, mas o `padding-bottom` era só **0,04em**; por isso a parte de baixo da vírgula ficava creme sobre o fundo escuro, cortada pela borda do azul.

- **`css/telas.css`:** `.marca-texto` passou de `padding: 0 0.12em 0.04em` para `padding: 0 0.12em 0.12em`, cobrindo a vírgula inteira. O destaque só é usado no título da home.
- **Outros casos conferidos em 360 px:** busca ("ENCONTRE A SUA BATALHA"), batalha pública ("BATALHA TESTE ETAPA 4"), perfil do MC ("BOMFIM"), entrar ("ENTRAR NO VALERANK"), cadastro ("CRIAR CONTA") e 404 ("ESSA PÁGINA NÃO EXISTE"). Nenhum tem faixa de destaque com descendente; os ícones `recurso__icone` só mostram números. Também simulei um nome longo com vírgula e "Q" no título do perfil público ("ZÉ QUEIXO, O POETA DA RIMA") e não há sobreposição de tinta, só o espaçamento apertado do cartaz, que é intencional.
- **`index.html`:** assets em `?v=20261215j`.
- **Revisão visual:** home no localhost em 1281 px, 768 px e 360 px com a vírgula dentro do azul (folga de 1 a 2 px) e sem rolagem horizontal; o título continua em 3 linhas. **349 testes passando**.
- **Publicação (15/12/2026):** com o "ok" de Arthur, o commit `bddb5aa` foi enviado; o run `49685770235` concluiu com sucesso e o site passou a servir `?v=20261215j`. Conferido no site publicado em 1281 px e 360 px: a vírgula fica inteira dentro da faixa azul, o título segue em 3 linhas e não há rolagem horizontal. Único erro no console: `favicon.ico` 404 na raiz do domínio, sem relação com a correção.

### Contraste dos botões e textos (16/12/2026, publicado)

Arthur apontou erros de contraste nos botões de `#/aguardando` e pediu auditoria no projeto inteiro. Foram conferidas as regras de cor, fundo e hover de `css/tokens.css`, `css/base.css`, `css/componentes.css` e `css/telas.css` e as telas JS; o contraste efetivo foi medido no navegador (texto composto sobre o fundo e sobre o hover), usando WCAG AA: 4,5:1 para texto normal e 3:1 para texto grande/UI.

- **Falhas corrigidas:** no cartão de papel das telas de conta, `.botao--fantasma` estava em 1,07:1 (texto claro sobre papel), `.botao--texto` em 1,53:1, `.perfil__rotulo` em 2,55:1 e a borda inferior das linhas do perfil ficava quase invisível; `.busca__campo::placeholder` estava em 3,36:1 e o placeholder do cartão de conta em 3,52:1; `.botao--perigo` sobre `--superficie-3` ficava em 4,03:1 no normal e 3,63:1 no hover.
- **`css/tokens.css`:** novo token `--erro-claro: #FF9A8F` para texto de perigo sobre superfícies escuras.
- **`css/componentes.css`:** `.busca__campo::placeholder` passou de alpha 0,5 para 0,62 (4,91:1 sobre papel).
- **`css/telas.css`:** placeholder do cartão de conta para alpha 0,62 (5,24:1 sobre `#FFFCF5`); overrides no `.tela-auth__cartao` para `.perfil__linha`, `.perfil__rotulo`, `.botao--fantasma`, `.botao--texto` e seus hovers (resultados medidos: fantasma 15,39:1 e hover 16,76:1; texto 8,44:1 e hover 15,39:1; rótulo 8,44:1); `.botao--perigo` passou a usar `--erro-claro` (sobre `--superficie-3`: 5,88:1 normal e 5,30:1 no hover; nas demais superfícies fica entre 6,58:1 e 7,45:1 no normal e entre 5,90:1 e 6,74:1 no hover).
- **`index.html`:** assets em `?v=20261215k`.
- **Validação:** fixture temporária fora do Git com 213 textos/placeholders, todos aprovados e hover real conferido; no app real, `#/`, `#/buscar`, `#/buscar?aba=mcs`, batalha pública (ranking, edição 1, campeões e histórico anual), perfil público do MC (geral e histórico), `#/entrar`, `#/cadastro`, `#/senha` e 404 passaram com 0 falhas, sem erros no console e sem requisições com erro. Em 360 px, home, busca, entrar, cadastro e redirecionamento de `#/aguardando` ficam sem rolagem horizontal (`scrollWidth = innerWidth = 360`). **349 testes passando** (`node --test`).
- **Publicação (16/12/2026):** com o "ok" de Arthur, o commit `ac6b85c` foi enviado; o run `49831201159` concluiu com sucesso e o site passou a servir `?v=20261215k`. Conferido no site publicado: `index.html` e CSS com a versão nova e as regras corrigidas; home, busca, busca de MCs, batalha pública (ranking e edição 1), perfil público do MC, entrar, cadastro, senha e 404 com 0 falhas de contraste e sem erros no console; no cartão de conta publicado, botões e placeholders aprovados no normal e no hover (pior caso 5,30:1); em 360 px, home, entrar e cadastro sem rolagem horizontal (`scrollWidth = innerWidth = 360`).

### Perfis públicos em cartaz de papel (16/12/2026, publicado)

Arthur pediu para aplicar nos perfis públicos de batalha e de MC a mesma estética dos cards da página principal e da conta: papel creme com meio-tom, borda de tinta, sombra dura azul e fita adesiva.

- **`css/telas.css`:** no bloco final "Perfis públicos de batalha e MC: cartazes de papel", `.publico__ano`, `.publico__totais`, `.publico__campanhas`, `.publico__aviso`, `.mc-geral__batalha` e `.mc-geral__historico` passaram a usar papel `--papel` com meio-tom, borda de tinta, sombra dura e texto em tinta; a fita adesiva (`::after`) entrou em `.publico__ano`, `.mc-geral__batalha` e `.mc-geral__historico` (encurtada em `@media (max-width: 640px)`) e `.publico__aviso` ficou sem fita, com sombra azul de 8 px. `.publico__fase`, `.publico__duelo` e o bracket público (`.publico__edicao-detalhe .chave-conf`, `.chave-slot` e placar desabilitado legível) viraram cartazes de papel, com os selos ajustados ao fundo claro (`.selo--verde` em `--verde-escuro`, `.selo--neon` azul com texto em papel, `.selo--demo` ouro com tinta) e a final com sombra dourada. `.publico__numero` virou ficha `#FFFCF5` com borda superior azul, as tabelas de totais/campanhas/histórico e os blocos do perfil geral do MC (temporadas encerradas, histórico importado, títulos e links) foram ajustados, e `.publico .estado` (inclusive o de erro) virou cartaz de papel.
- **`index.html`:** assets em `?v=20261216a`.
- **Validação:** auditoria de contraste no navegador (WCAG AA) com 0 falhas na batalha pública (ranking 56 textos, edições 26, detalhe da edição 67, campeões 24, histórico anual 16), no perfil do MC (geral 30, histórico 14), no MC dentro da batalha (33), nos avisos/estados vazios (8 a 16) e nas fixtures fora do Git `publico-fixture.html` (230), `publico-historico-fixture.html` (histórico 35 e campeões 25), `preview-mc-geral.html` (geral 26 e histórico 37) e `ajuste-publico-fixture.html` (32). **349 testes passando** (`node --test`). Em 360 px, todas as rotas reais e fixtures ficam sem rolagem horizontal (nenhum elemento ultrapassa 360 px; `scrollWidth` = 345 com barra de rolagem ou 360 sem) e a fita não cobre os títulos.
- **Publicação (16/12/2026):** o commit `32b7afa` foi enviado ao GitHub (`311053a..32b7afa`); conferido por HTTP que `https://bomfasopoeta.github.io/valerank/index.html` já serve `?v=20261216a`.

### Login social — somente Google (16/12/2026, local, não publicado)

Arthur pediu login direto somente com Google e ativou o provedor no Supabase. O login social do site funciona somente com Google; credenciais e segredos ficam apenas nos painéis do Google Cloud e do Supabase.

- **Banco (`sql/19_login_social_perfil.sql`):** adiciona `public.perfis.perfil_completo` (padrão `true`), recria o trigger de cadastro para ler nome de `nome`, `name` ou `full_name` e marcar `perfil_completo = false` quando não há `tipo_conta` válido, e cria `public.completar_cadastro_social(p_nome, p_batalha, p_tipo_conta)`, restrita ao próprio usuário autenticado enquanto o perfil está incompleto e o papel em `pendente`/`mc_pendente`. A conta social continua pendente de aprovação manual; a função registra a conclusão na auditoria. O script 19 é seguro para reexecutar e validado no PGlite junto com os scripts 01–19 (trigger, RPC, auditoria, erros, recusa sem sessão, conta já aprovada e grants `authenticated = true`/`anon = false`). **Aplicado no Supabase** e confirmado em 16/12/2026 pela RPC `completar_cadastro_social`: existe e responde `401`/`42501 permission denied` para `anon`.
- **Cliente:** `js/core/oauth.js` (provedor Google, URL de retorno, leitura de retorno na query/fragmento, limpeza da URL, tradução de erros, `urlAposRetornoOAuth`), `js/oauth.js` (troca do código PKCE antes de limpar a URL e mensagem pendente), `js/auth.js` (`entrarComProvedor` com pré-checagem de `/auth/v1/settings`, `trocarCodigoOAuth`, `completarCadastroSocial`), `js/supabase.js` (`flowType: 'pkce'` mantendo `detectSessionInUrl: false`), `js/guards.js` (`perfilIncompleto`, rota `/completar-cadastro` e redirecionamentos), `js/estado.js` (fallback quando `perfil_completo` ainda não existe), `js/app.js` (processa o retorno OAuth antes do roteador e registra a rota), `js/ui/auth-social.js`, `js/ui/acoes-sociais.js`, `js/ui/escolha-conta.js` e `js/telas/completar-cadastro.js`; `js/telas/entrar.js`, `js/telas/cadastro.js` e `js/ui/layout.js` foram atualizados. `css/telas.css` ganhou `.auth-social*`, `.botao--social` (48 px, papel, sem logos) e `.tela-auth__conta`; `index.html` está em `?v=20261216b`.
- **Comportamento:** há um único botão social (Google) em `#/entrar` e `#/cadastro`, sem logos. Se o provedor não estiver ativo no Supabase, o botão mostra "O login com Google ainda não foi ativado neste site" sem abrir página JSON de erro. Retornos de erro (`?error=...`, `?error_code=...` ou `#error=...`) são limpos da URL e exibidos em `[data-erro-social] role="alert"`. A troca do código acontece antes de limpar a URL, porque o auth-js lê `sb_flow_id` do `location.href`. A limpeza usa `history.replaceState` com `#/entrar` (evita o `hashchange` que disparava um segundo render e apagava a mensagem de erro). O primeiro acesso social cai em `#/completar-cadastro`; ao concluir, a conta segue para `#/aguardando`. Se o admin aprovar antes da conclusão, a conta sai do onboarding — orientação registrada no guia.
- **Documentação:** `docs/LOGIN-SOCIAL.md` com os passos manuais (SQL 19, URL Configuration, Google Cloud, ativação no Supabase com as opções avançadas desligadas, teste e reversão); atualizados `README.md`, `sql/README.md` e `PROGRESSO.md`.
- **Testes:** `tests/oauth.test.js` e `tests/auth-social.test.js` cobrem somente Google (um botão, provedor Google válido, mensagens com Google); ampliados `tests/validacao-auth.test.js` e `tests/guards.test.js`. **367 testes passando** (`node --test`), sem afrouxar nenhum teste.
- **Validação no browser local (16/12/2026):** em 360×800 e 1296×846, `#/entrar` e `#/cadastro` mostram um único botão Google com 48 px de altura (271,22 px em 360 e 415,22 px em 1296), sem logos, divisor correto e sem rolagem horizontal (`scrollWidth = 360` em 360 px e 1281 px de largura útil em 1296 px), sem elementos fora da viewport e sem erros no console. Contraste: botões 18,40:1, divisor 8,44:1 e erro 5,44:1 (WCAG AA). O clique em **Continuar com Google** passou pela autorização da Supabase e abriu a tela "Fazer login nas Contas do Google" ("Prosseguir para ValeRANK") com o `client_id` do Google configurado, `redirect_uri=https://yqsqllbhtyuasjnbealq.supabase.co/auth/v1/callback`, `response_type=code` e `scope=email+profile`. O login real não foi concluído pelo agente porque depende da conta Google de Arthur. Callbacks `?error=access_denied`, `?error_code=provider_disabled`, `#error=access_denied` (com recarga completa) e `?code=fake-code` limparam a URL, mantiveram `#/entrar` e exibiram a mensagem em `role="alert"` (cancelamento e provedor desativado citando Google; código inválido com aviso de pedido expirado). O onboarding `#/completar-cadastro` sem sessão redirecionou para `#/entrar?destino=%2Fcompletar-cadastro`; renderizado por importação direta em 360 px, mostrou radios sem pré-seleção, batalha oculta/obrigatória conforme o tipo, rótulo "Seu nome"/"Nome de MC", erros de validação sem rede e sem rolagem horizontal. O provedor Google está ativo no Supabase (`external.google = true`, `external.email = true`, `mailer_autoconfirm = true`; demais provedores sociais desativados). **Ainda não testado com uma conta Google real.**
- **Teste real de Arthur (16/12/2026):** o primeiro teste parou em "Access blocked: ValeRANK can only be used within its organization" (erro `org_internal`), porque o app estava com **User type = Internal** no Google Auth Platform. Depois de publicar a Política de Privacidade, o teste seguinte mostrou "Access blocked: yqsqllbhtyuasjnbealq.supabase.co can only be used within its organization", indicando que o Branding/External ainda não estava salvo no projeto do Client ID colado no Supabase. Com o Google Auth Platform ajustado (Client ID correto no Supabase, Branding com `ValeRANK`/e-mails/URLs/domínio e app publicado), **Arthur confirmou o login real com Google funcionando em 16/12/2026**. Nenhuma mudança de código foi necessária.

### Política de Privacidade e Branding do Google (16/12/2026, publicado)

- **Requisito do Google:** depois de Arthur avançar no Google Cloud, a mensagem passou a ser: "Para mudar o aplicativo para o modo de produção externa, é necessário fornecer um nome de aplicativo válido, e-mail de suporte e os URLs da página inicial e da Política de Privacidade. Insira as informações que estão faltando para continuar. Acesse a página de branding para concluir a configuração do aplicativo." É exigência da aba **Branding** do Google Auth Platform para app External em produção, não erro do ValeRANK. O guia oficial também exige que a Política de Privacidade fique no mesmo domínio da home, seja linkada na home e no consent screen e informe como o app acessa, usa, armazena e compartilha dados do usuário Google.
- **`privacidade.html`:** página estática em pt-BR, sem JS e sem logo/ícone, no visual "Cartaz de rua" (cartaz de papel com fita e sombra azul), reutilizando tokens, base e fontes self-hosted, com CSP própria. Conteúdo: responsável (administrador do ValeRANK, contato pelo Instagram `@bomfasopoeta`), dados coletados (conta, login Google, batalhas/edições/ranking, importações e auditoria), uso e bases legais da LGPD, seção de login Google com escopos `email` e `profile` e declaração de conformidade com a Política de Dados do Usuário dos Serviços de API do Google incluindo Uso Limitado, revogação em `myaccount.google.com/permissions`, o que fica público, compartilhamento (Supabase, Google, GitHub Pages e autoridades), armazenamento local/session, retenção, segurança (HTTPS/RLS/chave publicável), direitos LGPD, crianças/adolescentes, mudanças e contato.
- **Home:** `index.html` ganhou no rodapé estático o bloco `.rodape__identidade` e o link **Política de Privacidade** (`./privacidade.html`), visível em todas as rotas do site. Assets atualizados para `?v=20261216c` (4 CSS + `js/app.js`); `css/base.css` estiliza o rodapé e `css/telas.css` contém `.legal__*`.
- **Validação no navegador (16/12/2026):** `http://localhost:8080/privacidade.html` em 360×800 e 1296×846 carregou os 4 CSS e as 4 fontes, sem script e sem erros no console; 13 seções, índice com 13 âncoras e link de contato; sem rolagem horizontal (`scrollWidth = 360` em 360 px e 1281 com a barra em 1296 px; nenhum elemento fora da viewport); 0 falhas de contraste em 102 textos (WCAG AA); o botão "Falar pelo Instagram" foi corrigido para 5,09:1 (papel sobre azul) e sem sublinhado; a âncora `#google` deixou o título 15 px abaixo do cabeçalho fixo; o clique no link do rodapé da home em 360 px abriu `privacidade.html` com HTTP 200. Rodapé da home em 1296 px com marca/texto à esquerda e link de 44 px de altura à direita.
- **Testes:** `tests/privacidade.test.js` criado (home linka a política; página estática em pt-BR com LGPD, Uso Limitado, revogação, contato, `aria-current` e sem `<script>`; os 4 CSS com a mesma versão `?v=` da home); **370 testes passando** (`node --test`), sem afrouxar nenhum teste.
- **Contato:** e-mail público confirmado por Arthur em 16/12/2026: `arthurnbomfim07@gmail.com`, usado na política junto com o Instagram `@bomfasopoeta` (seções 1, 10 e 13 e botão "Enviar e-mail"). O **User support email** do Google é escolhido no painel do Google Cloud e não vai para o repositório. O nome do controlador não foi incluído; a política identifica o administrador do ValeRANK.
- **Publicação (16/12/2026):** depois do "ok" de Arthur, os commits locais (`32b7afa..741aaac`) foram enviados ao GitHub. Conferido por HTTP e no navegador no site publicado: `https://bomfasopoeta.github.io/valerank/privacidade.html` responde `200` com título "Política de Privacidade — ValeRANK", 4 links `mailto:arthurnbomfim07@gmail.com`, Instagram `@bomfasopoeta` e sem rolagem horizontal; a home publicada serve `?v=20261216c` nos 4 CSS e o link **Política de Privacidade** visível no rodapé. No site publicado, `#/entrar` mostra **Continuar com Google** (48 px, sem Apple, sem rolagem horizontal). Em 16/12/2026 Arthur concluiu o Google Auth Platform e confirmou o login real com Google funcionando. Ordem concluída: publicar o pacote -> preencher o Branding no Google Cloud com as URLs públicas -> clicar em **Publish app** -> testar o login real.

### Edição avulsa, ranking anual e títulos em destaque do MC — parte 1 (16/12/2026, local, não publicado)

- [x] **`sql/20_edicao_avulsa_destaques_mc.sql`:** cria `public.edicoes.avulsa`/`rotulo`, a trava `edicoes_tipo_coerente` (normal com temporada e número ≥ 1; avulsa sem temporada/número e rótulo de 1 a 80 caracteres), o índice parcial de avulsas, o ramo avulsa em `salvar_edicao`/`publicar_edicao`, a tabela `public.destaques_mc` (RLS restrita ao próprio MC) e as RPCs `listar_titulos_do_mc()`, `salvar_destaques_mc(uuid[], uuid[])` e `listar_destaques_do_mc_publico(uuid)`. A função pública filtra batalhas ativas/não excluídas, títulos ativos/não cancelados/sem resultado, valida posse dos títulos do MC e devolve o tipo calculado (corrigido durante a validação: a função de listagem pública referenciava uma coluna `d.tipo` inexistente). O select final confere colunas, tabela, funções e grants (`anon_le_destaques = true`, `anon_lista_titulos = false`).
- [x] **Backup (`sql/15` e `sql/16`):** exportação inclui `avulsa` e `rotulo` e ordena normais por número/avulsa por rótulo; restauração valida o rótulo da avulsa (1 a 80, normalizado), recusa avulsa com número/temporada e insere os novos campos. Ordem obrigatória no Supabase: rodar o **20** e depois reexecutar **15** e **16**.
- [x] **Validação PGlite:** scripts 01–14 → 20 → 15–19 aplicados; 15, 16 e 20 reaplicados com sucesso; testados salvar/publicar avulsa sem temporada, recusa de normal em temporada encerrada, duplicidade de número, coerência da trava, títulos do sistema/histórico, destaques, posse negada a outra conta, título cancelado fora do público, exportação/restauração com avulsa e recusa de backup inválido.
- [x] **Núcleo:** `js/core/edicao.js` (`ehEdicaoAvulsa`, `rotuloEdicao`, `parametroEdicaoPublica`, validação da avulsa, `resumoPublicacao` sem exigir temporada aberta para avulsa), `js/core/publico.js` (ordenação estável de normais/avulsas, exclusão da avulsa fora do ranking anual, campeões com rótulo), `js/core/mc-publico.js` (títulos do sistema, avulsas com melhor campanha por conta e fora do ranking, histórico com seções de títulos e avulsas).
- [x] **Dados e telas:** `js/dados/edicao.js`, `js/dados/publico.js` e `js/dados/mc.js` com os campos novos (fallback legado em `42703`) e RPCs de destaques; assistente `js/telas/batalha-edicao.js`/`-html.js` com tipo normal/avulsa, campo “Edição” livre, checkbox “Conta pontos no ranking anual”, textos dinâmicos e resumo; lista de edições com selos e exclusão pelo rótulo; página pública com nota do ranking anual e selos “Pontua no anual”/“Fora do ranking”; perfil público do MC com “Títulos em destaque” na aba Geral e “Títulos do sistema”/“Edições avulsas” no Histórico; painel “Meu perfil de MC” com checkboxes de destaques e botão “Salvar destaques”.
- [x] **CSS e assets:** `css/telas.css` com estilos de destaques, selos e blocos do perfil; `index.html` nos 5 assets em `?v=20261216d`.
- [x] **Testes:** `tests/avulsa-destaques.test.js` criado e `tests/edicao-html.test.js` atualizado (Nova edição liberada sem temporada); **383 testes passando** (`node --test`), nenhum teste afrouxado.
- [x] **Prévia visual:** fixture temporária fora do Git com lista de edições, assistente passo 1/6, ranking anual, campeões, perfil do MC na batalha, perfil público do MC (Geral/Histórico) e painel de destaques; em 360×800 e 1280×900 sem rolagem horizontal (`scrollWidth = innerWidth`) e sem erros no console. **Ainda não testado com dados reais no Supabase** (depende do SQL 20).
- [x] **Documentação:** `sql/README.md` com a seção do SQL 20, a ordem especial 20 → 15/16 e as regras da avulsa/destaques; `PROGRESSO.md` atualizado.
- [x] **Arthur no Supabase:** rodou o `sql/20_edicao_avulsa_destaques_mc.sql` final em 16/12/2026 (colunas `avulsa`, `rotulo`, `sorteio_fases`, `conta_pontos` e RPCs presentes) e reexecutou `sql/15_backup_exportacao.sql` e `sql/16_backup_restauracao.sql`; o JSON exportado real já contém os campos novos.
- [x] **Teste real (localhost, 16/12/2026):** duas edições avulsas criadas e publicadas de ponta a ponta na Batalha Teste Etapa 4, com ranking anual/temporada, campeões, perfil/histórico dos MCs e backup real conferidos; detalhes na seção de testes reais abaixo.
- [ ] **Publicação:** falta Arthur conferir e dar o “ok” para enviar os commits locais ao GitHub Pages.

### Sorteio em todas as fases — parte 2 (16/12/2026, local, não publicado)

- [x] **Banco (`sql/20` final):** `public.edicoes.sorteio_fases` (booleano `not null default false`), `salvar_edicao` grava a flag no insert/update/auditoria e `publicar_edicao` recusa publicar quando `sorteio_fases` está marcado e algum vencedor de `primeira`/`segunda`/`semifinal` não aparece como lado da fase seguinte (`No sorteio em todas as fases, todo vencedor precisa aparecer na fase seguinte.`). O select final mostra `coluna_sorteio_fases = true`.
- [x] **Backup (`sql/15` e `sql/16`):** exportação inclui `sorteio_fases` por edição e restauração grava o campo (padrão `false` quando ausente).
- [x] **Validação PGlite:** `check20.mjs` confirmou flag persistida, tipo inválido recusado, publicação com vencedores remapeados manualmente, recusa de lado que não venceu a fase anterior e round-trip de exportar/restaurar com avulsa e sorteio.
- [x] **Núcleo:** `js/core/edicao.js` (`montarEstruturaChave`/`anotarEstrutura`/`anotarSemEstrutura` com `sorteioFases`, `validarSorteioDasFases`, `sincronizarVencedores` sem propagação por posição no sorteio, `resumoPublicacao` com a pendência do sorteio).
- [x] **Dados:** `js/dados/edicao.js` e `js/dados/publico.js` leem `sorteio_fases` com fallback legado `42703` e normalizam a flag.
- [x] **Telas:** passo 2 troca “Lados por confronto” pelo checkbox; passo 4 renderiza selects de sorteio nas fases seguintes (bloqueados enquanto a fase anterior não fecha, opções já usadas desabilitadas, escolha inválida destacada e removida ao trocar), `ligarSorteioFases` controla placar/rótulos/W.O. e `preencherSlots` lê os selects; passo 6 mostra “Sorteio”; página pública anota a estrutura com `sorteioFases` e mostra “Sorteio em todas as fases” na meta.
- [x] **CSS e assets:** `css/telas.css` com `.chave-slot__sorteio` (largura total, fonte compacta, `text-overflow` e variante de escolha inválida em `--erro`) e regra própria para a chave de 16; `index.html` e `privacidade.html` nos assets em `?v=20261216e`.
- [x] **Testes:** `tests/sorteio-fases.test.js` criado (18 testes: estrutura, fallback, sincronização normal vs sorteio, validação 8/16/repescagem/pré-fase, resumo, renderização dos selects, assistente e página pública, interação de `ligarSorteioFases`); **401 testes passando** (`node --test`), nenhum teste afrouxado.
- [x] **Prévia visual e interação:** fixture temporária fora do Git conferida no Chrome em 360×800 e 1280×900 (passo 2, passo 4 com chave de 8 e de 16, select inválido em vermelho, opções usadas desabilitadas, fase seguinte bloqueada, detalhe público somente leitura); interação real de `ligarSorteioFases` testada via `localhost:8080`; sem rolagem horizontal da página e sem erros no console.
- [x] **Documentação:** `sql/README.md` atualizado (coluna `sorteio_fases`, regras do sorteio, ordem 20 → 15/16 e aviso de reexecutar 07/08 → 20 → 15/16) e `PROGRESSO.md` atualizado.
- [x] **Arthur no Supabase:** rodou o `sql/20_edicao_avulsa_destaques_mc.sql` final em 16/12/2026 (`coluna_sorteio_fases = true`) e reexecutou `sql/15_backup_exportacao.sql` e `sql/16_backup_restauracao.sql`.
- [x] **Teste real (localhost, 16/12/2026):** edição avulsa “Teste sorteio 16/12” marcada com sorteio, publicada com semifinais e final preenchidas só por vencedores da fase anterior e chave pública somente leitura conferida; detalhes na seção de testes reais abaixo.
- [ ] **Publicação:** falta Arthur conferir e dar o “ok” para enviar os commits locais ao GitHub Pages.

### Testes reais das partes 1 e 2 (16/12/2026, localhost com o organizador real)

- **Ambiente e base:** `node dev-server.js` em `http://localhost:8080`, sessão real do organizador de Arthur no Chrome (nome “Teste Etapa 4”, `papel: "organizador"`), **401 testes locais passando** (`node --test`), `git diff --check` limpo e `check20.mjs` no PGlite com `CHECK20 OK`.
- **Teste real 1 — avulsa com sorteio e pontos no anual (`fd9b0df8-ca7e-469c-95e6-ec55bb991359`, “Teste sorteio 16/12”, Batalha Teste Etapa 4):** passo 1 em “Avulsa (sem temporada)” com rótulo livre e “Conta pontos no ranking anual” marcado; passo 2 com “Sorteio em todas as fases” no lugar de “Lados por confronto”; passo 4 com 7 confrontos (4 na primeira fase com nomes livres e 3 nas fases seguintes por selects de vencedores). Os selects desabilitaram opções já usadas na mesma fase, liberaram o placar só do espaço escolhido, atualizaram o rótulo (`Bomfim`/`Espaço 2`), bloquearam a final enquanto a semifinal não fechou e, depois de salvar a semifinal, ofereceram exatamente os 2 vencedores (Bomfim/MC 4) na final. Passo 5 com campeão Bomfim e vice MC 4; passo 6 com “Avulsa (sem temporada)”, “Sorteio: Em todas as fases”, “Conta pontos: Sim · ranking anual”, pontos Bomfim 10/3, MC 4 7/2, Dir A 4/1, Dup B2 4/1, Sete A/Dez E/Dez C/Dir G 1/0, zero pendências; publicada (`versao: 8`, `publicada_em 2026-12-17T01:34:55.552018+00:00`). Público: lista com “PONTUA NO ANUAL” e campeão Bomfim; detalhe com “Sorteio em todas as fases”, 7 confrontos e 0 selects; ranking anual passou a Bomfim 20/6, MC 4 13/3, Dir A 8/2, Dup B2 7/1, Sete A/Dez E/Dez C/Dir G 2/0 (Temporada 1 inalterada); Campeões com “Teste sorteio 16/12” e “Títulos por MC: Bomfim 2”; perfil do Bomfim no Histórico com “Títulos do sistema” e “Edições avulsas”, e detalhe anual com 20 pts, 6 twolalas, 2 títulos, 0 vices, 2 participações.
- **Teste real 2 — avulsa sem sorteio e fora do ranking (`5d9b98cc-ff19-4353-946f-8cada0ca5091`, “Teste avulsa fora 16/12”, Batalha Teste Etapa 4):** passo 1 em “Avulsa” com “Conta pontos no ranking anual” desmarcado; passo 2 com “Sorteio em todas as fases” desmarcado e sem select de lados; passo 4 com 8 slots livres na primeira fase e fases seguintes auto-preenchidas por posição, 0 selects de sorteio; confrontos decididos (Bomfim 2–0 Dez C, Dir A 2–0 Dir G, Dup B2 2–0 Dez E, MC 4 2–0 Sete A, semifinais Dir A e MC 4 vencedores por 2–0, final Dir A 2–0 MC 4); passo 6 com “Sorteio: Não · vencedor pela posição”, “Conta pontos: Não · fora do ranking”, tabela de pontos zerada (Dir A campeão 3 twolalas, MC 4 vice 2, semifinalistas 1, demais 0), zero pendências; publicada (`versao: 8`, `publicada_em 2026-12-17T01:49:10.873024+00:00`). Público: lista com “FORA DO RANKING” e campeão Dir A; detalhe sem “Sorteio em todas as fases” e sem selo de pontos, 7 confrontos e 0 selects; ranking anual inalterado (descrição agora cita “1 avulsa sem pontos fica fora do ranking”), Temporada 1 inalterada; Campeões com 3 itens e “Títulos por MC” Bomfim 2 / Dir A 1; perfil do Dir A com “Teste avulsa fora 16/12 FORA DO RANKING” nas Edições avulsas e o detalhe anual excluindo a avulsa sem pontos (8 pts, 2 twolalas, 0 títulos, 2 participações; linhas Edição 1 e Teste sorteio 16/12).
- **Backup real:** `exportarBatalha('8c53a113-bc21-48d4-94c6-6f236d75cc69')` devolveu 18.812 bytes (`gerado_em 2026-12-17T01:52:02.763713+00:00`) com **5 edições**: Edição 1 publicada, Edições 2 e 3 em rascunho intactas, e as duas avulsas publicadas; todas com as chaves `sorteio_fases`, `avulsa`, `rotulo` e `conta_pontos` no JSON.
- **Restauração:** a chamada real de `previa_restauracao_backup` com a conta de organizador devolveu `42501` “Só o administrador pode restaurar backup.” (guarda conferida na real); a restauração completa com admin foi validada no PGlite e ainda não foi executada no Supabase real.
- **Responsividade:** as prévias a 360 px já tinham sido validadas; no Chrome real a janela não desce de ~500 px (limite da janela no `resize_page`), então a lista de Edições foi conferida em 500×800 sem rolagem horizontal (`scrollWidth 485 = clientWidth 485`) e sem elementos estourando; viewport restaurado para 1296×846.
- **Observação 401 (fora das partes 1 e 2):** num momento a aba pública mostrou `erroPerfil` cacheado (42501 em `perfis`) e o link “Perfil” apontou para `#/perfil-indisponivel`; num reload limpo o estado voltou a `perfil: "organizador"` e o erro não reproduziu. Indício de corrida de sincronização de sessão entre abas do `@supabase/supabase-js@2.120.0` (callback de `onAuthStateChange` → `getSession()` sem token naquele instante) em código do login social. Sugestão: não guardar `erroPerfil` em cache e/ou repetir a sincronização quando houver `erroPerfil`, adiando o callback de `observarSessao` com `setTimeout(0)`. O sourcemap bloqueado por CSP e o favicon 404 são inofensivos.
- **Edições de teste criadas (não excluir sem confirmação de Arthur):** `fd9b0df8-ca7e-469c-95e6-ec55bb991359` (“Teste sorteio 16/12”) e `5d9b98cc-ff19-4353-946f-8cada0ca5091` (“Teste avulsa fora 16/12”), além das já existentes Edição 1 publicada, Edição 2 (`2a2d951a-182c-40bb-98c9-e6635ad27568`) e Edição 3 (`59d28655-56bb-4e11-a872-8952dc25bfa6`) em rascunho.

## Pendente

- [x] Arthur testar **Revogar** e **Liberar** na conta “Teste Diagnostico”.
- [x] Arthur testar **Recusar** e **Liberar** na conta “Teste Fluxo”.
- [x] Conferir a auditoria das ações do painel.
- [x] Testar a senha provisória (`99_senha_provisoria.sql`).
- [x] Apagar as contas fictícias e limpar a auditoria de teste.
- [x] Publicar a etapa 3 no GitHub Pages em 08/12/2026.
- [x] Arthur testou a etapa 4 com a conta dele: criar batalha, enviar foto, salvar regras, criar temporada, adicionar co-organizador, aprovar conta, transferir responsabilidade e desativar/reativar.
- [x] Retestar excluir e restaurar depois da correção do handler: passou em 08/12/2026.
- [x] Conferir o upload e a leitura real da foto no bucket `batalhas` com uma conta de equipe: foto pública respondeu `200` com `image/png`.
- [x] Publicar a etapa 4 no GitHub Pages em 08/12/2026, depois do “ok” de Arthur.
- [x] Publicar a etapa 5 no GitHub Pages em 08/12/2026, depois do “ok” de Arthur.
- [x] Integrar o motor ao registro de edição na etapa 6 (telas e controlador prontos localmente).
- [x] Etapa 6: Arthur rodar de novo o `sql/07_edicoes_confrontos.sql` (a versão final aceita lados nulos e a estrutura inicial sem lados) e testar o fluxo no navegador.
- [x] Etapa 6: Arthur rodar `sql/08_mc_repetido_edicao.sql` — rodado em 08/12/2026; o banco segue permissivo, mas o cliente agora bloqueia MC repetido e mantém a melhor campanha só para dados antigos.
- [x] Etapa 6: commitar o bracket 1-2/3-4, a lista de nomes com os vencedores da pré-fase, a regra de um MC por lado, a conta de MCs distintos e o resumo do passo 5; publicado no GitHub Pages em 08/12/2026 depois do “ok” de Arthur.
- [x] Etapa 6: manter a chave de 16 dentro do cartão, compactar as colunas e publicar a correção no GitHub Pages em 08/12/2026.
- [x] Etapa 6: publicar a correção do placar dentro do card e dos nomes das fases acima das colunas em 08/12/2026.
- [x] Etapa 6: publicar a remoção dos rótulos “Lado 1/2” da chave e dos demais textos da interface em 09/12/2026.
- [x] Etapa 7: Arthur testou busca, abas, estados vazios e o layout no celular; deu o “ok” e a etapa foi publicada em 09/12/2026.
- [x] Contas de MC: Arthur rodou `sql/09_contas_mc.sql` e `sql/10_vinculos_mc.sql` no SQL Editor e conferiu os selects finais em 09/12/2026.
- [x] Contas de MC: teste ponta a ponta no banco real (cadastro, aprovação, busca, pedido, fila e resumo) funcionou em 09/12/2026; publicado no GitHub Pages no mesmo dia.
- [x] Cidade do MC: SQL 11 já aplicado no Supabase; conferido pela API em 14/12/2026 (as cinco funções existem e os grants estão corretos).
- [x] Cidade do MC: teste ponta a ponta no banco real confirmado por Arthur em 14/12/2026.
- [x] Cidade do MC: publicado no GitHub Pages em 14/12/2026 (`?v=20261209f`).
- [x] Aba de MCs: implementar a lista de nomes, a busca local, o desvínculo de conta e a união de duplicados no cliente e no `sql/12_aba_mcs.sql`; **239 testes passando** em 14/12/2026.
- [x] Aba de MCs: SQL 12 aplicado no Supabase; conferido pela API em 15/12/2026 (as três funções existem e recusam `anon` com `42501`).
- [x] Aba de MCs: testes reais feitos pelo agente em 15/12/2026 com a sessão do organizador responsável — lista, busca, aprovação, desvínculo, re-vínculo, união com nome de teste e bloqueios; corrigido o nome exibido no diálogo de união.
- [x] Aba de MCs: em 15/12/2026, com fixture no banco real, testados união movendo lado/MVP/pedidos/apelidos e aviso de edições repetidas, bloqueios de contas diferentes e mesmo lado, passagem de conta/pedido, cancelamento de pedido de outra conta, admin só acompanhando na batalha real e admin co-organizador gerenciando no fixture.
- [x] Aba de MCs: Arthur rodou `tmp/limpar_teste_aba_mcs.sql` em 15/12/2026; resultado `batalhas_fixture = 0`, `auditoria_fixture = 0`, `mcs_batalha_real = 85` e `nomes_vinculados_conta_bomfim = 1`, e a API confirmou a batalha real com 85 MCs e “Bomfim” vinculado à conta Bomfim (Santa Branca, SP), sem pedidos pendentes e só com o histórico aprovado/cancelado.
- [x] Aba de MCs: publicada no GitHub Pages em 15/12/2026 depois do “ok” de Arthur (commits `7b10a03..ad149d6`, run `49557896882` com sucesso). Conferido por HTTP: `index.html` em `?v=20261214a`; `js/telas/batalha-mcs.js` com `dataset?.nome` e as RPCs; `js/telas/mc-html.js` com `data-nome`, `data-desvincular` e o formulário de união; `js/core/mc.js`, `js/dados/mc.js` e `css/telas.css` com as funções e estilos novos. No navegador publicado, a página pública de “Batalha Teste Etapa 4” abriu com ranking e cidade do Bomfim, e a home abriu sem erros no console e sem rolagem horizontal.
- [x] Etapa 8: parser do histórico de títulos e dos rankings anual/temporada implementado em `js/core/importador.js`; tela de revisão, controlador, SQL 14, aba **Importar** e integração pública também prontos em 15/12/2026; **297 testes passando**.
- [x] Etapa 8: Arthur rodou `tmp/limpar_teste_importador.sql` em 15/12/2026; resultado todo zerado (batalha, importações, títulos, rankings, MCs, temporadas e auditoria) e batalha real intacta com 85 MCs e 0 importações.
- [x] Etapa 8: publicada no GitHub Pages em 15/12/2026 depois do “ok” de Arthur (commits `b090a31..c31cbcf`, run `49620626219`, `?v=20261215b`), conferida por HTTP e no navegador.
- [ ] Etapa 8: calibrar o parser quando Arthur conseguir mais textos reais.
- [x] Etapa 9: Arthur rodou `sql/15_backup_exportacao.sql` e `sql/16_backup_restauracao.sql` no Supabase em 15/12/2026; o select do 16 mostrou as sete funções.
- [x] Etapa 9: teste real em 15/12/2026 — backup da batalha (20 KB) e backup geral (22 KB), prévia com 85 MCs/1 temporada/2 edições/3 perfis ignorados, confirmação errada bloqueada, restauração da cópia `024cb72c-f597-4b8a-861d-3581921aa995`, ranking e edições públicas idênticos, JSON da cópia igual ao original exceto `foto_path`, batalha real intacta. O desfazer de importação restaurada ficou coberto só no PGlite (a batalha real tem 0 importações).
- [x] Etapa 9: cópia de teste apagada de vez com SQL em 15/12/2026 (select final: `copias_restauradas = 0`; batalha real com 85 MCs e 2 edições); o admin lista só a batalha real.
- [x] Etapa 9: publicada no GitHub Pages em 15/12/2026 depois do “ok” de Arthur (commits `0e92c7d..b383538`, run `49630772780`, `?v=20261215c`), conferida por HTTP e no navegador.
- [x] Etapa 9: revisão final do prompt (seções 5, 7, 11 e 13) feita em 15/12/2026; a única diferença encontrada foi a exclusão de batalha, que usa confirmação simples em vez de pedir a digitação do nome (seção 11). **Arthur decidiu em 15/12/2026 manter a confirmação simples**, porque a exclusão é lógica e reversível pelo administrador.
- [x] Publicar uma edição real (ou de teste) para o ranking público sair do estado vazio e ser conferido no site — a batalha real já tem edição publicada e o ranking foi conferido no site em 15/12/2026.
- [x] Ajustes manuais: Arthur rodou `sql/13_ajustes_mc.sql` no SQL Editor em 15/12/2026 e o fixture `tmp/teste_ajustes_agente.sql`; o select final confirmou as funções/políticas e os 3/6/6/1/0 do fixture.
- [x] Ajustes manuais: testes reais feitos pelo agente em 15/12/2026 com a sessão administrativa (admin co-organizador do fixture) — criar, editar, cancelar edição, excluir, união movendo ajuste, temporada encerrada bloqueando, admin só lendo na batalha real/B, ranking/detalhe público, “Copiar ranking”, 360 px, recusa de `anon` e ausência de vazamento de motivo/autor; o SQL 13 também normaliza o motivo.
- [x] Ajustes manuais: Arthur rodou `tmp/limpar_teste_ajustes.sql` em 15/12/2026 e confirmou a limpeza; a API confirmou fixture zerado e batalha real intacta (85 MCs, 0 ajustes).
- [x] Ajustes manuais: publicados no GitHub Pages em 15/12/2026 depois do “ok” de Arthur (commits `cbd58f6..350f9ef`, run `49579814403` com build/deploy/Supabase Preview success, deployment `8572464753`, `?v=20261215a`). Conferido por HTTP e no navegador: assets novos, página real em 360 px sem rolagem horizontal e fixture retornando “Batalha não encontrada”.
- [x] Redesign "Cartaz de rua": revisado com Arthur e publicado no GitHub Pages em 15/12/2026 junto com o perfil geral do MC (run `49677474967`, `?v=20261215g`); home conferida no site publicado.
- [x] Perfil geral do MC: Arthur rodou `sql/17_perfil_publico_mc.sql` no SQL Editor do Supabase em 15/12/2026 e o select final confirmou `funcao_perfil_publico = true` e `anon_le_perfil_publico = true`.
- [x] Perfil geral do MC: perfil real do Bomfim testado no localhost em 15/12/2026 nas abas Geral e Histórico, em 1281 px e 360 px, sem erros no console e sem rolagem horizontal; o select da cidade do DDD 12 foi conferido com o renderer real em 1281 px e 360 px (39 opções, "Santa Branca, SP" selecionada, sem rolagem horizontal). A sessão de MC no navegador estava expirada, então o select foi conferido em prévia fora do Git, não dentro de `#/mc` logado.
- [x] Perfil geral do MC: publicado no GitHub Pages em 15/12/2026 depois do "ok" de Arthur, junto com o redesign (run `49677474967`, `?v=20261215g`).
- [x] Busca de MC: Arthur rodou `sql/18_busca_publica_mcs.sql` no SQL Editor do Supabase em 15/12/2026 e o select final confirmou `funcao_busca_mcs = true` e `anon_busca_mcs = true`.
- [x] Busca de MC: testada no localhost em 15/12/2026 com o Bomfim por nome, cidade ("santa branca") e apelido ("bomfim poeta"), estados de vazio e termo curto, envio do formulário e clique no perfil; 360 px sem rolagem horizontal.
- [x] Busca de MC: publicada no GitHub Pages em 15/12/2026 depois do "ok" de Arthur (run `49681013735`, `?v=20261215h`).
- [x] Aviso na home: commitado em `56ea5e9` e publicado no GitHub Pages em 15/12/2026 depois do "ok" de Arthur (run `49682455809`, `?v=20261215i`).
- [x] Vírgula do destaque da home: commitada em `bddb5aa` e publicada no GitHub Pages em 15/12/2026 depois do "ok" de Arthur (run `49685770235`, `?v=20261215j`).
- [x] Contraste dos botões e textos: commitado em `ac6b85c` e publicado no GitHub Pages em 16/12/2026 depois do "ok" de Arthur (run `49831201159`, `?v=20261215k`).
- [x] Perfis públicos em cartaz de papel: publicados no GitHub Pages em 16/12/2026 (commit `32b7afa`, `?v=20261216a`).
- [x] Login social: implementação local concluída em 16/12/2026 (`js/core/oauth.js`, `js/oauth.js`, `js/auth.js`, `js/guards.js`, `js/estado.js`, `js/telas/completar-cadastro.js`, `js/ui/auth-social.js`, `js/ui/acoes-sociais.js`, CSS, `sql/19_login_social_perfil.sql`, `docs/LOGIN-SOCIAL.md`), somente com Google; **367 testes passando**, SQL 01–19 e reexecução do 19 validados no PGlite e fluxo local conferido no browser em 360 px e desktop.
- [x] Login social: Arthur ativou o provedor Google no Google Cloud + Supabase em 16/12/2026; `/auth/v1/settings` confirmou `external.google = true`, `external.email = true`, `mailer_autoconfirm = true` e os demais provedores sociais desativados.
- [x] Login social: `sql/19_login_social_perfil.sql` aplicado no Supabase; confirmado em 16/12/2026 pela RPC `completar_cadastro_social`, que existe e recusa `anon` com `42501 permission denied for function`.
- [x] Login social: validação local em 16/12/2026 — um botão Google de 48 px sem logos em `#/entrar` e `#/cadastro`, sem rolagem horizontal em 360×800 e 1296×846, sem erros no console; clique levou à tela "Fazer login nas Contas do Google" ("Prosseguir para ValeRANK") com `redirect_uri` da Supabase; callbacks de erro e `?code=fake-code` limparam a URL e exibiram mensagens em `role="alert"`; onboarding renderizado sem sessão e conferido em 360 px.
- [x] Login social: Arthur concluiu o Google Cloud em 16/12/2026 (configuração do Google Auth Platform/Branding e publicação do app, com o Client ID correto no Supabase) e **confirmou o login real com Google funcionando**. O bloqueio `org_internal` foi superado; a pista final foi o erro citar o domínio do Supabase em vez de `ValeRANK`, indicando que o Branding/External precisava ser salvo no mesmo projeto do Client ID colado no Supabase.
- [x] Login social: Arthur confirmou o login real com Google funcionando em 16/12/2026.
- [x] Login social: pacote publicado no GitHub Pages em 16/12/2026 (commits `32b7afa..741aaac`, `?v=20261216c`); conferido no site publicado que `#/entrar` mostra **Continuar com Google** (48 px, sem Apple, sem rolagem horizontal) e que `privacidade.html` responde `200` com o link no rodapé da home.
- [x] Política de Privacidade: texto e contato confirmados por Arthur em 16/12/2026 (e-mail público `arthurnbomfim07@gmail.com` e Instagram `@bomfasopoeta`) e **publicada no GitHub Pages em 16/12/2026** (commits `32b7afa..741aaac`, `?v=20261216c`); `https://bomfasopoeta.github.io/valerank/privacidade.html` responde `200` e o link está no rodapé da home publicada.

## Decisões já tomadas (não perguntar de novo)

- GitHub + Supabase; site no GitHub Pages em `/valerank/`, sem build.
- Login por e-mail e senha, confirmação de e-mail desativada; liberação manual pelo administrador.
- Sem SMTP e sem fluxo de "esqueci a senha" por e-mail. O login social **somente com Google**, pedido por Arthur em 16/12/2026, substitui a decisão anterior de não configurar login social.
- Chave publicável no front-end; chave secreta nunca.
- Senha com pelo menos 8 e no máximo 72 caracteres.
- O papel fica em `public.perfis.papel`, nunca em `user_metadata`; só RPC de admin ou SQL Editor alteram.
- Aprovar organizador aceita conta `pendente` ou `publico`, para permitir liberar de novo quem foi recusado ou revogado.
- Painel do administrador da etapa 3 cobre pendentes e usuários; batalhas entram na etapa 4 e backup na etapa 9.
- Não há tela para promover administrador: a primeira conta é promovida por `sql/99_admin_inicial.sql`.
- Nada vira saldo inicial: importação é só base e registro.
- Evento sem número conta como título, com número opcional e nome/tipo do evento.
- `/` não recebe tratamento especial no histórico de títulos.
- Dupla, trio, quarteto e quinteto: cada integrante recebe pontos cheios (ex.: lado ganha 8, cada MC recebe 8). Sem divisão.
- Twolala em texto importado já está incluído nos pontos; é informação extra e nunca soma de novo.
- MVP é menção honrosa, sem ponto; campo opcional na edição registrada no sistema.
- Edição especial pode contar pontos ou ser somente registro; o organizador escolhe em cada edição.
- Edição "somente registro": aparece no histórico com pré-fase e chaveamento, não soma pontos, mas twolalas, título, vice e participação contam normalmente; o campeão entra na galeria de títulos.
- Ranking anual automático na primeira versão: soma as temporadas registradas no sistema; histórico importado (anual, temporada e títulos) não soma nele.
- Chave principal: sempre 8 ou 16 lados; o organizador escolhe **direta**, **pré-fase** ou **repescagem**. Chaves de 2 e 4 não existem.
- Pré-fase: com N lados e chave M, N fica entre M+1 e o limite (16 lados na chave de 8; 26 na de 16); confrontos de pré-fase = N − M e classificados diretos = 2M − N. A pré-fase não pontua.
- Repescagem: N < M; o motor cria M − N vagas abertas, os perdedores entram numa lista e o organizador escolhe quem preenche as vagas. Mínimo: 6 lados na chave de 8 e 11 na de 16. Exemplos: 6→8 tem 3 jogos e 2 vagas; 7→8 tem 3 jogos, 1 espera e 1 vaga; 13→16 tem 6 jogos, 1 espera e 3 vagas.
- Fechar temporada com rascunho pendente: bloquear até publicar.
- Bônus de edição especial: para todos os MCs participantes.
- Batalhas fictícias autorizadas para demonstração e testes.
- Textos de teste ficam fora do repositório público ou com nomes fictícios.
- Batalha: nome, cidade, endereço, dia da semana (ou "sem dia fixo") e frequência (semanal, quinzenal, mensal ou "outra" com explicação) são obrigatórios; descrição é opcional.
- Foto da batalha: JPG, PNG ou WebP até 2 MB; leitura pública, upload só pela equipe da batalha.
- Checklist da batalha: só foto e pontos. A temporada só é criada quando o organizador quiser; nada de temporada automática.
- Regras de pontuação: modo único **somente colocação final** (decisão de Arthur em 08/12/2026); o modo acumulado foi descartado.
- Regras de pontuação: só chaves de 8 e 16 MCs; o organizador define todos os valores, sem valores iniciais ou padrão.
- Rounds, formato (solo, dupla, trio, quarteto ou quinteto), WO e bônus de participação saem das regras da batalha e ficam para o registro da edição; bônus só na edição de dobro de pontos.
- Pré-fase não tem pontos; nas regras da batalha o organizador só define se twolalas da pré-fase contam.
- Sem entidade MC na etapa 4: os nomes são digitados no registro da edição e não criam perfil.
- Exclusão de batalha é lógica, feita pelo responsável; a restauração é do administrador.
- Transferir a responsabilidade mantém o antigo responsável como co-organizador.
- Revogar organizador bloqueia se ele responde por batalha não excluída e remove os vínculos de co-organização.
- Aba Batalhas do admin: transferir responsabilidade, desativar/reativar e restaurar.
- Motor da etapa 5: só **colocação final**; o modo acumulado foi descartado.
- Motor da etapa 5: fases de confronto `primeira`, `segunda`, `semifinal` e `final`; a final mapeia o vencedor para `campeao` e os perdedores para `vice`.
- Motor da etapa 5: pré-fase sem pontos; twolalas da pré-fase só contam se a regra da batalha permitir.
- Motor da etapa 5: confronto de 3 lados só tem twolala manual; na final, os dois perdedores são vices.
- Motor da etapa 5: quando há WO, a edição precisa dizer se o ausente pontua; WO como twolala é opção da edição e nunca vale em 5 rounds.
- Motor da etapa 5: usa ids de lados e ids/nomes de integrantes; não cria entidade MC.
- Motor da etapa 5: a chave é explícita (8/16) e o formato é escolhido pelo organizador; o motor não calcula mais a chave pela quantidade de lados.
- Motor da etapa 5: na repescagem, o confronto marcado como `repescagem` pode ter um lado que já perdeu; o vencedor volta para a chave e o perdedor para naquela fase.
- Etapa 7: ranking calculado no navegador a partir das edições publicadas; sem SQL novo e sem total editável.
- Etapa 7: temporada padrão é a aberta; se não houver, a da edição mais recente; senão “Anual”.
- Etapa 7: aba Campeões mostra só campeões das edições do sistema; o histórico importado fica para a etapa 8, com aviso na tela.
- Etapa 7: busca olha só nome e cidade, sem acentos e caixa; batalha `demo` não aparece na busca.
- Ajustes manuais: decisão de Arthur em 09/12/2026 — ficam para quando ele fizer a aba de MCs; quando existirem, entram no ranking e no detalhe do MC, sem mostrar o motivo ao público.
- Contas (09/12/2026): uma conta é só de organizador ou só de MC; para ter os dois, outro e-mail. O cadastro é único e a escolha do tipo fica nele. Não existe conta de público: quem não tem sessão navega pelo site normalmente. O papel `publico` é só o estado de conta recusada ou revogada.
- Cidade do MC (09/12/2026): campo único de texto livre “Cidade e UF”, opcional, editável pelo próprio MC em `#/mc`; aparece no perfil público, no ranking e na busca do organizador. A busca do chaveamento mostra nome e cidade e o vínculo é automático ao escolher a conta, sem pedido nem aprovação do MC. Nome já vinculado a outra conta na mesma batalha é bloqueado; a resolução manual fica para a futura aba de MCs.
- Aba de MCs (14/12/2026): o admin só acompanha; responsável e co-organizador gerenciam (mesma regra dos vínculos). Desvincular mantém o nome na batalha e marca o pedido aprovado como cancelado, preservando o histórico. Unir nomes só é permitido quando os dois têm a mesma conta (ou um não tem conta) e não estão no mesmo lado de uma edição; o nome que fica recebe participações, apelidos, MVP e pedidos. Aviso de edições repetidas é informativo: o ranking continua contando só a melhor campanha.
- Ajustes manuais (15/12/2026, padrão confirmado por Arthur): bônus soma e punição subtrai; só temporada aberta aceita lançar/editar/excluir (encerrada exige reabrir); valor inteiro 1–999 e motivo obrigatório 2–300 (motivo e autor só para a equipe); só responsável/co-organizador gerencia e o admin acompanha; ajuste entra na hora no ranking e no detalhe sem alterar twolalas, títulos, vices ou participações; editar muda só tipo/valor/motivo; excluir pede confirmação e fica na auditoria; unir nomes move os ajustes do duplicado.
- Importador de histórico (15/12/2026): edição especial é **marcação manual** na revisão, sem pré-marcação por 👑 ou por dedução; vice e MVP das séries especiais ficam fora da primeira versão, mantendo o texto original; ranking só de pódio é aceito como “Top 3”; vínculo de edição histórica a temporada é sugerido pelo intervalo de edições e confirmado pelo organizador; nomes são ligados a MC existente ou criados na revisão, nunca unidos automaticamente; o texto de exemplo do prompt representa o padrão geral.
- Backup e restauração (15/12/2026): a restauração cobre dados de batalha, não o projeto inteiro; contas de login não são recriadas; o backup geral guarda nome/e-mail dos perfis só como registro e a restauração ignora perfis; as cópias pertencem ao administrador que restaura; foto, equipe e vínculos de MC não são restaurados; a confirmação é a palavra `RESTAURAR`; os slugs das cópias são `-restaurado`, `-restaurado-2` etc.; nada existente é apagado; o JSON usa nomes e índices internos, guarda `importacao_indice` nas listas e `criado_em` nas temporadas para preservar o desfazer e a ordem.
- Exclusão de batalha (15/12/2026): Arthur decidiu manter a **confirmação simples** no diálogo, sem exigir a digitação do nome como sugeria a seção 11 do prompt. A exclusão continua lógica (só grava `excluida_em`) e reversível pelo administrador.
- Redesign unslop (15/12/2026): a seção 12 do `PROMPT_ValeRANK.md` pedia neon e degradês; a instrução mais recente de Arthur (aplicar a skill unslop) prevalece, com o amarelo neon só como acento pequeno e sem gradientes. Fontes IBM Plex self-hosted com OFL; CSP `font-src 'self'`.
- Perfil público do MC (15/12/2026): a página padrão é o **geral por conta** em `#/mc/:mcId`; a URL usa o id de um nome e o banco resolve a conta sem expor `usuario_id`. "Em disputa" exige batalha ativa, vínculo aprovado e temporada aberta; o histórico junta temporadas encerradas (melhor campanha, sem somar nomes) e o histórico importado (casado por id, nome ou apelido). Pontos de batalhas diferentes nunca são somados.
- Cidade do MC (15/12/2026): lista **obrigatória** com as 38 cidades do DDD 12, salvas como "Cidade, SP"; cidade antiga fora da lista pode ser mantida, mas não é possível digitar uma nova. A validação é só no cliente; o banco continua aceitando texto de 2 a 80 caracteres.
- Login social (16/12/2026): autenticação via Supabase OAuth **somente com Google**, com PKCE (`flowType: 'pkce'`, `detectSessionInUrl: false` e troca manual do código antes de limpar a URL); retorno bem-sucedido cai em `#/entrar` e o guard leva ao destino conforme o perfil; erros de retorno viram mensagem em `[data-erro-social]`. O primeiro acesso social cria o perfil com `perfil_completo = false` e papel pendente; a pessoa completa nome, tipo de conta e batalha em `#/completar-cadastro` por RPC autenticada e continua aguardando aprovação manual. Aprovar uma conta social antes de completar o cadastro tira a conta do onboarding; orientar o administrador a aprovar somente depois da conclusão. Client Secret, credenciais de OAuth e tokens nunca são pedidos, gravados ou versionados: ficam só nos painéis do Google Cloud e do Supabase. As opções avançadas **Skip nonce checks** e **Allow users without an email** ficam desligadas.
- Edição avulsa (16/12/2026): não pertence a temporada, tem campo único livre **Edição** (`rotulo`, 1–80 caracteres) que aceita número ou nome, e `temporada_id`/`numero` ficam nulos. O checkbox **Conta pontos no ranking anual** decide: marcado entra **somente no ranking anual** (não em temporada), somando pontos, twolalas, vices e participações; desmarcado fica **fora de todos os rankings**, mas título, vice, twolalas e participações continuam nas estatísticas e no Histórico do MC. A edição normal com `conta_pontos = false` continua “somente registro”. Campeões e contagem de títulos incluem avulsas, usando o rótulo da edição.
- Títulos em destaque do MC (16/12/2026): o próprio MC escolhe vários títulos (do sistema, inclusive avulsos, ou do histórico importado) em **Meu perfil de MC**; ficam em `public.destaques_mc` por conta e aparecem em “Títulos em destaque” na aba **Geral** do perfil público. A função pública só mostra destaques de batalhas ativas/não excluídas e títulos ativos/não cancelados/sem resultado; a gravação valida que o título pertence à conta.
- Sorteio em todas as fases (16/12/2026, parte 2 implementada localmente): não é um formato novo de chaveamento; a flag `edicoes.sorteio_fases` (padrão falso) substitui o select “Lados por confronto” (que continua 2 no banco) por um checkbox no passo 2. A primeira fase (e a pré-fase/repescagem) segue montada como hoje, com nomes digitados direto nos confrontos, sem cadastro prévio de participantes. Nas fases seguintes da chave principal (`segunda`, `semifinal`, `final`), cada vaga recebe por select um vencedor da fase anterior no formato “Vencedor do confronto N — Nome”; cada vencedor só pode ser usado uma vez, todos precisam ser usados, nunca sobra ímpar, e a fase seguinte só libera quando a anterior estiver completa. O cliente valida no salvamento e no resumo de publicação, e o banco recusa publicar quando falta vencedor na fase seguinte; escolhas salvas que ficaram inválidas aparecem em vermelho para trocar. A pré-fase continua conferida por `validarVencedoresDaPreFase`. Marcar/desmarcar não apaga confrontos; a flag entra no backup 15/16. Desmarcado, continua a chave fixa atual; os formatos Direta/Pré-fase/Repescagem e chaves 8/16 permanecem.

## Próximo passo

1. Redesign "Cartaz de rua" e perfil geral do MC publicados em 15/12/2026 (run `49677474967`, `?v=20261215g`); acompanhar o uso e ajustar o que Arthur pedir.
2. Busca de MCs publicada em 15/12/2026 (run `49681013735`, `?v=20261215h`); acompanhar o uso e ajustar o que Arthur pedir.
3. Aviso na home publicado em 15/12/2026 (run `49682455809`, `?v=20261215i`); acompanhar o uso e ajustar o que Arthur pedir.
4. Vírgula do destaque da home publicada em 15/12/2026 (run `49685770235`, `?v=20261215j`); acompanhar o uso e ajustar o que Arthur pedir.
5. Contraste dos botões e textos publicado em 16/12/2026 (run `49831201159`, `?v=20261215k`); acompanhar o uso e ajustar o que Arthur pedir.
6. Perfis públicos em cartaz de papel publicados em 16/12/2026 (commit `32b7afa`, `?v=20261216a`); acompanhar o uso e ajustar o que Arthur pedir.
7. Login social somente com Google e Política de Privacidade implementados em 16/12/2026 (`?v=20261216c`, 370 testes), **publicados no GitHub Pages em 16/12/2026** (commits `32b7afa..741aaac`) e **com o login real com Google confirmado funcionando por Arthur em 16/12/2026**: provedor Google ativado e SQL 19 aplicado no Supabase; `privacidade.html` e link no rodapé de `index.html` no ar; configuração do Google Auth Platform concluída.
8. Edição avulsa, ranking anual, títulos em destaque do MC e sorteio em todas as fases (partes 1 e 2) implementados localmente em 16/12/2026 (`?v=20261216e`, commits locais `c8be723` e `4238771`, 401 testes) e **testados no banco real em 16/12/2026** no localhost (edições avulsas `fd9b0df8-ca7e-469c-95e6-ec55bb991359` e `5d9b98cc-ff19-4353-946f-8cada0ca5091` na Batalha Teste Etapa 4): falta Arthur conferir, decidir sobre a conferência com conta admin da restauração real e dar o “ok” para publicar no GitHub Pages.
9. Calibrar o parser quando surgirem os textos reais do WhatsApp.
10. Fazer a revisão final do prompt (seções 5, 7, 11 e 13) e fechar o `PROGRESSO.md`.
11. Com aprovação de Arthur, corrigir a corrida de sessão entre abas do login social que apareceu uma vez como 401 em `perfis` (`erroPerfil` cacheado levando a `#/perfil-indisponivel`): rever `js/estado.js`/`js/auth.js` (retry quando houver `erroPerfil`, não cachear o erro e/ou adiar o callback de `observarSessao`).
