# Login social — Google e Apple

O site já tem os botões **Continuar com Google**, **Continuar com Apple**,
**Cadastrar com Google** e **Cadastrar com Apple** em `#/entrar` e
`#/cadastro`, o retorno do login (PKCE) e a tela `#/completar-cadastro` para a
pessoa confirmar nome, tipo de conta e batalha no primeiro acesso social.

O que depende de você está abaixo, em passos numerados. **Não me envie
nenhuma chave secreta, Client Secret, chave `.p8` ou token:** cadastre tudo
direto nos painéis do Google, da Apple e do Supabase.

> Enquanto um provedor não é ativado no Supabase, clicar no botão dele mostra
> a mensagem "O login com … ainda não foi ativado neste site", sem abrir uma
> página de erro.

## 1. Rodar o script do banco

1. Abra o **Supabase Dashboard** do projeto `yqsqllbhtyuasjnbealq` → **SQL
   Editor** → **New query**.
2. Apague o que houver no editor, cole o conteúdo inteiro de
   `sql/19_login_social_perfil.sql` e clique em **Run**.
3. Confira o select final. Ele deve mostrar:

   | Coluna | Valor esperado |
   |---|---|
   | `coluna_perfil_completo` | `true` |
   | `trigger_nome_social` | `true` |
   | `trigger_cadastro` | `true` |
   | `funcao_completar_cadastro` | `true` |
   | `authenticated_pode_completar` | `true` |
   | `anon_pode_completar` | `false` |
   | `perfis_incompletos` | `0` (ou a quantidade de contas sociais que ainda não completaram) |

O script é seguro para rodar mais de uma vez e não apaga dados. Ele adiciona
`public.perfis.perfil_completo`, atualiza o trigger de cadastro para marcar
como incompleto quem entrou sem `tipo_conta` e cria a função
`public.completar_cadastro_social`.

> Se você rodar `02_perfis_papeis.sql` ou `09_contas_mc.sql` de novo depois
> deste, rode o `19` de novo em seguida: eles recriam o trigger sem o
> `perfil_completo`.

## 2. Configurar as URLs no Supabase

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

   Para testar pelo celular na rede local seria preciso adicionar também o
   endereço `http://SEU-IP:8080/`; para o teste comum no computador, as duas
   acima bastam.

4. Salve. O site sempre volta para a pasta do ValeRANK (`/valerank/` em
   produção, `/` no servidor local), sem `index.html`, sem query e sem `#`.

## 3. Ativar o Google

### 3.1. Google Cloud

1. Abra <https://console.cloud.google.com/> e crie (ou selecione) um projeto.
2. Abra **Google Auth Platform → Audience** (ou **OAuth consent screen**) e
   configure:
   - tipo **Externo**;
   - nome do app: `ValeRANK`;
   - e-mail de suporte e e-mail do desenvolvedor: os seus;
   - escopos: `openid`, `email` e `profile` (o `openid` costuma precisar ser
     adicionado manualmente; os outros dois já vêm por padrão);
   - se o app ficar em **Testing**, só entram as contas de teste cadastradas;
     para qualquer pessoa entrar, publique o app em **Produção**.
3. Abra **Google Auth Platform → Clients → Create client** (ou **Credenciais →
   Criar credenciais → ID do cliente OAuth**):
   - tipo: **Web application**;
   - nome: `ValeRANK Web`;
   - **Authorized JavaScript origins**:
     - `https://bomfasopoeta.github.io`
     - `http://localhost:8080`
   - **Authorized redirect URIs**:
     - `https://yqsqllbhtyuasjnbealq.supabase.co/auth/v1/callback`
4. Clique em **Create** e guarde o **Client ID** e o **Client Secret** só para
   colar no Supabase no próximo passo.

### 3.2. Supabase

1. Abra **Supabase Dashboard → Authentication → Providers → Google**.
2. Ative **Enable Sign in with Google**.
3. Cole o **Client ID** e o **Client Secret** gerados no Google Cloud.
4. Clique em **Save**.

## 4. Ativar o Apple

O Apple exige conta paga no **Apple Developer Program**. Se ainda não for
ativar o Apple agora, pule este passo: o botão continua aparecendo e mostra o
aviso de que o provedor não foi ativado.

### 4.1. Apple Developer

1. Abra <https://developer.apple.com/account/resources/identifiers/list> e
   crie um **App ID** (por exemplo `br.com.bomfasopoeta.valerank`) com a
   capacidade **Sign in with Apple** marcada. Deixe em branco a parte de
   notificações servidor-a-servidor (a Supabase não usa).
