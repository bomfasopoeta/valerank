# ValeRANK

Ranking, chaveamento e histórico de batalhas de rima. O organizador registra as edições e o sistema calcula pontos, twolalas e títulos.

**Status:** etapa 3 publicada em `https://bomfasopoeta.github.io/valerank/`. A etapa 4 (batalhas, foto, regras, temporadas e equipe) está em andamento: os dois primeiros scripts do banco estão prontos e aguardam execução no Supabase. O modo de pontuação será **somente colocação final**.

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
  router.js         rotas por hash, com proteção por papel
  guards.js         regras de acesso por papel
  estado.js         sessão, perfil e papel em um só lugar
  auth.js           login, cadastro, senha e sessão
  core/             validação, formatação e erros
  ui/               componentes, formulário, diálogo e layout
  telas/            telas da aplicação
sql/                scripts do banco (etapa 3 em diante)
tests/              testes automatizados
docs/               plano, batalhas fictícias e documentação
```

## Supabase

- URL e chave publicável ficam em `js/config.js`.
- A chave publicável pode ficar no front-end; a chave secreta (`sb_secret_...` ou `service_role`) **nunca** deve ser usada ou gravada.
- O projeto está em `https://yqsqllbhtyuasjnbealq.supabase.co`.
- A confirmação de e-mail está desativada; a liberação de organizador é manual pelo administrador.

### Banco da etapa 4

Rode os arquivos de `sql/` **um por vez**, nesta ordem, no SQL Editor do Supabase:

1. `01_utilidades.sql` — schema `private`, auditoria e carimbo de atualização.
2. `02_perfis_papeis.sql` — tabela `perfis`, RLS, trigger de cadastro e preenchimento dos perfis que já existiam.
3. `03_funcoes_admin.sql` — funções de aprovar, recusar e revogar organizador (só admin).
4. `04_garantir_perfis.sql` — garante a leitura de todos os perfis pelo admin e confere o trigger de cadastro.
5. `05_batalhas_equipe.sql` — tabelas `batalhas` e `batalha_coorganizadores`, bucket público `batalhas` (fotos) e funções de criar, editar, excluir, restaurar, desativar e gerir a equipe.
6. `06_regras_temporadas.sql` — regras de pontuação (só colocação final, chaves de 8 e 16), temporadas com no máximo uma aberta e o checklist da batalha.
7. `99_admin_inicial.sql` — troca o e-mail de exemplo pelo seu e libera a primeira conta como administradora.
8. `99_senha_provisoria.sql` — só quando alguém pedir senha provisória; troque o e-mail e a senha antes de rodar.

> Se rodar o `03_funcoes_admin.sql` de novo depois do `05`, rode o `05` em
> seguida: ele substitui a função `revogar_organizador` para bloquear quem
> ainda responde por batalha.

O passo a passo e a conferência estão em [`sql/README.md`](sql/README.md).

### Papéis

| Papel | O que pode fazer |
|---|---|
| `pendente` | Entrou, mas ainda não foi liberado. Vê a tela de aguardando. |
| `publico` | Conta sem permissão de organizar. Vê o site e o próprio perfil. |
| `organizador` | Pode criar e gerir as próprias batalhas, com foto, regras, temporadas e equipe. |
| `admin` | Vê todos os perfis, aprova, recusa e revoga organizadores; vê todas as batalhas, transfere a responsabilidade, desativa, reativa e restaura. |

O papel fica em `public.perfis.papel`, nunca em `user_metadata`. Ninguém altera o próprio papel pelo site: só as funções de administrador ou o SQL Editor mudam esse campo.

### Primeiro administrador

1. Rode `sql/01_utilidades.sql`, `sql/02_perfis_papeis.sql`, `sql/03_funcoes_admin.sql`, `sql/04_garantir_perfis.sql`, `sql/05_batalhas_equipe.sql` e `sql/06_regras_temporadas.sql` na ordem.
2. Crie sua conta pelo site em `#/cadastro`. O trigger do script 02 gera o perfil.
3. Abra `sql/99_admin_inicial.sql`, troque o e-mail de exemplo pelo seu e rode no SQL Editor.
4. Saia e entre de novo. O cabeçalho passa a mostrar **Admin**.

### Senha provisória

O ValeRANK não envia e-mail de recuperação. Quando alguém pedir, troque o e-mail e a senha em `sql/99_senha_provisoria.sql` e rode no SQL Editor. Entregue a senha por um canal privado e peça a troca em `#/trocar-senha`.

## Publicação

- Repositório: `https://github.com/bomfasopoeta/valerank`
- Site: `https://bomfasopoeta.github.io/valerank/`
- GitHub Pages publica a branch `main`, na raiz.
- O arquivo `.nojekyll` evita o processamento do Jekyll.
- O site usa rotas com `#` para não gerar 404 no GitHub Pages.

O envio ao GitHub só acontece com o “ok” de Arthur.

## Próximas etapas

1. Etapa 4: batalhas, foto, regras, temporadas e equipe — em andamento. MCs ficam para depois; os nomes serão digitados no registro da edição, sem criar perfil.
2. Etapa 5: motor de pontuação e chaveamento.
3. Etapa 6: registro de edição.
4. Etapa 7: páginas públicas, busca, ranking anual calculado e “Copiar ranking”.
5. Etapa 8: importação de histórico.
6. Etapa 9: backup, revisão final e documentação.

## Documentação

- `PROMPT_ValeRANK.md` — fonte da verdade do projeto.
- `PROGRESSO.md` — estado atual, decisões e pendências.
- `docs/PLANO-ETAPA-1.md` — plano completo.
- `docs/BATALHAS-FICTICIAS.md` — dados fictícios para demonstração e testes.

## Contato

Instagram: [@bomfasopoeta](https://www.instagram.com/bomfasopoeta/)
