-- ValeRANK — etapa 4
-- 05_batalhas_equipe.sql
--
-- O que faz:
--   1. Cria public.batalhas (nome, cidade, endereço, dia, frequência, foto e situação).
--   2. Cria public.batalha_coorganizadores.
--   3. Cria o bucket público "batalhas" e as políticas da foto.
--   4. Cria as funções de criar/editar/excluir/restaurar/desativar batalha,
--      gerir a equipe, transferir a responsabilidade e definir a foto.
--   5. Atualiza revogar_organizador: bloqueia quem responde por batalha e
--      remove os vínculos de co-organização.
--   6. Ativa o RLS, os grants e a auditoria.
--
-- Pré-requisitos: 01, 02, 03 e 04 já rodados.
-- Como rodar: SQL Editor > apague tudo > cole este arquivo inteiro >
-- Ctrl+A para selecionar todo o conteúdo > Run.
-- Confira que a seleção começa em "-- ValeRANK" e termina no select de conferência.
--
-- Observação: este arquivo substitui a função revogar_organizador criada no 03.
-- Se você rodar o 03 de novo depois, rode este 05 de novo em seguida.

-- ---------------------------------------------------------------
-- Pré-requisitos
-- ---------------------------------------------------------------
do $$
begin
  if to_regclass('public.perfis') is null then
    raise exception 'A tabela public.perfis não existe. Rode 02_perfis_papeis.sql antes.';
  end if;

  if to_regprocedure('private.eh_admin()') is null then
    raise exception 'A função private.eh_admin() não existe. Rode 04_garantir_perfis.sql antes.';
  end if;

  if to_regprocedure('public.revogar_organizador(uuid)') is null then
    raise exception 'A função public.revogar_organizador(uuid) não existe. Rode 03_funcoes_admin.sql antes.';
  end if;
end;
$$;

-- ---------------------------------------------------------------
-- Funções internas
-- ---------------------------------------------------------------

-- Deixa o nome pronto para a URL: minúsculo, sem acentos e com hífens.
create or replace function private.slugificar(p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from
    regexp_replace(
      translate(
        lower(coalesce(p_texto, '')),
        'áàâãäéèêëíìîïóòôõöúùûüçñ',
        'aaaaaeeeeiiiiooooouuuucn'
      ),
      '[^a-z0-9]+', '-', 'g'
    )
  );
$$;

-- A pessoa logada pode criar e gerir batalhas?
create or replace function private.eh_organizador()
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
      and papel in ('organizador', 'admin')
  );
$$;

