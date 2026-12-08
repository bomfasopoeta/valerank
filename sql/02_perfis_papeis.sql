-- ValeRANK — etapa 3
-- 02_perfis_papeis.sql
--
-- O que faz:
--   1. Cria `public.perfis`, o espelho de `auth.users` (nome, e-mail, batalha pretendida e papel).
--   2. Preenche o perfil de contas que já existiam antes deste script.
--   3. Ativa o RLS: cada pessoa vê o próprio perfil; o administrador vê todos.
--   4. Cria as funções de liberar (conta pendente ou pública), recusar e
--      revogar organizador (só admin).
--   5. Cria o trigger que gera o perfil automaticamente no cadastro.
--   6. Registra as ações do administrador na auditoria.
--
-- Como rodar: SQL Editor > cole este arquivo inteiro > Run.
-- Como conferir:
--   select papel, count(*) from public.perfis group by papel order by papel;
--   select proname from pg_proc where proname in
--     ('aprovar_organizador','recusar_organizador','revogar_organizador');
--
-- Reverter (só se precisar recomeçar):
--   drop table if exists public.perfis cascade;
--   drop function if exists public.aprovar_organizador(uuid);
--   drop function if exists public.recusar_organizador(uuid);
--   drop function if exists public.revogar_organizador(uuid);
--   drop function if exists public.criar_perfil_novo_usuario() cascade;

-- ---------------------------------------------------------------
-- Pré-requisito
-- ---------------------------------------------------------------
do $$
begin
  if to_regprocedure('private.atualizar_carimbo()') is null then
    raise exception 'Rode 01_utilidades.sql antes de 02_perfis_papeis.sql.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Tabela de perfis
-- ---------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  email text not null,
  batalha_pretendida text,
  papel text not null default 'pendente',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint perfis_nome_tamanho check (char_length(nome) between 2 and 80),
  constraint perfis_email_tamanho check (char_length(email) between 3 and 254),
  constraint perfis_batalha_tamanho check (
    batalha_pretendida is null
    or char_length(batalha_pretendida) between 2 and 80
  ),
  constraint perfis_papel_valido check (papel in ('pendente', 'publico', 'organizador', 'admin'))
);

-- O e-mail já é único em auth.users. Um índice único aqui poderia travar o
-- preenchimento de contas antigas com e-mails que só diferem em maiúsculas.
drop index if exists public.perfis_email_unico;

-- ---------------------------------------------------------------
-- Carimbo de atualização
-- ---------------------------------------------------------------
drop trigger if exists perfis_atualizado_em on public.perfis;
create trigger perfis_atualizado_em
  before update on public.perfis
  for each row execute function private.atualizar_carimbo();

-- ---------------------------------------------------------------
-- RLS e grants
-- ---------------------------------------------------------------
alter table public.perfis enable row level security;
revoke all on table public.perfis from anon, authenticated;
grant select on table public.perfis to authenticated;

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
-- Ações do administrador
-- ---------------------------------------------------------------
create or replace function public.aprovar_organizador(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode aprovar contas.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = p_usuario_id
  for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_antes.papel not in ('pendente', 'publico') then
    raise exception 'Esta conta não pode ser liberada agora (papel atual: %).', v_antes.papel;
  end if;

  update public.perfis
  set papel = 'organizador'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'aprovar_organizador', to_jsonb(v_antes),
     jsonb_build_object('papel', 'organizador'), auth.uid());
end;
$$;

create or replace function public.recusar_organizador(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode recusar contas.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = p_usuario_id
  for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_antes.papel <> 'pendente' then
    raise exception 'Esta conta não está pendente.';
  end if;

  update public.perfis
  set papel = 'publico'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'recusar_organizador', to_jsonb(v_antes),
     jsonb_build_object('papel', 'publico'), auth.uid());
end;
$$;

create or replace function public.revogar_organizador(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode revogar organizadores.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = p_usuario_id
  for update;

  if not found then
    raise exception 'Conta não encontrada.';
  end if;

  if v_antes.papel <> 'organizador' then
    raise exception 'Esta conta não é de organizador.';
  end if;

  -- Na etapa 4, bloquear aqui se a pessoa for responsável por alguma batalha
  -- até que a responsabilidade seja transferida.
  update public.perfis
  set papel = 'publico'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'revogar_organizador', to_jsonb(v_antes),
     jsonb_build_object('papel', 'publico'), auth.uid());
end;
$$;

revoke all on function public.aprovar_organizador(uuid) from public, anon;
revoke all on function public.recusar_organizador(uuid) from public, anon;
revoke all on function public.revogar_organizador(uuid) from public, anon;

grant execute on function public.aprovar_organizador(uuid) to authenticated;
grant execute on function public.recusar_organizador(uuid) to authenticated;
grant execute on function public.revogar_organizador(uuid) to authenticated;

-- ---------------------------------------------------------------
-- Preenche o perfil de contas que já existiam antes deste script.
-- Fica depois do RLS para que uma conta antiga com dado estranho não
-- impeça o painel e as permissões de serem criados.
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
-- Trigger: cria o perfil quando a conta é criada no Auth
-- ---------------------------------------------------------------
-- Fica por último de propósito: se a criação do trigger falhar, o RLS,
-- os grants e as funções do painel já ficaram prontos.
--
-- O DROP TRIGGER direto em auth.users exige ser dono da tabela, e o papel
-- do SQL Editor pode não ser. Dropar a função com CASCADE remove o trigger
-- junto e é o caminho recomendado pelo Supabase.
drop function if exists public.criar_perfil_novo_usuario() cascade;

create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text;
  v_batalha text;
begin
  v_nome := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'nome', '')), '');
  v_batalha := nullif(btrim(new.raw_user_meta_data ->> 'batalha_pretendida'), '');

  if v_nome is null or char_length(v_nome) < 2 then
    v_nome := nullif(split_part(coalesce(new.email, ''), '@', 1), '');
  end if;

  if v_nome is null or char_length(v_nome) < 2 then
    v_nome := 'Conta';
  end if;

  if char_length(v_nome) > 80 then
    v_nome := left(v_nome, 80);
  end if;

  if v_batalha is not null and char_length(v_batalha) < 2 then
    v_batalha := null;
  end if;

  if v_batalha is not null and char_length(v_batalha) > 80 then
    v_batalha := left(v_batalha, 80);
  end if;

  insert into public.perfis (id, nome, email, batalha_pretendida)
  values (new.id, v_nome, new.email, v_batalha)
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- A função é só de trigger: ninguém precisa chamá-la pela API.
revoke all on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

-- Conferência rápida:
select papel, count(*) as contas
from public.perfis
group by papel
order by papel;
