-- ValeRANK — etapa 3
-- 03_funcoes_admin.sql
--
-- O que faz: cria as três funções que o painel do administrador chama:
--   aprovar_organizador, recusar_organizador e revogar_organizador.
--
-- Como rodar: SQL Editor > cole este arquivo inteiro > Run.
-- Pré-requisito: 01_utilidades.sql e 02_perfis_papeis.sql já rodados.
--
-- Como conferir: o resultado no fim lista as três funções e se o papel
-- `authenticated` pode executá-las.

-- ---------------------------------------------------------------
-- Pré-requisito
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.perfis') is null then
    raise exception 'A tabela public.perfis não existe. Rode 02_perfis_papeis.sql antes.';
  end if;

  if to_regprocedure('private.eh_admin()') is null then
    raise exception 'A função private.eh_admin() não existe. Rode 02_perfis_papeis.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Aprovar / liberar organizador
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

-- ---------------------------------------------------------------
-- Recusar conta pendente
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- Revogar organizador
-- ---------------------------------------------------------------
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

-- Conferência rápida:
select
  p.proname as funcao,
  pg_get_function_identity_arguments(p.oid) as argumentos,
  has_function_privilege('authenticated', p.oid, 'execute') as authenticated_pode_executar
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('aprovar_organizador', 'recusar_organizador', 'revogar_organizador')
order by p.proname;