-- A pessoa logada faz parte desta batalha (responsável, co-organizadora ou admin)?
-- PL/pgSQL de propósito: as tabelas de batalha são criadas depois desta função,
-- e uma função SQL seria validada na criação, quando as tabelas ainda não existem.
create or replace function private.eh_equipe(p_batalha_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return private.eh_organizador()
    and exists (
      select 1
      from public.batalhas b
      where b.id = p_batalha_id
        and (
          b.responsavel_id = (select auth.uid())
          or exists (
            select 1
            from public.batalha_coorganizadores c
            where c.batalha_id = b.id
              and c.usuario_id = (select auth.uid())
          )
          or exists (
            select 1
            from public.perfis p
            where p.id = (select auth.uid())
              and p.papel = 'admin'
          )
        )
    );
end;
$$;

-- A pessoa logada é a responsável ou admin?
create or replace function private.eh_responsavel_ou_admin(p_batalha_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return private.eh_organizador()
    and exists (
      select 1
      from public.batalhas b
      where b.id = p_batalha_id
        and (
          b.responsavel_id = (select auth.uid())
          or exists (
            select 1
            from public.perfis p
            where p.id = (select auth.uid())
              and p.papel = 'admin'
          )
        )
    );
end;
$$;

revoke all on function private.slugificar(text) from public;
revoke all on function private.eh_organizador() from public;
revoke all on function private.eh_equipe(uuid) from public;
revoke all on function private.eh_responsavel_ou_admin(uuid) from public;

grant execute on function private.eh_organizador() to authenticated;
grant execute on function private.eh_equipe(uuid) to authenticated;
grant execute on function private.eh_responsavel_ou_admin(uuid) to authenticated;

-- ---------------------------------------------------------------
-- Tabela de batalhas
-- ---------------------------------------------------------------
create table if not exists public.batalhas (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  nome text not null,
  cidade text not null,
  endereco text not null,
  dia_semana text,
  frequencia text not null,
  frequencia_detalhe text,
  descricao text,
  foto_path text,
  responsavel_id uuid not null references public.perfis (id),
  ativa boolean not null default true,
  excluida_em timestamptz,
  demo boolean not null default false,
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_por uuid references public.perfis (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  constraint batalhas_slug_unico unique (slug),
  constraint batalhas_slug_tamanho check (char_length(slug) between 2 and 80),
  constraint batalhas_nome_tamanho check (char_length(nome) between 2 and 80),
  constraint batalhas_cidade_tamanho check (char_length(cidade) between 2 and 80),
  constraint batalhas_endereco_tamanho check (char_length(endereco) between 2 and 160),
  constraint batalhas_dia_valido check (
    dia_semana is null
    or dia_semana in ('segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo')
  ),
  constraint batalhas_frequencia_valida check (
    frequencia in ('semanal', 'quinzenal', 'mensal', 'outra')
  ),
  constraint batalhas_frequencia_detalhe check (
    (frequencia = 'outra'
      and frequencia_detalhe is not null
      and char_length(frequencia_detalhe) between 2 and 160)
    or (frequencia <> 'outra' and frequencia_detalhe is null)
  ),
  constraint batalhas_descricao_tamanho check (
    descricao is null or char_length(descricao) <= 500
  ),
  constraint batalhas_foto_tamanho check (
    foto_path is null or char_length(foto_path) <= 220
  )
);

create index if not exists batalhas_responsavel_idx
  on public.batalhas (responsavel_id);

create index if not exists batalhas_publicas_idx
  on public.batalhas (ativa, criado_em)
  where excluida_em is null;

drop trigger if exists batalhas_atualizado_em on public.batalhas;
create trigger batalhas_atualizado_em
  before update on public.batalhas
  for each row execute function private.atualizar_carimbo();

-- ---------------------------------------------------------------
-- Equipe da batalha
-- ---------------------------------------------------------------
create table if not exists public.batalha_coorganizadores (
  batalha_id uuid not null references public.batalhas (id) on delete cascade,
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  criado_por uuid references public.perfis (id) on delete set null,
  criado_em timestamptz not null default now(),
  primary key (batalha_id, usuario_id)
);

create index if not exists batalha_coorganizadores_usuario_idx
  on public.batalha_coorganizadores (usuario_id);

-- ---------------------------------------------------------------
-- RLS e grants
-- ---------------------------------------------------------------
alter table public.batalhas enable row level security;
revoke all on table public.batalhas from anon, authenticated;
grant select on table public.batalhas to anon, authenticated;

drop policy if exists batalhas_publicas on public.batalhas;
create policy batalhas_publicas
  on public.batalhas
  for select
  to anon, authenticated
  using (ativa and excluida_em is null);

drop policy if exists batalhas_equipe on public.batalhas;
create policy batalhas_equipe
  on public.batalhas
  for select
  to authenticated
  using ((select private.eh_equipe(id)));

alter table public.batalha_coorganizadores enable row level security;
revoke all on table public.batalha_coorganizadores from anon, authenticated;
grant select on table public.batalha_coorganizadores to authenticated;

drop policy if exists batalha_coorganizadores_equipe on public.batalha_coorganizadores;
create policy batalha_coorganizadores_equipe
  on public.batalha_coorganizadores
  for select
  to authenticated
  using ((select private.eh_equipe(batalha_id)));

-- ---------------------------------------------------------------
-- Validação dos campos da batalha
-- ---------------------------------------------------------------
create or replace function private.normalizar_batalha(
  p_nome text,
  p_cidade text,
  p_endereco text,
  p_dia_semana text,
  p_frequencia text,
  p_frequencia_detalhe text,
  p_descricao text
)
returns table (
  nome text,
  cidade text,
  endereco text,
  dia_semana text,
  frequencia text,
  frequencia_detalhe text,
  descricao text
)
language plpgsql
set search_path = ''
as $$
declare
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_cidade text := btrim(regexp_replace(coalesce(p_cidade, ''), '\s+', ' ', 'g'));
  v_endereco text := btrim(regexp_replace(coalesce(p_endereco, ''), '\s+', ' ', 'g'));
  v_dia text := nullif(lower(btrim(coalesce(p_dia_semana, ''))), '');
  v_frequencia text := nullif(lower(btrim(coalesce(p_frequencia, ''))), '');
  v_detalhe text := nullif(btrim(regexp_replace(coalesce(p_frequencia_detalhe, ''), '\s+', ' ', 'g')), '');
  v_descricao text := nullif(btrim(regexp_replace(coalesce(p_descricao, ''), '\s+', ' ', 'g')), '');
begin
  if char_length(v_nome) < 2 then
    raise exception 'Informe o nome da batalha com pelo menos 2 caracteres.'
      using errcode = '22023';
  end if;

  if char_length(v_nome) > 80 then
    raise exception 'O nome da batalha pode ter no máximo 80 caracteres.'
      using errcode = '22023';
  end if;

  if char_length(v_cidade) < 2 then
    raise exception 'Informe a cidade da batalha com pelo menos 2 caracteres.'
      using errcode = '22023';
  end if;

  if char_length(v_cidade) > 80 then
    raise exception 'A cidade pode ter no máximo 80 caracteres.'
      using errcode = '22023';
  end if;

  if char_length(v_endereco) < 2 then
    raise exception 'Informe o endereço da batalha com pelo menos 2 caracteres.'
      using errcode = '22023';
  end if;

  if char_length(v_endereco) > 160 then
    raise exception 'O endereço pode ter no máximo 160 caracteres.'
      using errcode = '22023';
  end if;

  if v_dia is not null and v_dia not in
    ('segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo') then
    raise exception 'Escolha um dia da semana válido ou "sem dia fixo".'
      using errcode = '22023';
  end if;

  if v_frequencia is null then
    raise exception 'Escolha a frequência da batalha.'
      using errcode = '22023';
  end if;

  if v_frequencia not in ('semanal', 'quinzenal', 'mensal', 'outra') then
    raise exception 'Escolha a frequência da batalha.'
      using errcode = '22023';
  end if;

  if v_frequencia = 'outra' then
    if v_detalhe is null or char_length(v_detalhe) < 2 then
      raise exception 'Explique a frequência quando escolher "outra".'
        using errcode = '22023';
    end if;

    if char_length(v_detalhe) > 160 then
      raise exception 'A explicação da frequência pode ter no máximo 160 caracteres.'
        using errcode = '22023';
    end if;
  else
    if v_detalhe is not null then
      raise exception 'A explicação da frequência só vale para a opção "outra".'
        using errcode = '22023';
    end if;
  end if;

  if v_descricao is not null and char_length(v_descricao) > 500 then
    raise exception 'A descrição pode ter no máximo 500 caracteres.'
      using errcode = '22023';
  end if;

  return query
    select v_nome, v_cidade, v_endereco, v_dia, v_frequencia, v_detalhe, v_descricao;
end;
$$;

-- ---------------------------------------------------------------
-- Criar batalha
-- ---------------------------------------------------------------
create or replace function public.criar_batalha(
  p_nome text,
  p_cidade text,
  p_endereco text,
  p_dia_semana text,
  p_frequencia text,
  p_frequencia_detalhe text default null,
  p_descricao text default null
)
returns table (id uuid, slug text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text;
  v_cidade text;
  v_endereco text;
  v_dia text;
  v_frequencia text;
  v_detalhe text;
  v_descricao text;
  v_base text;
  v_slug text;
  v_tentativa integer := 1;
  v_id uuid;
begin
  if not private.eh_organizador() then
    raise exception 'Só um organizador liberado pode criar batalha.'
      using errcode = '42501';
  end if;

  select n.nome, n.cidade, n.endereco, n.dia_semana, n.frequencia,
         n.frequencia_detalhe, n.descricao
    into v_nome, v_cidade, v_endereco, v_dia, v_frequencia, v_detalhe, v_descricao
  from private.normalizar_batalha(
    p_nome, p_cidade, p_endereco, p_dia_semana, p_frequencia,
    p_frequencia_detalhe, p_descricao
  ) n;

  v_base := left(private.slugificar(v_nome), 60);
  if v_base is null or char_length(v_base) < 2 then
    v_base := 'batalha';
  end if;

  v_slug := v_base;
  while exists (select 1 from public.batalhas b where b.slug = v_slug) loop
    v_tentativa := v_tentativa + 1;
    v_slug := left(v_base, 60) || '-' || v_tentativa;
  end loop;

  insert into public.batalhas as b (
    slug, nome, cidade, endereco, dia_semana, frequencia,
    frequencia_detalhe, descricao, responsavel_id, criado_por, atualizado_por
  )
  values (
    v_slug, v_nome, v_cidade, v_endereco, v_dia, v_frequencia,
    v_detalhe, v_descricao, (select auth.uid()), (select auth.uid()), (select auth.uid())
  )
  returning b.id into v_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', v_id, 'criar_batalha', null,
    jsonb_build_object(
      'slug', v_slug, 'nome', v_nome, 'cidade', v_cidade, 'endereco', v_endereco,
      'dia_semana', v_dia, 'frequencia', v_frequencia,
      'frequencia_detalhe', v_detalhe, 'responsavel_id', (select auth.uid())
    ),
    (select auth.uid())
  );

  return query select v_id, v_slug;
end;
$$;

-- ---------------------------------------------------------------
-- Editar batalha
-- ---------------------------------------------------------------
create or replace function public.atualizar_batalha(
  p_batalha_id uuid,
  p_nome text,
  p_cidade text,
  p_endereco text,
  p_dia_semana text,
  p_frequencia text,
  p_frequencia_detalhe text default null,
  p_descricao text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.batalhas%rowtype;
  v_nome text;
  v_cidade text;
  v_endereco text;
  v_dia text;
  v_frequencia text;
  v_detalhe text;
  v_descricao text;
begin
  if not private.eh_equipe(p_batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.batalhas
  where id = p_batalha_id
  for update;

  if not found then
    raise exception 'Batalha não encontrada.';
  end if;

  select n.nome, n.cidade, n.endereco, n.dia_semana, n.frequencia,
         n.frequencia_detalhe, n.descricao
    into v_nome, v_cidade, v_endereco, v_dia, v_frequencia, v_detalhe, v_descricao
  from private.normalizar_batalha(
    p_nome, p_cidade, p_endereco, p_dia_semana, p_frequencia,
    p_frequencia_detalhe, p_descricao
  ) n;

  update public.batalhas
  set nome = v_nome,
      cidade = v_cidade,
      endereco = v_endereco,
      dia_semana = v_dia,
      frequencia = v_frequencia,
      frequencia_detalhe = v_detalhe,
      descricao = v_descricao,
      atualizado_por = (select auth.uid())
  where id = p_batalha_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'atualizar_batalha', to_jsonb(v_antes),
    jsonb_build_object(
      'nome', v_nome, 'cidade', v_cidade, 'endereco', v_endereco,
      'dia_semana', v_dia, 'frequencia', v_frequencia,
      'frequencia_detalhe', v_detalhe, 'descricao', v_descricao
    ),
    (select auth.uid())
  );
end;
$$;

-- ---------------------------------------------------------------
-- Foto da batalha (o arquivo é enviado antes para o Storage)
-- ---------------------------------------------------------------
create or replace function public.definir_foto(p_batalha_id uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.batalhas%rowtype;
  v_path text := nullif(btrim(coalesce(p_path, '')), '');
begin
  if not private.eh_equipe(p_batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.batalhas
  where id = p_batalha_id
  for update;

  if not found then
    raise exception 'Batalha não encontrada.';
  end if;

  if v_path is not null then
    if char_length(v_path) > 220 then
      raise exception 'O caminho da foto é longo demais.'
        using errcode = '22023';
    end if;

    if v_path like '%..%' then
      raise exception 'O caminho da foto é inválido.'
        using errcode = '22023';
    end if;

    if v_path !~ ('^' || p_batalha_id::text || '/[A-Za-z0-9._-]{1,140}$') then
      raise exception 'A foto precisa estar na pasta desta batalha.'
        using errcode = '22023';
    end if;
  end if;

  update public.batalhas
  set foto_path = v_path,
      atualizado_por = (select auth.uid())
  where id = p_batalha_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'definir_foto',
    jsonb_build_object('foto_path', v_antes.foto_path),
    jsonb_build_object('foto_path', v_path),
    (select auth.uid())
  );
end;
$$;

-- ---------------------------------------------------------------
-- Excluir (lógico), restaurar, desativar e reativar
-- ---------------------------------------------------------------
create or replace function public.excluir_batalha(p_batalha_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.batalhas%rowtype;
begin
  if not private.eh_responsavel_ou_admin(p_batalha_id) then
    raise exception 'Só a pessoa responsável ou o administrador pode excluir a batalha.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.batalhas
  where id = p_batalha_id
  for update;

  if not found then
    raise exception 'Batalha não encontrada.';
  end if;

  if v_antes.excluida_em is not null then
    raise exception 'Esta batalha já está excluída.';
  end if;

  update public.batalhas
  set excluida_em = now(),
      atualizado_por = (select auth.uid())
  where id = p_batalha_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'excluir_batalha', to_jsonb(v_antes),
    jsonb_build_object('excluida_em', now()),
    (select auth.uid())
  );
end;
$$;

create or replace function public.restaurar_batalha(p_batalha_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.batalhas%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode restaurar batalhas.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.batalhas
  where id = p_batalha_id
  for update;

  if not found then
    raise exception 'Batalha não encontrada.';
  end if;

  if v_antes.excluida_em is null then
    raise exception 'Esta batalha não está excluída.';
  end if;

  update public.batalhas
  set excluida_em = null,
      atualizado_por = (select auth.uid())
  where id = p_batalha_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'restaurar_batalha',
    jsonb_build_object('excluida_em', v_antes.excluida_em),
    jsonb_build_object('excluida_em', null),
    (select auth.uid())
  );
end;
$$;

create or replace function public.desativar_batalha(p_batalha_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.batalhas%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode desativar batalhas.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.batalhas
  where id = p_batalha_id
  for update;

  if not found then
    raise exception 'Batalha não encontrada.';
  end if;

  if not v_antes.ativa then
    raise exception 'Esta batalha já está desativada.';
  end if;

  update public.batalhas
  set ativa = false,
      atualizado_por = (select auth.uid())
  where id = p_batalha_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'desativar_batalha',
    jsonb_build_object('ativa', true),
    jsonb_build_object('ativa', false),
    (select auth.uid())
  );
end;
$$;

create or replace function public.reativar_batalha(p_batalha_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.batalhas%rowtype;
begin
  if not private.eh_admin() then
    raise exception 'Apenas o administrador pode reativar batalhas.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.batalhas
  where id = p_batalha_id
  for update;

  if not found then
    raise exception 'Batalha não encontrada.';
  end if;

  if v_antes.ativa then
    raise exception 'Esta batalha já está ativa.';
  end if;

  update public.batalhas
  set ativa = true,
      atualizado_por = (select auth.uid())
  where id = p_batalha_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'reativar_batalha',
    jsonb_build_object('ativa', false),
    jsonb_build_object('ativa', true),
    (select auth.uid())
  );
end;
$$;

-- ---------------------------------------------------------------
-- Equipe: adicionar, remover e transferir a responsabilidade
-- ---------------------------------------------------------------
create or replace function public.adicionar_coorganizador(
  p_batalha_id uuid,
  p_email text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.batalhas%rowtype;
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_usuario public.perfis%rowtype;
begin
  if not private.eh_responsavel_ou_admin(p_batalha_id) then
    raise exception 'Só a pessoa responsável ou o administrador pode adicionar co-organizadores.'
      using errcode = '42501';
  end if;

  select * into v_antes
  from public.batalhas
  where id = p_batalha_id;

  if not found then
    raise exception 'Batalha não encontrada.';
  end if;

  if v_email = '' then
    raise exception 'Informe o e-mail de quem vai ser co-organizador.'
      using errcode = '22023';
  end if;

  select * into v_usuario
  from public.perfis
  where lower(email) = v_email;

  if not found then
    raise exception 'Não existe conta com esse e-mail.';
  end if;

  if v_usuario.id = v_antes.responsavel_id then
    raise exception 'Essa conta já é a responsável pela batalha.';
  end if;

  if v_usuario.papel = 'admin' then
    raise exception 'Essa conta é de administrador e já tem acesso.';
  end if;

  if v_usuario.papel <> 'organizador' then
    raise exception 'Essa conta ainda não foi liberada como organizadora.';
  end if;

  if exists (
    select 1
    from public.batalha_coorganizadores c
    where c.batalha_id = p_batalha_id
      and c.usuario_id = v_usuario.id
  ) then
    raise exception 'Essa conta já é co-organizadora desta batalha.';
  end if;

  insert into public.batalha_coorganizadores (batalha_id, usuario_id, criado_por)
  values (p_batalha_id, v_usuario.id, (select auth.uid()));

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'adicionar_coorganizador', null,
    jsonb_build_object('usuario_id', v_usuario.id, 'email', v_usuario.email),
    (select auth.uid())
  );
end;
$$;

create or replace function public.remover_coorganizador(
  p_batalha_id uuid,
  p_usuario_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_removido public.batalha_coorganizadores%rowtype;
begin
  if not private.eh_responsavel_ou_admin(p_batalha_id) then
    raise exception 'Só a pessoa responsável ou o administrador pode remover co-organizadores.'
      using errcode = '42501';
  end if;

  delete from public.batalha_coorganizadores
  where batalha_id = p_batalha_id
    and usuario_id = p_usuario_id
  returning * into v_removido;

  if not found then
    raise exception 'Essa conta não é co-organizadora desta batalha.';
  end if;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'remover_coorganizador',
    jsonb_build_object('usuario_id', v_removido.usuario_id), null,
    (select auth.uid())
  );
end;
$$;

create or replace function public.transferir_responsavel(
  p_batalha_id uuid,
  p_novo_usuario_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batalha public.batalhas%rowtype;
  v_novo public.perfis%rowtype;
  v_antigo public.perfis%rowtype;
begin
  if not private.eh_responsavel_ou_admin(p_batalha_id) then
    raise exception 'Só a pessoa responsável ou o administrador pode transferir a responsabilidade.'
      using errcode = '42501';
  end if;

  select * into v_batalha
  from public.batalhas
  where id = p_batalha_id
  for update;

  if not found then
    raise exception 'Batalha não encontrada.';
  end if;

  if p_novo_usuario_id = v_batalha.responsavel_id then
    raise exception 'Essa conta já é a responsável pela batalha.';
  end if;

  if not exists (
    select 1
    from public.batalha_coorganizadores c
    where c.batalha_id = p_batalha_id
      and c.usuario_id = p_novo_usuario_id
  ) then
    raise exception 'Escolha um co-organizador para receber a responsabilidade.'
      using errcode = '22023';
  end if;

  select * into v_novo
  from public.perfis
  where id = p_novo_usuario_id;

  if not found or v_novo.papel <> 'organizador' then
    raise exception 'Essa conta não está liberada como organizadora.'
      using errcode = '22023';
  end if;

  select * into v_antigo
  from public.perfis
  where id = v_batalha.responsavel_id;

  update public.batalhas
  set responsavel_id = p_novo_usuario_id,
      atualizado_por = (select auth.uid())
  where id = p_batalha_id;

  delete from public.batalha_coorganizadores
  where batalha_id = p_batalha_id
    and usuario_id = p_novo_usuario_id;

  -- O antigo responsável continua na equipe como co-organizador, a menos
  -- que seja admin (admin já tem acesso e não entra na lista de co).
  if v_antigo.id is not null
    and v_antigo.papel = 'organizador'
    and v_antigo.id <> p_novo_usuario_id then
    insert into public.batalha_coorganizadores (batalha_id, usuario_id, criado_por)
    values (p_batalha_id, v_antigo.id, (select auth.uid()))
    on conflict (batalha_id, usuario_id) do nothing;
  end if;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values (
    'batalhas', p_batalha_id, 'transferir_responsavel',
    jsonb_build_object('responsavel_id', v_batalha.responsavel_id),
    jsonb_build_object('responsavel_id', p_novo_usuario_id),
    (select auth.uid())
  );
end;
$$;

-- ---------------------------------------------------------------
-- Leitura da equipe e das minhas batalhas
-- ---------------------------------------------------------------
create or replace function public.equipe_batalha(p_batalha_id uuid)
returns table (
  usuario_id uuid,
  nome text,
  email text,
  papel text,
  desde timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.eh_equipe(p_batalha_id) then
    raise exception 'Você não tem acesso a esta batalha.'
      using errcode = '42501';
  end if;

  return query
    select
      b.responsavel_id as usuario_id,
      p.nome,
      p.email,
      'responsavel'::text as papel,
      b.criado_em as desde
    from public.batalhas b
    join public.perfis p on p.id = b.responsavel_id
    where b.id = p_batalha_id

    union all

    select
      c.usuario_id,
      p.nome,
      p.email,
      'coorganizador'::text as papel,
      c.criado_em as desde
    from public.batalha_coorganizadores c
    join public.perfis p on p.id = c.usuario_id
    where c.batalha_id = p_batalha_id;

  -- O ORDER BY do UNION ALL fica no final da consulta.
  -- (A ordem é ajustada na tela; aqui basta devolver tudo.)
end;
$$;

create or replace function public.minhas_batalhas()
returns table (
  id uuid,
  slug text,
  nome text,
  cidade text,
  ativa boolean,
  excluida_em timestamptz,
  foto_path text,
  papel_na_batalha text,
  criado_em timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.eh_organizador() then
    return;
  end if;

  return query
    select
      b.id,
      b.slug,
      b.nome,
      b.cidade,
      b.ativa,
      b.excluida_em,
      b.foto_path,
      case
        when b.responsavel_id = (select auth.uid()) then 'responsavel'::text
        else 'coorganizador'::text
      end as papel_na_batalha,
      b.criado_em
    from public.batalhas b
    where b.excluida_em is null
      and (
        b.responsavel_id = (select auth.uid())
        or exists (
          select 1
          from public.batalha_coorganizadores c
          where c.batalha_id = b.id
            and c.usuario_id = (select auth.uid())
        )
      )
    order by b.criado_em desc;
end;
$$;

-- ---------------------------------------------------------------
-- Revogar organizador: bloqueia responsável e remove co-organização
-- ---------------------------------------------------------------
create or replace function public.revogar_organizador(p_usuario_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.perfis%rowtype;
  v_batalhas integer;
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

  select count(*) into v_batalhas
  from public.batalhas
  where responsavel_id = p_usuario_id
    and excluida_em is null;

  if v_batalhas > 0 then
    raise exception 'Esta pessoa é responsável por % batalha(s). Transfira a responsabilidade antes de revogar.', v_batalhas;
  end if;

  delete from public.batalha_coorganizadores
  where usuario_id = p_usuario_id;

  update public.perfis
  set papel = 'publico'
  where id = p_usuario_id;

  insert into public.auditoria
    (tabela, registro_id, acao, dados_antes, dados_depois, usuario_id)
  values
    ('perfis', p_usuario_id, 'revogar_organizador', to_jsonb(v_antes),
     jsonb_build_object('papel', 'publico'), (select auth.uid()));
end;
$$;

-- ---------------------------------------------------------------
-- Grants das funções públicas
-- ---------------------------------------------------------------
revoke all on function public.criar_batalha(text, text, text, text, text, text, text) from public, anon;
revoke all on function public.atualizar_batalha(uuid, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.definir_foto(uuid, text) from public, anon;
revoke all on function public.excluir_batalha(uuid) from public, anon;
revoke all on function public.restaurar_batalha(uuid) from public, anon;
revoke all on function public.desativar_batalha(uuid) from public, anon;
revoke all on function public.reativar_batalha(uuid) from public, anon;
revoke all on function public.adicionar_coorganizador(uuid, text) from public, anon;
revoke all on function public.remover_coorganizador(uuid, uuid) from public, anon;
revoke all on function public.transferir_responsavel(uuid, uuid) from public, anon;
revoke all on function public.equipe_batalha(uuid) from public, anon;
revoke all on function public.minhas_batalhas() from public, anon;
revoke all on function public.revogar_organizador(uuid) from public, anon;

grant execute on function public.criar_batalha(text, text, text, text, text, text, text) to authenticated;
grant execute on function public.atualizar_batalha(uuid, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.definir_foto(uuid, text) to authenticated;
grant execute on function public.excluir_batalha(uuid) to authenticated;
grant execute on function public.restaurar_batalha(uuid) to authenticated;
grant execute on function public.desativar_batalha(uuid) to authenticated;
grant execute on function public.reativar_batalha(uuid) to authenticated;
grant execute on function public.adicionar_coorganizador(uuid, text) to authenticated;
grant execute on function public.remover_coorganizador(uuid, uuid) to authenticated;
grant execute on function public.transferir_responsavel(uuid, uuid) to authenticated;
grant execute on function public.equipe_batalha(uuid) to authenticated;
grant execute on function public.minhas_batalhas() to authenticated;
grant execute on function public.revogar_organizador(uuid) to authenticated;

-- ---------------------------------------------------------------
-- Bucket e políticas da foto
-- ---------------------------------------------------------------
do $$
begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values (
    'batalhas',
    'batalhas',
    true,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp']
  )
  on conflict (id) do update
    set public = true,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types;
exception
  when insufficient_privilege then
    raise warning 'Sem permissão para criar o bucket "batalhas". Crie em Storage > New bucket, público, com limite de 2 MB e tipos JPEG, PNG e WebP.';
end;
$$;

drop policy if exists batalhas_fotos_leitura on storage.objects;
create policy batalhas_fotos_leitura
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'batalhas');

drop policy if exists batalhas_fotos_insercao on storage.objects;
create policy batalhas_fotos_insercao
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'batalhas'
    and exists (
      select 1
      from public.batalhas b
      where b.id::text = (storage.foldername(name))[1]
        and private.eh_equipe(b.id)
    )
  );

drop policy if exists batalhas_fotos_atualizacao on storage.objects;
create policy batalhas_fotos_atualizacao
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'batalhas'
    and exists (
      select 1
      from public.batalhas b
      where b.id::text = (storage.foldername(name))[1]
        and private.eh_equipe(b.id)
    )
  )
  with check (
    bucket_id = 'batalhas'
    and exists (
      select 1
      from public.batalhas b
      where b.id::text = (storage.foldername(name))[1]
        and private.eh_equipe(b.id)
    )
  );

drop policy if exists batalhas_fotos_exclusao on storage.objects;
create policy batalhas_fotos_exclusao
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'batalhas'
    and exists (
      select 1
      from public.batalhas b
      where b.id::text = (storage.foldername(name))[1]
        and private.eh_equipe(b.id)
    )
  );

-- Faz a API (PostgREST) enxergar as tabelas e funções novas na hora.
-- Fica antes do select final para o resultado da conferência aparecer.
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------
-- Conferência final
-- ---------------------------------------------------------------
select
  (select count(*)
     from information_schema.tables
    where table_schema = 'public'
      and table_name in ('batalhas', 'batalha_coorganizadores')) as tabelas,
  (select count(*)
     from pg_policies
    where schemaname = 'public'
      and tablename in ('batalhas', 'batalha_coorganizadores')) as politicas,
  (select count(*)
     from pg_proc p
     join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'criar_batalha', 'atualizar_batalha', 'definir_foto',
        'excluir_batalha', 'restaurar_batalha', 'desativar_batalha',
        'reativar_batalha', 'adicionar_coorganizador', 'remover_coorganizador',
        'transferir_responsavel', 'equipe_batalha', 'minhas_batalhas'
      )) as funcoes,
  (select b.public from storage.buckets b where b.id = 'batalhas') as bucket_publico,
  (select count(*)
     from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname like 'batalhas_fotos%') as politicas_fotos;
