# PROGRESSO — ValeRANK

## Estado atual

- **Etapa 2 — Base do front-end, visual e conexão com o Supabase:** concluída e publicada em 07/12/2026 em `https://bomfasopoeta.github.io/valerank/`.
- Etapas 3 a 9: não iniciadas.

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

## Verificações feitas na etapa 2

- Supabase ativo: `GET /auth/v1/health` responde 200.
- Chave publicável válida: consulta REST a tabela inexistente retorna 404 `PGRST205` (não 401).
- Site local em `http://localhost:8080/` e em `http://localhost:8081/valerank/`: renderiza, sem erros no console.
- Rotas testadas no navegador: `#/`, `#/buscar?q=...`, `#/entrar`, `#/batalha/foo`, rota inexistente.
- Layout em 360px: sem rolagem horizontal; botões com pelo menos 44px de altura.
- Nenhum caminho absoluto (`/css`, `/js`) que quebre no subdiretório `/valerank/`.

## Pendente

- [ ] Arthur testar no celular e aprovar o visual publicado.
- [ ] Iniciar a etapa 3 (login, liberação, permissões e painel do administrador).

## Decisões já tomadas (não perguntar de novo)

- GitHub + Supabase; site no GitHub Pages em `/valerank/`, sem build.
- Login por e-mail e senha, confirmação de e-mail desativada; liberação manual pelo administrador.
- Sem SMTP, sem login social e sem fluxo de "esqueci a senha" por e-mail.
- Chave publicável no front-end; chave secreta nunca.
- Nada vira saldo inicial: importação é só base e registro.
- Evento sem número conta como título, com número opcional e nome/tipo do evento.
- `/` não recebe tratamento especial no histórico de títulos.
- Dupla, trio, quarteto e quinteto: cada integrante recebe pontos cheios (ex.: lado ganha 8, cada MC recebe 8). Sem divisão.
- Twolala em texto importado já está incluído nos pontos; é informação extra e nunca soma de novo.
- MVP é menção honrosa, sem ponto; campo opcional na edição registrada no sistema.
- Edição especial pode contar pontos ou ser somente registro; o organizador escolhe em cada edição.
- Edição "somente registro": aparece no histórico com pré-fase e chaveamento, não soma pontos, mas twolalas, título, vice e participação contam normalmente; o campeão entra na galeria de títulos.
- Ranking anual automático na primeira versão: soma as temporadas registradas no sistema; histórico importado (anual, temporada e títulos) não soma nele.
- Pré-fase: N lados, P = maior potência de 2 ≤ N, pré-fase = N − P.
- Fechar temporada com rascunho pendente: bloquear até publicar.
- Bônus de edição especial: para todos os MCs participantes.
- Batalhas fictícias autorizadas para demonstração e testes.
- Textos de teste ficam fora do repositório público ou com nomes fictícios.

## Próximo passo

1. Arthur abre `https://bomfasopoeta.github.io/valerank/` no celular e aprova o visual.
2. Iniciar a etapa 3: login, cadastro, liberação manual, permissões, painel do administrador e primeiros scripts SQL.
