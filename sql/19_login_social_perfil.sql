-- 19_login_social_perfil.sql
-- Login social (Google e Apple): perfil completo, trigger e conclusão de cadastro.
--
-- O que este script faz:
--   1. Adiciona `public.perfis.perfil_completo` (padrão `true`): contas que já
--      existiam e cadastros por e-mail/senha nascem completos.
--   2. Recria o trigger de cadastro para ler o nome de `nome`, `name` ou
--      `full_name` e marcar `perfil_completo = false` quando os metadados não
--      tiverem `tipo_conta` válido (caso do primeiro acesso com Google/Apple).
--      O papel continua pendente até a aprovação manual do administrador.
--   3. Cria `public.completar_cadastro_social(p_nome, p_batalha, p_tipo_conta)`:
--      o próprio usuário autenticado completa nome, tipo de conta e batalha
--      somente enquanto `perfil_completo = false` e o papel ainda é `pendente`
--      ou `mc_pendente`. A conta continua aguardando aprovação do administrador.
--   4. Registra a conclusão na auditoria.
--
-- Pré-requisito: 01_utilidades.sql, 02_perfis_papeis.sql,
-- 04_garantir_perfis.sql e 09_contas_mc.sql já rodados.
--
-- Como rodar: SQL Editor > apague tudo > cole este arquivo inteiro > Run.
-- Como conferir: o select final mostra coluna, trigger, função e grants como
-- `true` (e `anon_pode_completar = false`), além da contagem de perfis
-- incompletos.
--
-- Se rodar o 02_perfis_papeis.sql ou o 09_contas_mc.sql de novo depois deste,
-- rode este 19 de novo em seguida: eles recriam o trigger sem o nome social e
-- sem `perfil_completo`.
--
-- Reversão (só depois de tratar as contas sociais):
--   drop function if exists public.completar_cadastro_social(text, text, text);
--   alter table public.perfis drop column if exists perfil_completo;
--   e rode 02 e 09 de novo para restaurar o trigger anterior.

-- ---------------------------------------------------------------
-- Conferência de pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.perfis') is null then
    raise exception 'A tabela public.perfis não existe. Rode 02_perfis_papeis.sql antes.';
  end if;

  if to_regprocedure('public.criar_perfil_novo_usuario()') is null then
    raise exception 'A função public.criar_perfil_novo_usuario() não existe. Rode 02_perfis_papeis.sql e 09_contas_mc.sql antes.';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'perfis'
      and column_name = 'tipo_conta'
  ) then
    raise exception 'A coluna public.perfis.tipo_conta não existe. Rode 09_contas_mc.sql antes.';
  end if;

  if to_regprocedure('private.eh_admin()') is null then
    raise exception 'A função private.eh_admin() não existe. Rode 02_perfis_papeis.sql ou 04_garantir_perfis.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Coluna de perfil completo
-- ---------------------------------------------------------------
alter table public.perfis
  add column if not exists perfil_completo boolean;

update public.perfis
set perfil_completo = true
where perfil_completo is null;

alter table public.perfis
  alter column perfil_completo set default true;

alter table public.perfis
  alter column perfil_completo set not null;

-- ---------------------------------------------------------------
-- Trigger de cadastro
-- ---------------------------------------------------------------
-- Cadastro por e-mail manda `tipo_conta` valido e nasce completo.
-- Primeiro acesso social não manda `tipo_conta` e nasce incompleto, com tipo
-- provisório `organizador` e papel `pendente`; a pessoa completa o cadastro
-- depois de entrar e o administrador aprova em seguida.
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text;
  v_batalha text;
  v_tipo_bruto text;
  v_tipo text;
  v_papel text;
  v_completo boolean := false;