2. Ainda em **Identifiers**, crie um **Services ID** (por exemplo
   `br.com.bomfasopoeta.valerank.web`). Nele, clique em **Configure** no
   **Sign in with Apple** e informe:
   - **Domains and Subdomains**: `yqsqllbhtyuasjnbealq.supabase.co`
   - **Return URLs**: `https://yqsqllbhtyuasjnbealq.supabase.co/auth/v1/callback`
3. Salve as configurações.
4. Abra **Keys → Create a key**, marque **Sign in with Apple**, gere a chave e
   baixe o arquivo `AuthKey_XXXXXXXXXX.p8`. Guarde esse arquivo em local
   seguro; ele não pode ir para o repositório. Anote o **Key ID** e o
   **Team ID** (aparecem no topo da conta da Apple Developer).

### 4.2. Gerar o secret e configurar no Supabase

1. Abra **Supabase Dashboard → Authentication → Providers → Apple**.
2. Ative **Enable Sign in with Apple**.
3. Em **Client IDs**, informe o **Services ID** criado no passo anterior (é
   ele que identifica o login web).
4. Informe o **Team ID** e o **Key ID**.
5. Gere o **Secret Key** (JWT) com o utilitário indicado na própria página do
   provedor Apple no Supabase, usando o arquivo `.p8`; o secret vale no máximo
   **6 meses** e precisa ser renovado antes de vencer.
6. Cole o secret no campo **Secret Key**, salve e crie uma anotação no
   calendário para renovar a cada pelo menos 6 meses.
7. Se o `.p8` vazar ou for perdido, revogue a chave na Apple Developer e crie
   outra imediatamente.

> A Apple não envia o nome completo no login web; por isso o ValeRANK sempre
> pede o nome na tela `#/completar-cadastro` no primeiro acesso.

## 5. Conferir que ativou

1. Rode o site localmente (`node dev-server.js`) e abra
   `http://localhost:8080/#/entrar`.
2. Clique em **Continuar com Google** ou **Continuar com Apple**. O esperado é
   abrir a tela de consentimento do provedor; se o provedor ainda não estiver
   ativo, aparece o aviso em português no próprio cartão.
3. Depois de publicar (o envio ao GitHub só acontece com o seu "ok"), repita o
   teste em `https://bomfasopoeta.github.io/valerank/#/entrar`.

## 6. Como funciona o primeiro acesso social

1. A pessoa escolhe Google ou Apple e autoriza.
2. Volta para o site, o código é trocado com segurança e ela cai em
   `#/completar-cadastro`.
3. Ela confirma **nome**, escolhe **Organizador** ou **MC** e, se for
   organizador, informa a **batalha**. A conta continua aguardando aprovação.
4. Depois de concluir, cai em `#/aguardando` e aparece na fila do administrador
   em `#/admin` como uma conta **pendente** (ou `mc_pendente`).
5. O administrador aprova normalmente. A conta segue só de organizador ou só
   de MC; para a mesma pessoa ter os dois, ela usa outro e-mail.

**Importante:** não aprove uma conta social antes de ela concluir a tela de
completar cadastro. Se aprovar antes, o tipo de conta fica no valor provisório
(`organizador`) e ela não consegue mais completar. Quando a pessoa conclui,
ela só sai de `#/completar-cadastro` depois de salvar e já fica em
`#/aguardando`, pronta para aprovação.

Se alguém entrar com Google/Apple usando o e-mail de uma conta que já existe,
o Supabase pode reconhecer a conta ou devolver "Já existe uma conta com este
e-mail"; nesse caso, entre com e-mail e senha. Não crie contas duplicadas.

## 7. O que testar depois de ativar

- [ ] `#/entrar`: os dois botões sociais aparecem, com 48 px de altura, sem
      logos, e o divisor "ou entre com e-mail".
- [ ] `#/cadastro`: os botões dizem "Cadastrar com Google/Apple".
- [ ] Clicar em um provedor não ativado mostra o aviso no cartão.
- [ ] Cancelar o consentimento do provedor volta para `#/entrar` com a
      mensagem de cancelamento e sem parâmetros estranhos na URL.
- [ ] Primeiro login social cai em `#/completar-cadastro`; ao salvar, vai para
      `#/aguardando`.
- [ ] A conta aparece em `#/admin` e, depois de aprovada, entra no painel certo
      (organizador ou MC).
- [ ] Login social com conta já aprovada entra direto no painel ou na área do
      MC.

## 8. Reversão (só se precisar)

Depois de tratar as contas sociais existentes, para desfazer só o script 19:

```sql
drop function if exists public.completar_cadastro_social(text, text, text);
alter table public.perfis drop column if exists perfil_completo;
```

E rode `02_perfis_papeis.sql` e `09_contas_mc.sql` de novo para restaurar o
trigger anterior. Para desativar um provedor, basta desligá-lo em
**Authentication → Providers** no Supabase.
