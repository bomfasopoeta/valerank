# Scripts SQL — ValeRANK

Rode **um arquivo por vez**, nesta ordem, no **SQL Editor** do Supabase
(painel do projeto → SQL Editor → New query → cole → Run).

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 1 | `01_utilidades.sql` | Cria o schema `private`, a tabela `auditoria` e a função de carimbo. | O resultado no fim do script mostra `linhas_auditoria = 0` e `funcao_carimbo_criada = true`. |
| 2 | `02_perfis_papeis.sql` | Cria `perfis`, o trigger de cadastro, o RLS, as funções de aprovar/recusar/revogar e preenche o perfil de contas que já existiam. | O resultado no fim mostra a contagem de contas por papel. |
| 3 | `99_admin_inicial.sql` | Torna a sua conta administradora. | Troque o e-mail antes de rodar; o resultado lista os administradores. |
| 4 | `99_senha_provisoria.sql` | Define uma senha provisória para alguém (sem e-mail). | Troque o e-mail e a senha antes de rodar; use só quando alguém pedir. |

## Antes de rodar

1. Confirme no painel do Supabase que a confirmação de e-mail está **desativada**
   (Authentication → Providers → Email).
2. Rode `01_utilidades.sql` e `02_perfis_papeis.sql` nesta ordem. Se um deles
   falhar, pare e me envie a mensagem.
3. Crie sua conta pelo site (`#/cadastro`). O trigger do passo 2 gera o perfil.
   Se a conta já existia antes, o script 02 também preenche o perfil dela.
4. Rode `99_admin_inicial.sql` com o seu e-mail.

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