begin
  v_nome := coalesce(
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'nome', '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'name', '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '')
  );

  v_tipo_bruto := lower(btrim(coalesce(new.raw_user_meta_data ->> 'tipo_conta', '')));

  if v_tipo_bruto in ('organizador', 'mc') then
    v_tipo := v_tipo_bruto;
    v_completo := true;
  else
    v_tipo := 'organizador';
    v_completo := false;
  end if;

  if v_tipo = 'mc' then
    -- MC não pertence a uma batalha só; a batalha vem dos vínculos.
    v_batalha := null;
    v_papel := 'mc_pendente';
  else
    v_batalha := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'batalha_pretendida', '')), '');
    v_papel := 'pendente';
  end if;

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

  insert into public.perfis
    (id, nome, email, batalha_pretendida, papel, tipo_conta, perfil_completo)
  values
    (new.id, v_nome, new.email, v_batalha, v_papel, v_tipo, v_completo)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- A função é só de trigger: ninguém precisa chamá-la pela API.
revoke all on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Conclusão do cadastro social pelo próprio usuário
-- ---------------------------------------------------------------
create or replace function public.completar_cadastro_social(
  p_nome text,
  p_batalha text,
  p_tipo_conta text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
  v_nome text;
  v_batalha text;
  v_tipo text;
  v_papel text;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para completar o cadastro.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.perfis
  where id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Perfil não encontrado. Fale com o administrador.';
  end if;

  if v_antes.perfil_completo then
    raise exception 'Este cadastro já foi completado.';
  end if;

  if v_antes.papel not in ('pendente', 'mc_pendente') then
    raise exception 'Esta conta não pode mais completar o cadastro. Fale com o administrador.';
  end if;

  v_nome := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  if char_length(v_nome) not between 2 and 80 then
    raise exception 'Informe seu nome com 2 a 80 caracteres.';
  end if;

  v_tipo := lower(btrim(coalesce(p_tipo_conta, '')));
  if v_tipo not in ('organizador', 'mc') then
    raise exception 'Escolha se a conta é de organizador ou de MC.';
  end if;

  if v_tipo = 'mc' then
    v_batalha := null;
    v_papel := 'mc_pendente';
  else
    v_batalha := btrim(regexp_replace(coalesce(p_batalha, ''), '\s+', ' ', 'g'));
    if char_length(v_batalha) not between 2 and 80 then
      raise exception 'Informe o nome da batalha que você quer registrar.';
    end if;
    v_papel := 'pendente';
  end if;

  update public.perfis
  set nome = v_nome,
      batalha_pretendida = v_batalha,
      tipo_conta = v_tipo,
      papel = v_papel,
      perfil_completo = true
  where id = v_antes.id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', v_antes.id, 'completar_cadastro_social', to_jsonb(v_antes),
     jsonb_build_object(
       'nome', v_nome,
       'batalha_pretendida', v_batalha,
       'tipo_conta', v_tipo,
       'papel', v_papel,
       'perfil_completo', true
     ), (select auth.uid()));
end;
$$;

-- ---------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------
revoke all on function public.completar_cadastro_social(text, text, text) from public, anon;
grant execute on function public.completar_cadastro_social(text, text, text) to authenticated;

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'perfis'
      and column_name = 'perfil_completo'
  ) as coluna_perfil_completo,
  (
    select pg_get_functiondef(p.oid) like '%perfil_completo%'
       and pg_get_functiondef(p.oid) like '%full_name%'
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'criar_perfil_novo_usuario'
  ) as trigger_nome_social,
  (
    select count(*) = 1
    from pg_trigger t
    where t.tgname = 'ao_criar_usuario'
      and t.tgrelid = 'auth.users'::regclass
  ) as trigger_cadastro,
  (
    to_regprocedure('public.completar_cadastro_social(text, text, text)') is not null
  ) as funcao_completar_cadastro,
  (
    has_function_privilege(
      'authenticated',
      'public.completar_cadastro_social(text, text, text)',
      'execute'
    )
  ) as authenticated_pode_completar,
  (
    has_function_privilege(
      'anon',
      'public.completar_cadastro_social(text, text, text)',
      'execute'
    )
  ) as anon_pode_completar,
  (
    select count(*)
    from public.perfis
    where not perfil_completo
  ) as perfis_incompletos;

notify pgrst, 'reload schema';
