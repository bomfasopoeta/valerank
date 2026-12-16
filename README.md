# ValeRANK

Ranking, chaveamento e histórico de batalhas de rima. O organizador registra as edições e o sistema calcula pontos, twolalas e títulos.

**Status:** etapas 2 a 9 publicadas em `https://bomfasopoeta.github.io/valerank/` (`?v=20261216a`, com os cartazes de papel nos perfis públicos). A etapa 9 (backup, revisão final e documentação) foi testada no banco real em 15/12/2026: backup da batalha e backup geral, prévia, confirmação `RESTAURAR`, restauração de uma cópia, conferência das abas públicas e limpeza da cópia. Os scripts `sql/15_backup_exportacao.sql` e `sql/16_backup_restauracao.sql` estão aplicados no Supabase. O modo de pontuação é **somente colocação final**. O login social **somente com Google** e a **Política de Privacidade** (`privacidade.html`) estão prontos localmente (`?v=20261216c`, 370 testes), com o provedor Google ativado no Supabase; falta publicar a política, preencher o Branding do Google e testar o login real. Veja [`docs/LOGIN-SOCIAL.md`](docs/LOGIN-SOCIAL.md).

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
privacidade.html    Política de Privacidade estática (sem JS)
css/                tokens, base, componentes e telas
js/
  config.js         URL e chave publicável do Supabase
  supabase.js       cliente Supabase (CDN com versão fixa)
  router.js         rotas por hash, com proteção por papel
  guards.js         regras de acesso por papel
  estado.js         sessão, perfil e papel em um só lugar
  auth.js           login, cadastro, senha, sessão e login social
  oauth.js          retorno do login social (código PKCE e erros)
  core/             validação, formatação, erros, OAuth, motor, backup
  ui/               componentes, formulário, diálogo, layout e blocos sociais
  telas/            telas da aplicação, incluindo completar-cadastro
sql/                scripts do banco (etapa 3 em diante)
tests/              testes automatizados
docs/               plano, guia do organizador, operação e dados fictícios
```

## Supabase

- URL e chave publicável ficam em `js/config.js`.
- A chave publicável pode ficar no front-end; a chave secreta (`sb_secret_...` ou `service_role`) **nunca** deve ser usada ou gravada.
- O projeto está em `https://yqsqllbhtyuasjnbealq.supabase.co`.
- A confirmação de e-mail está desativada; a liberação de organizador é manual pelo administrador.

### Banco

Rode os arquivos de `sql/` **um por vez**, nesta ordem, no SQL Editor do Supabase:

1. `01_utilidades.sql` — schema `private`, auditoria e carimbo de atualização.
2. `02_perfis_papeis.sql` — tabela `perfis`, RLS, trigger de cadastro e preenchimento dos perfis que já existiam.
3. `03_funcoes_admin.sql` — funções de aprovar, recusar e revogar organizador (só admin).
4. `04_garantir_perfis.sql` — garante a leitura de todos os perfis pelo admin e confere o trigger de cadastro.
5. `05_batalhas_equipe.sql` — tabelas `batalhas` e `batalha_coorganizadores`, bucket público `batalhas` (fotos) e funções de criar, editar, excluir, restaurar, desativar e gerir a equipe.
6. `06_regras_temporadas.sql` — regras de pontuação (só colocação final, chaves de 8 e 16), temporadas com no máximo uma aberta e o checklist da batalha.
7. `07_edicoes_confrontos.sql` — MCs, edições, fases, lados e confrontos, com as funções de salvar, publicar e excluir edição.
8. `08_mc_repetido_edicao.sql` — remove a trava que impedia o mesmo MC em dois lados e atualiza `salvar_edicao`.
9. `09_contas_mc.sql` — tipo de conta, papéis de MC e funções de aprovar, recusar e revogar conta de MC.
10. `10_vinculos_mc.sql` — vínculo do nome de MC com a conta e pedidos de vínculo.
11. `11_cidade_mc_chaveamento.sql` — cidade do MC, busca de contas no chaveamento e vínculo automático.
12. `12_aba_mcs.sql` — lista de MCs, desvínculo e união de nomes duplicados.
13. `13_ajustes_mc.sql` — ajustes manuais (bônus e punição) por temporada e MC.
14. `14_importacoes_historico.sql` — importação de títulos e rankings do histórico, com desfazer.
15. `15_backup_exportacao.sql` — exportação JSON da batalha e backup geral.
16. `16_backup_restauracao.sql` — prévia e restauração de backup (só admin).
17. `17_perfil_publico_mc.sql` — perfil público geral do MC: batalhas da conta e temporada aberta.
18. `18_busca_publica_mcs.sql` — busca pública de MCs por nome, apelido ou cidade, uma linha por conta.
19. `19_login_social_perfil.sql` — perfil completo para login com Google, trigger de cadastro e função para completar o cadastro no primeiro acesso.
20. `99_admin_inicial.sql` — troca o e-mail de exemplo pelo seu e libera a primeira conta como administradora.
21. `99_senha_provisoria.sql` — só quando alguém pedir senha provisória; troque o e-mail e a senha antes de rodar.

O passo a passo, as conferências e as observações de reaplicação estão em [`sql/README.md`](sql/README.md).

### Papéis

