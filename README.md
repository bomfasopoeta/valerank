# ValeRANK

Ranking, chaveamento e histórico de batalhas de rima. O organizador registra as edições e o sistema calcula pontos, twolalas e títulos.

**Status:** etapa 2 publicada em `https://bomfasopoeta.github.io/valerank/`. As telas de login, painel e páginas públicas ainda são placeholders e serão implementadas nas próximas etapas.

## Como rodar localmente

Não há etapa de build. O site é HTML, CSS e JavaScript ES Modules publicados como estão.

1. Tenha o Node.js instalado (versão 18 ou superior).
2. Na raiz do projeto, rode:

```bash
node dev-server.js
```

3. Abra `http://localhost:8080` no navegador.
4. Para testar no celular na mesma rede, use o IP do computador na porta 8080.

O servidor de desenvolvimento é só para testes locais; ele não faz parte do site publicado.

## Estrutura

```
index.html          página base
css/                tokens, base, componentes e telas
js/
  config.js         URL e chave publicável do Supabase
  supabase.js       cliente Supabase (CDN com versão fixa)
  router.js         rotas por hash
  auth.js           sessão do usuário
  ui/               componentes e layout
  telas/            telas da aplicação
sql/                scripts do banco (a partir da etapa 3)
tests/              testes automatizados (a partir da etapa 5)
docs/               plano, batalhas fictícias e documentação
```

## Supabase

- URL e chave publicável ficam em `js/config.js`.
- A chave publicável pode ficar no front-end; a chave secreta (`sb_secret_...` ou `service_role`) **nunca** deve ser usada ou gravada.
- O projeto está em `https://yqsqllbhtyuasjnbealq.supabase.co`.
- A confirmação de e-mail está desativada; a liberação de organizador é manual pelo administrador.

## Publicação

- Repositório: `https://github.com/bomfasopoeta/valerank`
- Site: `https://bomfasopoeta.github.io/valerank/`
- GitHub Pages publica a branch `main`, na raiz.
- O arquivo `.nojekyll` evita o processamento do Jekyll.
- O site usa rotas com `#` para não gerar 404 no GitHub Pages.

O envio ao GitHub só acontece com o “ok” de Arthur.

## Próximas etapas

1. Etapa 3: login, cadastro, liberação, permissões e painel do administrador.
2. Etapa 4: batalha, regras, equipe, temporadas e MCs.
3. Etapa 5: motor de pontuação e chaveamento.
4. Etapa 6: registro de edição.
5. Etapa 7: páginas públicas, busca, ranking anual calculado e “Copiar ranking”.
6. Etapa 8: importação de histórico.
7. Etapa 9: backup, revisão final e documentação.

## Documentação

- `PROMPT_ValeRANK.md` — fonte da verdade do projeto.
- `PROGRESSO.md` — estado atual, decisões e pendências.
- `docs/PLANO-ETAPA-1.md` — plano completo.
- `docs/BATALHAS-FICTICIAS.md` — dados fictícios para demonstração e testes.

## Contato

Instagram: [@bomfasopoeta](https://www.instagram.com/bomfasopoeta/)
