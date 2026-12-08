-- ValeRANK — etapa 3
-- 99_senha_provisoria.sql
--
-- O que faz: define uma senha provisória para uma conta, sem enviar e-mail.
-- Como rodar:
--   1. Troque COLOQUE-O-EMAIL-AQUI pelo e-mail da pessoa.
--   2. Troque TROQUE pela senha provisória (pelo menos 8 caracteres).
--   3. SQL Editor > cole > Run.
--   4. Entregue a senha provisória para a pessoa por um canal privado.
--   5. Peça para ela entrar e trocar a senha em #/trocar-senha.
-- Como conferir:
--   select id, email, updated_at from auth.users where lower(email) = lower('email-da-pessoa');
--
-- Atenção: esta ação altera a autenticação. Use só quando a pessoa pedir.
-- O arquivo fica no repositório público; troque os valores só na hora de rodar.

create extension if not exists pgcrypto with schema extensions;

do $$
declare
  v_email text := 'COLOQUE-O-EMAIL-AQUI';
  v_senha text := 'TROQUE';
  v_id uuid;
begin
  if position('@' in v_email) = 0 then
    raise exception 'Troque COLOQUE-O-EMAIL-AQUI pelo e-mail da pessoa antes de rodar.';
  end if;

  if char_length(v_senha) < 8 then
    raise exception 'Troque TROQUE por uma senha provisória com pelo menos 8 caracteres.';
  end if;

  select id into v_id
  from auth.users
  where lower(email) = lower(v_email);

  if v_id is null then
    raise exception 'Não existe conta com o e-mail %.', v_email;
  end if;

  update auth.users
  set encrypted_password = extensions.crypt(v_senha, extensions.gen_salt('bf', 10)),
      email_confirmed_at = coalesce(email_confirmed_at, now()),
      updated_at = now()
  where id = v_id;

  raise notice 'Senha provisória definida para %. Peça a troca em #/trocar-senha.', v_email;
end;
$$;

-- A senha não aparece no resultado; confira as contas atualizadas nos últimos minutos.
select id, email, updated_at
from auth.users
where updated_at > now() - interval '5 minutes'
order by updated_at desc;
