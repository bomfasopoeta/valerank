# Login social — Google

O site tem login direto **somente com Google**. Os botões são **Continuar com
Google** em `#/entrar` e **Cadastrar com Google** em `#/cadastro`, com o
divisor para o login por e-mail e senha.

O retorno do Google usa PKCE e é tratado antes do roteador; o primeiro acesso
social cai em `#/completar-cadastro` para a pessoa confirmar nome, tipo de
conta e batalha.

> **Não me envie nenhuma chave secreta, Client Secret ou token.** O Client ID
> e o Client Secret ficam somente no painel do Google Cloud e no painel do
> Supabase. A chave publicável do Supabase já fica em `js/config.js` e pode
> ser pública.

> Enquanto o provedor Google não estiver ativo no Supabase, o botão mostra a
> mensagem "O login com Google ainda não foi ativado neste site", sem abrir
> uma página JSON de erro.

## 1. Script do banco

O script necessário é `sql/19_login_social_perfil.sql`.

1. Abra **Supabase Dashboard** do projeto `yqsqllbhtyuasjnbealq` → **SQL
   Editor** → **New query**.
2. Apague o que houver no editor, cole o conteúdo inteiro de
   `sql/19_login_social_perfil.sql` e clique em **Run**.
3. Confira o select final:

   | Coluna | Valor esperado |
   |---|---|
   | `coluna_perfil_completo` | `true` |
   | `trigger_nome_social` | `true` |
   | `trigger_cadastro` | `true` |
   | `funcao_completar_cadastro` | `true` |
   | `authenticated_pode_completar` | `true` |
   | `anon_pode_completar` | `false` |
   | `perfis_incompletos` | `0` (ou contas sociais que ainda não completaram) |

O script é seguro para rodar mais de uma vez e não apaga dados. Ele adiciona
`public.perfis.perfil_completo`, atualiza o trigger de cadastro e cria
`public.completar_cadastro_social`.

> Se você rodar `02_perfis_papeis.sql` ou `09_contas_mc.sql` de novo depois
> deste, rode o `19` de novo em seguida: eles recriam o trigger sem o
> `perfil_completo`.

## 2. URLs no Supabase

1. Abra **Supabase Dashboard → Authentication → URL Configuration**.
2. Em **Site URL**, coloque:

   ```text
   https://bomfasopoeta.github.io/valerank/
   ```

3. Em **Redirect URLs**, adicione as duas (uma por vez, em **Add URL**):

   ```text
   https://bomfasopoeta.github.io/valerank/
   http://localhost:8080/
   ```

4. Salve. O site sempre volta para a pasta do ValeRANK (`/valerank/` em
   produção, `/` no servidor local), sem `index.html`, sem query e sem `#`.

## 3. Google Cloud

1. Abra <https://console.cloud.google.com/> e crie ou selecione um projeto.
2. Abra **Google Auth Platform → Audience** (ou **OAuth consent screen**) e
   configure:
   - tipo **Externo**;
   - nome do app: `ValeRANK`;
   - e-mail de suporte e e-mail do desenvolvedor: os seus;
   - escopos: `openid`, `email` e `profile` (o `openid` costuma precisar ser
     adicionado manualmente; os outros dois já vêm por padrão);
   - se o app ficar em **Testing**, adicione sua conta em **Test users** para
     testar; para qualquer pessoa entrar, clique em **Publish app** (**In
     production**) — com os escopos `openid`, `email` e `profile` não é
     exigida verificação.
3. **Se aparecer "Access blocked: ValeRANK can only be used within its
   organization"** (erro `org_internal`), o app está com **User type =
   Internal**. Volte em **Google Auth Platform → Audience**, mude o User type
   para **External** (o botão pode aparecer como **Make external**) e salve;
   depois adicione sua conta em **Test users** ou clique em **Publish app**.
   Se o console não permitir trocar Internal por External, crie um projeto
   novo no Google Cloud com uma conta pessoal (sem organização) e refaça os
   passos 2 a 5 com um Client ID/Secret novo no Supabase. Nunca mande o
   Client Secret para o repositório.
