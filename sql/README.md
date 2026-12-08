# Scripts SQL — ValeRANK

Rode **um arquivo por vez**, nesta ordem, no **SQL Editor** do Supabase
(painel do projeto → SQL Editor → New query → cole → Run).

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 1 | `01_utilidades.sql` | Cria o schema `private`, a tabela `auditoria` e a função de carimbo. | O resultado no fim do script mostra `linhas_auditoria = 0` e `funcao_carimbo_criada = true`. |
| 2 | `02_perfis_papeis.sql` | Cria `perfis`, o RLS, o trigger de cadastro e preenche o perfil de contas que já existiam. | O resultado no fim mostra a contagem de contas por papel. |
| 3 | `03_funcoes_admin.sql` | Cria (ou recria) as funções de aprovar, recusar e revogar organizador. | O resultado no fim lista as três funções com `authenticated_pode_executar = true`. |
| 4 | `04_garantir_perfis.sql` | Garante a leitura de todos os perfis pelo admin, o preenchimento de contas antigas e o trigger de cadastro. | O resultado no fim mostra `perfis_admin_le_todos, perfis_le_proprio`, `eh_admin_security_definer = true` e `trigger_cadastro = true`. |
| 5 | `99_admin_inicial.sql` | Torna a sua conta administradora. | Troque `COLOQUE-O-EMAIL-AQUI` pelo seu e-mail antes de rodar; o resultado lista os administradores. |
| 6 | `99_senha_provisoria.sql` | Define uma senha provisória para alguém (sem e-mail). | Troque `COLOQUE-O-EMAIL-AQUI` e `TROQUE` antes de rodar; use só quando alguém pedir. |

## Antes de rodar

1. Confirme no painel do Supabase que a confirmação de e-mail está **desativada**
   (Authentication → Providers → Email).
2. Rode `01_utilidades.sql`, `02_perfis_papeis.sql`, `03_funcoes_admin.sql` e
   `04_garantir_perfis.sql` nesta ordem. Se um deles falhar, pare e me envie a
   mensagem.
3. Crie sua conta pelo site (`#/cadastro`). O trigger do passo 2 gera o perfil.
   Se a conta já existia antes, o script 02 também preenche o perfil dela.
4. Rode `99_admin_inicial.sql` com o seu e-mail.
5. Depois de rodar o 03, rode `notify pgrst, 'reload schema';` para a API
   enxergar as funções novas.

> Se o painel do administrador mostrar só a sua conta, rode o
> `04_garantir_perfis.sql`: ele recria a política que deixa o admin ver todos
> os perfis.

> No SQL Editor, confira se o arquivo inteiro está selecionado antes de clicar
> em **Run**. Se apenas um trecho estiver selecionado, só ele roda.

## Se o perfil não aparecer

Se o site mostrar **Perfil não encontrado** logo depois do cadastro, rode esta
consulta no SQL Editor e me envie o resultado:

```sql
select 'tabela perfis' as item,
       (to_regclass('public.perfis') is not null)::text as estado
union all
select 'rls em perfis',
       coalesce((select relrowsecurity::text from pg_class
                 where oid = to_regclass('public.perfis')), 'sem tabela')
union all
select 'grant select authenticated',
       coalesce(has_table_privilege('authenticated', 'public.perfis', 'select')::text, 'sem tabela')
union all
select 'grant select anon',
       coalesce(has_table_privilege('anon', 'public.perfis', 'select')::text, 'sem tabela')
union all
select 'trigger ao_criar_usuario',
       (exists (select 1 from pg_trigger
                where tgname = 'ao_criar_usuario'
                  and tgrelid = to_regclass('auth.users')))::text
union all
select 'trigger perfis_atualizado_em',
       (exists (select 1 from pg_trigger
                where tgname = 'perfis_atualizado_em'
                  and tgrelid = to_regclass('public.perfis')))::text
union all
select 'funcao criar_perfil_novo_usuario',
       (to_regprocedure('public.criar_perfil_novo_usuario()') is not null)::text
union all
select 'funcao private.atualizar_carimbo',
       (to_regprocedure('private.atualizar_carimbo()') is not null)::text
union all
select 'funcao private.eh_admin',
       (to_regprocedure('private.eh_admin()') is not null)::text
union all
select 'funcao aprovar_organizador',
       (to_regprocedure('public.aprovar_organizador(uuid)') is not null)::text
union all
select 'funcao recusar_organizador',
       (to_regprocedure('public.recusar_organizador(uuid)') is not null)::text
union all
select 'funcao revogar_organizador',
       (to_regprocedure('public.revogar_organizador(uuid)') is not null)::text
union all
select 'policies em perfis',
       (select count(*)::text from pg_policies
        where schemaname = 'public' and tablename = 'perfis')
union all
select 'linhas em perfis',
       (select count(*)::text from public.perfis)
union all
select 'contas em auth.users',
       (select count(*)::text from auth.users);
```

## O que cada papel pode fazer

- `pendente`: entrou, mas ainda não foi liberado. Vê a tela de aguardando.
- `publico`: conta sem permissão de organizar. Vê o site e o próprio perfil.
- `organizador`: pode criar e gerir batalhas (a partir da etapa 4).
- `admin`: vê todos os perfis, aprova, recusa, revoga e libera organizadores de novo.

O papel fica em `public.perfis.papel`, nunca em `user_metadata`. Ninguém
consegue alterar o próprio papel pelo site: só as funções de administrador
(ou o SQL Editor) mudam esse campo.

`aprovar_organizador` aceita conta `pendente` ou `publico`. Assim, uma conta
recusada ou revogada pode ser liberada de novo pelo painel, sem SQL.

## Reverter

Os scripts são idempotentes na primeira execução. Para recomeçar do zero
(apaga os perfis e a auditoria, **não apaga as contas do Auth**):

```sql
drop table if exists public.perfis cascade;
drop table if exists public.auditoria;
drop function if exists public.aprovar_organizador(uuid);
drop function if exists public.recusar_organizador(uuid);
drop function if exists public.revogar_organizador(uuid);
drop function if exists public.criar_perfil_novo_usuario() cascade;
drop schema if exists private cascade;
```

Para apagar uma conta de teste, use o painel do Supabase
(Authentication → Users). O perfil correspondente é apagado junto.
