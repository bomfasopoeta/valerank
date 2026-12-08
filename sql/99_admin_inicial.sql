-- ValeRANK — etapa 3
-- 99_admin_inicial.sql
--
-- O que faz: transforma a conta do Arthur em administrador.
-- Como rodar:
--   1. Crie sua conta normalmente pelo site (#/cadastro).
--   2. Troque o e-mail abaixo pelo e-mail da sua conta.
--   3. SQL Editor > cole > Run.
-- Como conferir:
--   select nome, email, papel from public.perfis where papel = 'admin';
--
-- Observação: este arquivo fica no repositório público. Não escreva
-- senha nem dado pessoal aqui; o e-mail é trocado só na hora de rodar.

do $$
declare
  v_email text := 'TROQUE-PELO-SEU-EMAIL@EXEMPLO.COM';
  v_id uuid;
begin
  if v_email = 'TROQUE-PELO-SEU-EMAIL@EXEMPLO.COM' then
    raise exception 'Troque o e-mail de exemplo pelo e-mail da sua conta antes de rodar.';
  end if;

  select id into v_id
  from auth.users
  where lower(email) = lower(v_email);

  if v_id is null then
    raise exception 'Não existe conta com o e-mail %. Crie a conta no site primeiro.', v_email;
  end if;

  update public.perfis
  set papel = 'admin'
  where id = v_id;

  if not found then
    raise exception 'O perfil de % não existe. Verifique se o script 02_perfis_papeis.sql foi rodado.', v_email;
  end if;

  raise notice 'Conta % agora é administradora.', v_email;
end;
$$;

select nome, email, papel
from public.perfis
where papel = 'admin'
order by nome;