4. Abra **Google Auth Platform → Clients → Create client**:
   - tipo: **Web application**;
   - nome: `ValeRANK Web`;
   - **Authorized JavaScript origins**:
     - `https://bomfasopoeta.github.io`
     - `http://localhost:8080`
   - **Authorized redirect URIs**:
     - `https://yqsqllbhtyuasjnbealq.supabase.co/auth/v1/callback`
5. Clique em **Create** e guarde o **Client ID** e o **Client Secret** apenas
   para colar no Supabase no passo 4.

### Branding, URLs e publicação

Para publicar um app **External** (**In production**), o Google exige os
dados da aba **Branding** do Google Auth Platform:

1. Abra **Google Auth Platform → Branding**.
2. Preencha:
   - **App name**: `ValeRANK`;
   - **User support email**: escolha o seu e-mail de conta Google (ele fica
     no painel do Google, não no site);
   - **Developer contact information**: o seu e-mail;
   - **Application home page**: `https://bomfasopoeta.github.io/valerank/`;
   - **Application privacy policy link**:
     `https://bomfasopoeta.github.io/valerank/privacidade.html`;
   - **Authorized domains**: `bomfasopoeta.github.io`.
3. Clique em **Save**. O Google exige que a Política de Privacidade fique no
   mesmo domínio da página inicial e que a home tenha um link para ela. O
   arquivo `privacidade.html` já traz a política e o rodapé estático de
   `index.html` já linka `./privacidade.html`.
4. A URL da Política de Privacidade só responde depois de o arquivo ser
   publicado no GitHub Pages (`main`, pasta `/valerank/`). Se ele ainda não
   estiver publicado, publique primeiro (com o "ok" de Arthur) e só depois
   salve o link no Google.
5. Volte em **Audience** e clique em **Publish app** (**In production**).
   Com os escopos básicos `email` e `profile`, não é exigida verificação
   para o login funcionar. Se o app ainda estiver em **Testing**, só as
   contas listadas em **Test users** conseguem entrar (até 100 contas);
   adicionar a conta de teste é uma alternativa para testar o login antes
   de publicar o app, se o painel permitir salvar sem os URLs de produção.

**Mensagem comum:** "Para mudar o aplicativo para o modo de produção
externa, é necessário fornecer um nome de aplicativo válido, e-mail de
suporte e os URLs da página inicial e da Política de Privacidade." Ela não é
um erro do ValeRANK: são os campos do **Branding** que faltam para o app
External em produção.

**Mensagem de organização:** "Access blocked: ValeRANK can only be used
within its organization" (`org_internal`) significa **User type = Internal**
em **Audience**; troque para **External** e salve.

