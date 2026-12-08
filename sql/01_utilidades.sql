-- ValeRANK — etapa 3
-- 01_utilidades.sql
--
-- O que faz:
--   1. Cria o schema `private` para funções internas (fora da API pública).
--   2. Cria a tabela `public.auditoria` (sem acesso pelo site).
--   3. Cria a função que atualiza o carimbo `atualizado_em`.
--
-- Como rodar: SQL Editor do Supabase > cole este arquivo inteiro > Run.
-- Como conferir:
--   select schema_name from information_schema.schemata where schema_name = 'private';
--   select count(*) from public.auditoria;  -- deve funcionar e retornar 0
--
-- Reverter (só se precisar recomeçar):
--   drop table if exists public.auditoria;
--   drop schema if exists private cascade;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table if not exists public.auditoria (
  id bigint generated always as identity primary key,
  batalha_id uuid,
  tabela text not null,
  registro_id uuid,
  acao text not null,
  dados_antes jsonb,
  dados_depois jsonb,
  usuario_id uuid,
  criado_em timestamptz not null default now()
);

alter table public.auditoria enable row level security;
revoke all on table public.auditoria from anon, authenticated;

create or replace function private.atualizar_carimbo()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

grant execute on function private.atualizar_carimbo() to authenticated;

-- Conferência rápida (o resultado aparece no SQL Editor):
select
  (select count(*) from public.auditoria) as linhas_auditoria,
  exists (
    select 1
    from information_schema.routines
    where routine_schema = 'private'
      and routine_name = 'atualizar_carimbo'
  ) as funcao_carimbo_criada;
