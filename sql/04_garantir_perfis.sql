-- ValeRANK — etapa 3
-- 04_garantir_perfis.sql
--
-- O que faz: garante o que o painel do administrador precisa para enxergar
-- todas as contas:
--   1. Recria a função private.eh_admin() e as duas políticas de leitura.
--   2. Preenche o perfil de contas antigas que ainda não têm perfil.
--   3. Confere o trigger de cadastro em auth.users e tenta criá-lo se faltar.
--   4. Mostra um resumo do estado no fim.
--
-- É seguro rodar de novo: não apaga dados.
-- Pré-requisito: 01_utilidades.sql e 02_perfis_papeis.sql já rodados.
-- Como rodar: SQL Editor > apague tudo > cole este arquivo inteiro > Run.
-- Confira que nada está selecionado antes de clicar em Run.

-- ---------------------------------------------------------------
-- Pré-requisito
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.perfis') is null then
    raise exception 'A tabela public.perfis não existe. Rode 02_perfis_papeis.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Função que responde "a pessoa logada é admin?"
-- ---------------------------------------------------------------
grant usage on schema private to authenticated;

create or replace function private.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perfis
    where id = (select auth.uid())
      and papel = 'admin'
  );
$$;

revoke all on function private.eh_admin() from public;
grant execute on function private.eh_admin() to authenticated;

-- ---------------------------------------------------------------
-- Políticas de leitura: o próprio perfil e, para o admin, todos
-- ---------------------------------------------------------------
drop policy if exists perfis_le_proprio on public.perfis;
create policy perfis_le_proprio
  on public.perfis
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists perfis_admin_le_todos on public.perfis;
create policy perfis_admin_le_todos
  on public.perfis
  for select
  to authenticated
  using ((select private.eh_admin()));

-- ---------------------------------------------------------------
-- Perfis de contas antigas
-- ---------------------------------------------------------------
insert into public.perfis (id, nome, email, batalha_pretendida)
select
  u.id,
  left(
    case
      when char_length(btrim(coalesce(u.raw_user_meta_data ->> 'nome', ''))) >= 2
        then btrim(u.raw_user_meta_data ->> 'nome')
      when char_length(split_part(u.email, '@', 1)) >= 2
        then split_part(u.email, '@', 1)
      else 'Conta'
    end,
    80
  ),
  u.email,
  case
    when char_length(btrim(coalesce(u.raw_user_meta_data ->> 'batalha_pretendida', ''))) >= 2
      then left(btrim(u.raw_user_meta_data ->> 'batalha_pretendida'), 80)
    else null
  end
from auth.users u
where u.email is not null
on conflict (id) do nothing;

-- ---------------------------------------------------------------
-- Trigger de cadastro
-- Só tenta criar se a função existir. Se o SQL Editor não tiver
-- permissão em auth.users, avisa e segue sem derrubar o resto.
-- ---------------------------------------------------------------
do $$
begin
  if to_regprocedure('public.criar_perfil_novo_usuario()') is null then
    raise warning 'A função public.criar_perfil_novo_usuario() não existe. Rode 02_perfis_papeis.sql inteiro.';
    return;
  end if;

  if not exists (
    select 1
    from pg_trigger
    where tgname = 'ao_criar_usuario'
      and tgrelid = to_regclass('auth.users')
  ) then
    begin
      execute 'create trigger ao_criar_usuario
        after insert on auth.users
        for each row execute function public.criar_perfil_novo_usuario()';
    exception
      when insufficient_privilege then
        raise warning 'Sem permissão para criar o trigger em auth.users. Contas novas podem não gerar perfil.';
    end;
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Resumo do estado
-- ---------------------------------------------------------------
select
  (select string_agg(polname::text, ', ' order by polname)
     from pg_policy
    where polrelid = 'public.perfis'::regclass) as politicas,
  (select prosecdef
     from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname = 'eh_admin') as eh_admin_security_definer,
  (select pg_get_userbyid(p.proowner)
     from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname = 'eh_admin') as eh_admin_dono,
  (select count(*) from pg_trigger
    where tgname = 'ao_criar_usuario'
      and tgrelid = to_regclass('auth.users')) > 0 as trigger_cadastro,
  (select count(*) from public.perfis where papel = 'admin') as administradores,
  (select count(*) from public.perfis where papel = 'organizador') as organizadores,
  (select count(*) from public.perfis where papel = 'pendente') as pendentes,
  (select count(*) from public.perfis where papel = 'publico') as publicos;