| Papel | O que pode fazer |
|---|---|
| `pendente` | Entrou, mas ainda não foi liberado. Vê a tela de aguardando. |
| `publico` | Conta sem permissão de organizar. Vê o site e o próprio perfil. |
| `organizador` | Pode criar e gerir as próprias batalhas, com foto, regras, temporadas, equipe, edições, MCs e histórico. |
| `mc_pendente` | Conta de MC aguardando aprovação. |
| `mc` | Perfil de MC: cidade, busca de nomes e pedidos de vínculo. |
| `admin` | Vê todos os perfis, aprova contas, vê todas as batalhas, transfere responsabilidade, desativa, reativa, restaura, baixa o backup geral e restaura backups. |

O papel fica em `public.perfis.papel`, nunca em `user_metadata`. Ninguém altera o próprio papel pelo site: só as funções de administrador ou o SQL Editor mudam esse campo. Uma conta é só de organizador ou só de MC; para os dois papéis, use outro e-mail.

### Primeiro administrador

1. Rode os scripts `sql/01` a `sql/19` na ordem.
2. Crie sua conta pelo site em `#/cadastro`. O trigger do script 02 gera o perfil.
3. Abra `sql/99_admin_inicial.sql`, troque o e-mail de exemplo pelo seu e rode no SQL Editor.
4. Saia e entre de novo. O cabeçalho passa a mostrar **Admin**.

### Senha provisória

O ValeRANK não envia e-mail de recuperação. Quando alguém pedir, troque o e-mail e a senha em `sql/99_senha_provisoria.sql` e rode no SQL Editor. Entregue a senha por um canal privado e peça a troca em `#/trocar-senha`.

### Login social (Google)

- O site tem **Continuar com Google** em `#/entrar` e **Cadastrar com Google** em `#/cadastro`, com retorno por PKCE tratado em `js/oauth.js`.
- O primeiro acesso com Google cai em `#/completar-cadastro`, onde a pessoa confirma nome, tipo de conta (organizador ou MC) e batalha. A conta continua pendente até a aprovação manual do administrador.
- Requer o `sql/19_login_social_perfil.sql` aplicado e o provedor Google ativado em **Supabase → Authentication → Providers**, com Client ID e Client Secret cadastrados diretamente nos painéis do Google Cloud e do Supabase (nunca no repositório).
- O passo a passo completo, incluindo as Redirect URLs, o Google Cloud, a conferência das opções avançadas, o Branding (URLs da página inicial e da Política de Privacidade e domínio autorizado) e o teste, está em [`docs/LOGIN-SOCIAL.md`](docs/LOGIN-SOCIAL.md).
- A Política de Privacidade fica em `privacidade.html`, linkada no rodapé da home (`./privacidade.html`). O Google exige que ela esteja publicada e no mesmo domínio da página inicial para o app External em produção.
- Enquanto o provedor não estiver ativo, o botão mostra um aviso em português no próprio cartão.

### Backup e restauração

- **Batalha:** a equipe baixa o JSON na aba **Exportar** da batalha.
- **Geral:** o administrador baixa todas as batalhas (e o registro dos perfis) em `#/admin?aba=backup`.
- **Restauração:** só o administrador, com prévia e a confirmação digitada **RESTAURAR**. Cria cópias novas, não apaga nada e ignora contas, equipe, vínculos de MC e foto.
- **Reativação:** o plano gratuito do Supabase pausa o projeto após alguns dias sem uso; reative no painel.

O passo a passo completo está em [`docs/OPERACAO.md`](docs/OPERACAO.md), e o fluxo do dia a dia está em [`docs/GUIA-ORGANIZADOR.md`](docs/GUIA-ORGANIZADOR.md).

## Publicação

- Repositório: `https://github.com/bomfasopoeta/valerank`
- Site: `https://bomfasopoeta.github.io/valerank/`
- GitHub Pages publica a branch `main`, na raiz.
- O arquivo `.nojekyll` evita o processamento do Jekyll.
- O site usa rotas com `#` para não gerar 404 no GitHub Pages.

O envio ao GitHub só acontece com o “ok” de Arthur.

## Etapas

| Etapa | Estado |
|---|---|
| 2 — base, visual e Supabase | publicada |
| 3 — login, permissões e admin | publicada |
| 4 — batalhas, regras, temporadas e equipe | publicada |
| 5 — motor de pontuação e chaveamento | publicada |
| 6 — registro de edição | publicada |
| 7 — páginas públicas, busca e “Copiar ranking” | publicada |
| 8 — importação de histórico | publicada; calibração do parser fica para quando surgirem textos reais |
| 9 — backup, revisão final e documentação | publicada |

## Documentação

- `PROMPT_ValeRANK.md` — fonte da verdade do projeto.
- `PROGRESSO.md` — estado atual, decisões e pendências.
- `docs/PLANO-ETAPA-1.md` — plano completo.
- `docs/GUIA-ORGANIZADOR.md` — guia de uma página para o organizador.
- `docs/OPERACAO.md` — backup, restauração, pausa do Supabase e o que fazer se o site cair.
- `docs/LOGIN-SOCIAL.md` — ativação do login com Google no Supabase e no Google Cloud.
- `docs/BATALHAS-FICTICIAS.md` — dados fictícios para demonstração e testes.

## Contato

E-mail: arthurnbomfim07@gmail.com

Instagram: [@bomfasopoeta](https://www.instagram.com/bomfasopoeta/)