**Se a mensagem citar o domínio do Supabase** (por exemplo
"Access blocked: yqsqllbhtyuasjnbealq.supabase.co can only be used within its
organization"), o Branding/External ainda não foi salvo no projeto certo:
confira no topo do Google Cloud qual projeto está selecionado, abra
**Google Auth Platform → Clients** e localize o cliente cujo ID começa com o
número do projeto que está colado como **Client ID** no Supabase (ex.:
`524713851502-...`). É nesse projeto que **Audience → User type** precisa estar
**External** e **Branding → App name** precisa ser `ValeRANK` (com o e-mail de
suporte, home page, Política de Privacidade e domínio autorizado salvos).
Depois clique em **Publish app**. Se o console não permitir trocar Internal
por External, crie um projeto novo com conta pessoal, gere um Client ID/Secret
novo e cole no Supabase.

## 4. Ativar o Google no Supabase

1. Abra **Supabase Dashboard → Authentication → Providers → Google**.
2. Ative **Enable Sign in with Google**.
3. Cole o **Client ID** e o **Client Secret** gerados no Google Cloud.
4. Confira que as opções avançadas abaixo estão **desligadas**:
   - **Skip nonce checks** — só é necessária em fluxos nativos com ID token
     (como iOS). O ValeRANK usa o fluxo web `signInWithOAuth`, em que a
     Supabase valida o nonce; desligar essa verificação só reduz a segurança.
   - **Allow users without an email** — o cadastro do ValeRANK exige e-mail
     (`public.perfis.email` é `not null`, com 3 a 254 caracteres). O Google
     devolve o e-mail quando o escopo `email` está ativo; permitir conta sem
     e-mail faria o trigger de perfil falhar.
5. Clique em **Save**.

Depois de salvar, `/auth/v1/settings` precisa responder
`external.google = true`.

## 5. Conferir no navegador

1. Rode o site localmente (`node dev-server.js`) e abra
   `http://localhost:8080/#/entrar`.
2. Clique em **Continuar com Google**. O esperado é o navegador passar pela
   autorização da Supabase e abrir a tela de escolha de conta do Google.
3. Depois de publicar (o envio ao GitHub só acontece com o "ok" de Arthur),
   repita o teste em `https://bomfasopoeta.github.io/valerank/#/entrar`.

## 6. Como funciona o primeiro acesso com Google

1. A pessoa escolhe **Continuar com Google** ou **Cadastrar com Google** e
   autoriza na conta Google.
2. Volta para o site e o código PKCE é trocado com segurança; ela cai em
   `#/completar-cadastro`.
3. Confirma **nome**, escolhe **Organizador** ou **MC** e, se for
   organizador, informa a **batalha**. A conta continua aguardando aprovação.
4. Ao concluir, cai em `#/aguardando` e aparece na fila do administrador em
   `#/admin` como pendente (`pendente` ou `mc_pendente`).
5. O administrador aprova normalmente. A conta segue só de organizador ou só
   de MC; para a mesma pessoa ter os dois, ela usa outro e-mail.

**Importante:** não aprove uma conta Google antes de ela concluir a tela de
completar cadastro. Se aprovar antes, o tipo de conta fica no valor provisório
(`organizador`) e ela não consegue mais completar. Quando a pessoa conclui,
ela só sai de `#/completar-cadastro` depois de salvar e já fica em
`#/aguardando`, pronta para aprovação.

Se alguém entrar com Google usando o e-mail de uma conta que já existe, o
Supabase pode reconhecer a conta ou devolver "Já existe uma conta com este
e-mail"; nesse caso, entre com e-mail e senha. Não crie contas duplicadas.

## 7. O que testar depois de ativar

- [ ] `#/entrar`: aparece só o botão **Continuar com Google**, com 48 px de
      altura, sem logo, e o divisor "ou entre com e-mail".
- [ ] `#/cadastro`: aparece só **Cadastrar com Google** e o divisor "ou
      preencha com e-mail".
- [ ] Clicar em Google abre a tela de consentimento do Google; se o provedor
      for desligado, aparece o aviso em português no cartão.
- [ ] Cancelar o consentimento do Google volta para `#/entrar` com a mensagem
      de cancelamento e sem parâmetros estranhos na URL.
- [ ] Primeiro login com Google cai em `#/completar-cadastro`; ao salvar, vai
      para `#/aguardando`.
- [ ] A conta aparece em `#/admin` e, depois de aprovada, entra no painel certo
      (organizador ou MC).
- [ ] Login com Google em conta já aprovada entra direto no painel ou na área
      do MC.

## 8. Reversão (só se precisar)

Depois de tratar as contas sociais existentes, para desfazer só o script 19:

```sql
drop function if exists public.completar_cadastro_social(text, text, text);
alter table public.perfis drop column if exists perfil_completo;
```

E rode `02_perfis_papeis.sql` e `09_contas_mc.sql` de novo para restaurar o
trigger anterior. Para desativar o Google, basta desligá-lo em
**Authentication → Providers** no Supabase.
