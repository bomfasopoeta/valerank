# Scripts SQL — ValeRANK

Rode **um arquivo por vez**, nesta ordem, no **SQL Editor** do Supabase
(painel do projeto → SQL Editor → New query → cole → Run).

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 1 | `01_utilidades.sql` | Cria o schema `private`, a tabela `auditoria` e a função de carimbo. | O resultado no fim do script mostra `linhas_auditoria = 0` e `funcao_carimbo_criada = true`. |
| 2 | `02_perfis_papeis.sql` | Cria `perfis`, o RLS, o trigger de cadastro e preenche o perfil de contas que já existiam. | O resultado no fim mostra a contagem de contas por papel. |
| 3 | `03_funcoes_admin.sql` | Cria (ou recria) as funções de aprovar, recusar e revogar organizador. | O resultado no fim lista as três funções com `authenticated_pode_executar = true`. |
| 4 | `04_garantir_perfis.sql` | Garante a leitura de todos os perfis pelo admin, o preenchimento de contas antigas e o trigger de cadastro. | O resultado no fim mostra `perfis_admin_le_todos, perfis_le_proprio`, `eh_admin_security_definer = true` e `trigger_cadastro = true`. |
| 5 | `05_batalhas_equipe.sql` | Cria `batalhas` e `batalha_coorganizadores`, o bucket público `batalhas` com as políticas da foto e as funções de criar, editar, excluir, restaurar e desativar batalha, gerir a equipe e transferir a responsabilidade. Também atualiza `revogar_organizador`. | O resultado no fim mostra `tabelas = 2`, `politicas = 3`, `funcoes = 12`, `bucket_publico = true` e `politicas_fotos = 4`. |
| 6 | `06_regras_temporadas.sql` | Cria `regras`, `regras_fases` e `temporadas` (no máximo uma aberta por batalha), com as funções de salvar pontos, ver o checklist e criar, renomear, encerrar e reabrir temporadas. | O resultado no fim mostra `tabelas = 3`, `politicas = 4`, `funcoes = 6`, `indice_uma_aberta = 1` e `trigger_temporadas = 1`. |
| 7 | `99_admin_inicial.sql` | Torna a sua conta administradora. | Troque `COLOQUE-O-EMAIL-AQUI` pelo seu e-mail antes de rodar; o resultado lista os administradores. |
| 8 | `99_senha_provisoria.sql` | Define uma senha provisória para alguém (sem e-mail). | Troque `COLOQUE-O-EMAIL-AQUI` e `TROQUE` antes de rodar; use só quando alguém pedir. |

## Etapa 6 — edições e confrontos

Depois do `06_regras_temporadas.sql`, rode nesta ordem:

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 7 | `07_edicoes_confrontos.sql` | Cria `mcs`, `edicoes`, `edicao_fases`, `edicao_lados`, `edicao_lado_mcs` e `confrontos`, com RLS, auditoria e as RPCs `salvar_mc`, `salvar_edicao`, `publicar_edicao` e `excluir_edicao`. | O select final mostra as 10 colunas `true`. |
| 8 | `08_mc_repetido_edicao.sql` | Remove a trava que impedia o mesmo MC em dois lados e recria `salvar_edicao` sem essa checagem. | O select final mostra `constraint_removida = true` e `salvar_edicao = true`. |

O `08` é seguro para rodar mais de uma vez. Ele não apaga dados: só remove a
constraint `edicao_lado_mcs_mc_unico` e atualiza a função `salvar_edicao`.

## Contas de MC

Depois do `08`, rode:

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 9 | `09_contas_mc.sql` | Cria `perfis.tipo_conta` (`organizador` ou `mc`), libera os papéis `mc_pendente` e `mc`, atualiza o trigger de cadastro e cria as funções `aprovar_conta_mc`, `recusar_conta_mc` e `revogar_conta_mc`. Também protege a aprovação de organizador para não aceitar conta de MC. | O select final mostra `papel_mc_aceito`, `tipo_conta_valido`, `tipo_e_papel_coerentes`, `trigger_cadastro` e `funcoes_mc` como `true`, além da contagem de MCs pendentes/aprovados. |
| 10 | `10_vinculos_mc.sql` | Adiciona `mcs.usuario_id`, cria a tabela `mc_reivindicacoes` e as funções de buscar nome publicado, solicitar, cancelar e listar pedidos do MC, além de listar, aprovar e recusar os pedidos pelo responsável ou co-organizador da batalha. | O select final mostra `mcs_com_usuario = true`, `reivindicacoes_com_rls = true`, `funcoes_de_vinculo = true` e `helper_do_organizador = true`, além da contagem de pedidos pendentes/aprovados e nomes vinculados. |
| 11 | `11_cidade_mc_chaveamento.sql` | Cria `perfis.cidade`, a função que o MC usa para salvar a própria cidade, a busca de contas de MC por nome ou cidade no chaveamento e o vínculo automático do nome com a conta escolhida. Também expõe a cidade no perfil público e no ranking. | O select final mostra `coluna_cidade = true`, `funcoes_cidade = true`, `anon_le_cidade_publica = true` e a contagem de MCs com cidade. |
| 12 | `12_aba_mcs.sql` | Cria as funções da aba de MCs do organizador: listar os nomes com conta, cidade, edições e pedidos; desvincular a conta do nome; e unir dois nomes duplicados movendo participações, apelidos, MVP e pedidos. | O select final mostra `funcoes_aba_mcs = true`, `authenticated_pode_executar = true` e a contagem de nomes de MC. |
| 13 | `13_ajustes_mc.sql` | Cria a tabela `ajustes_mc` e as funções dos ajustes manuais (bônus e punição) por temporada e MC: leitura pública sem motivo nem autor, leitura completa pela equipe, criar/editar/excluir só pelo responsável ou co-organizador com a temporada aberta. Também libera o nome de MC com ajuste no site público e atualiza `unir_mcs_da_batalha` para mover os ajustes do duplicado. | O select final mostra `tabela_ajustes_mc = true`, `funcoes_ajustes_mc = true`, `anon_le_ajustes_publicos = true`, `anon_nao_cria_ajuste = true`, `authenticated_gerencia_ajustes = true` e a contagem de ajustes cadastrados. |

> O `09`, o `10`, o `11`, o `12` e o `13` são seguros para rodar mais de
> uma vez. Se você rodar o `02_perfis_papeis.sql` de novo depois deles, rode o
> `09`, o `10`, o `11`, o `12` e o `13` de novo: o 02 recria o trigger de
> cadastro sem o `tipo_conta`. Se rodar o `03_funcoes_admin.sql` de novo, rode o
> `09`, o `10`, o `11`, o `12` e o `13` de novo: o 03 recria as funções sem a
> proteção contra conta de MC. Se rodar o `10` de novo, rode o `11`, o `12` e o
> `13` em seguida: o 10 recria as funções de vínculo sem a cidade. Se rodar o
> `11` de novo, rode o `12` e o `13` em seguida. Se rodar o `12` de novo, rode
> o `13` em seguida: o 12 recria `unir_mcs_da_batalha` sem mover os ajustes
> manuais. Se um dia rodar o `13` de novo, ele não apaga ajustes já lançados.

> Uma conta é só de MC ou só de organizador. Para a mesma pessoa ter os dois
> papéis, ela precisa de outro e-mail. O cadastro de MC não pede batalha; o
> vínculo com os nomes registrados nas edições vem no script seguinte. Não
> existe cadastro de público: quem não tem conta navega pelo site normalmente.
> O papel `publico` continua sendo o estado de quem foi recusado ou revogado.
>
> A cidade é opcional e fica em `perfis.cidade`. O MC edita na área dele; a
> cidade aparece no perfil público e no ranking, e o organizador pode buscar
> por nome ou cidade no chaveamento. Ao escolher uma conta de MC cadastrada, o
> vínculo é gravado na hora, sem pedido do MC. Se o nome já estiver vinculado a
> outra conta na mesma batalha, o sistema bloqueia com um aviso.
>
> A aba **MCs** da batalha usa o `12`. Responsável e co-organizador veem todos
> os nomes, com conta, cidade, edições e pedidos; podem desvincular uma conta
> (o pedido aprovado vira cancelado, com histórico) e unir nomes duplicados. O
> administrador só acompanha, como na fila de pedidos. A união bloqueia quando
> os dois nomes têm contas diferentes ou estão no mesmo lado de uma edição.
>
> Os **ajustes manuais** (bônus e punição) usam o `13`. Cada ajuste é de uma
> temporada e de um MC da mesma batalha, com tipo, valor inteiro de 1 a 999,
> motivo de 2 a 300 caracteres e autor. O público recebe só id, temporada, MC,
> tipo, valor e data (nunca o motivo nem o autor), e o ajuste entra na hora no
> ranking e no detalhe do MC. Só responsável e co-organizador lançam, editam ou
> excluem, e só com a temporada aberta; temporada encerrada precisa ser reaberta
> antes. Editar muda só tipo, valor e motivo. O admin só acompanha (vê o motivo
> e o autor, mas não altera). Criar, editar e excluir ficam na auditoria, e unir
> nomes move os ajustes do duplicado para o nome que fica. A tabela não tem
> grant direto: o acesso passa só pelas RPCs.

## Etapa 8 — histórico importado

Depois do `13`, rode:

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 14 | `14_importacoes_historico.sql` | Cria `importacoes`, `rankings_importados`, `ranking_listas`, `ranking_itens`, `titulos_historicos` e `titulo_mcs`; funções de importar, desfazer, listar para a equipe e ler o histórico público. | O select final mostra `importar_historico`, `desfazer_importacao`, `listar_importacoes_batalha` e `listar_historico_publico` como funções existentes. |

> O `14` é seguro para rodar mais de uma vez e não apaga importações já
> feitas. Se você rodar o `13` de novo, ele já move itens de ranking e títulos
> históricos ao unir MCs (usa `to_regclass`, então funciona mesmo antes do 14).

## Etapa 9 — backup e restauração

Depois do `14`, rode nesta ordem:

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 15 | `15_backup_exportacao.sql` | Cria `private.montar_backup_batalha`, `public.exportar_batalha` (equipe da batalha) e `public.exportar_tudo` (só admin). | O select final mostra as três funções, sem `null`. |
| 16 | `16_backup_restauracao.sql` | Cria a validação do arquivo, a prévia e a restauração admin-only com a confirmação `RESTAURAR`. | O select final mostra as sete funções, sem `null`. |

Regras do backup:

- O JSON da batalha guarda batalha, regras, temporadas, MCs, edições, fases,
  lados, confrontos, ajustes, importações, rankings, listas, itens e títulos.
- O backup geral guarda todas as batalhas **não excluídas** e um registro dos
  perfis (nome, e-mail, papel, tipo de conta, cidade e data de criação).
- Edições avulsas entram no JSON com `avulsa: true`, `rotulo` e
  `sorteio_fases` (sem número nem temporada). A restauração valida o rótulo
  (1 a 80 caracteres), restaura `sorteio_fases` (padrão `false`) e recusa
  backup com avulsa que tenha número ou temporada.
- Contas de login, equipe, vínculos de MC, foto e auditoria **não** entram.
- A restauração cria cópias novas com slug `-restaurado`, `-restaurado-2` etc.;
  nada existente é apagado.
- A confirmação aceita a palavra `RESTAURAR` sem diferenciar maiúsculas de
  minúsculas, mas não aceita outro texto.
- Os dois scripts são seguros para rodar mais de uma vez.

> **Ordem especial (16/12/2026):** os scripts 15 e 16 agora exportam e
> restauram os campos `avulsa`, `rotulo` e `sorteio_fases` das edições,
> criados pelo 20. Em instalação nova, rode `01` a `14`, depois **`20`**,
> depois **`15` e `16`**, e só então `17`, `18` e `19`. Quem já tinha o
> `15`/`16` antigos aplicados no Supabase deve rodar o `20` primeiro e
> **reexecutar o `15` e o `16`** em seguida. O `15` e o `16` são seguros para
> rodar mais de uma vez.

> O `16` depende do `15`: se rodar só o 16, ele avisa que falta a função
> `public.exportar_batalha`. O `15` depende do `14` (tabelas de importação).

## Etapa 10 — perfil público do MC

Depois do `11` (as etapas 12 a 16 não são obrigatórias para este script), rode:

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 17 | `17_perfil_publico_mc.sql` | Cria `public.listar_batalhas_do_mc_publico(uuid)`. A página pública `#/mc/:mcId` usa a função para listar as batalhas da conta de MC dona daquele nome, com a temporada aberta de cada uma, sem expor `usuario_id`. | O select final mostra `funcao_perfil_publico = true` e `anon_le_perfil_publico = true`. |

> O `17` é seguro para rodar mais de uma vez. Ele não altera dados: só cria
> (ou recria) a função e ajusta as permissões.

## Etapa 11 — busca pública de MCs

Depois do `17`, rode:

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 18 | `18_busca_publica_mcs.sql` | Cria `public.buscar_mcs_publicos(text)`. A aba **MCs** da busca pública (`#/buscar?aba=mcs`) usa a função para achar contas de MC por nome, apelido ou cidade, com cidade e número de batalhas, sem expor `usuario_id`. Conta aprovada sem nome vinculado aparece sem link; nome sem conta só aparece com edição publicada. | O select final mostra `funcao_busca_mcs = true` e `anon_busca_mcs = true`. |

> O `18` é seguro para rodar mais de uma vez. Ele não altera dados: só cria
> (ou recria) a função e ajusta as permissões.

## Login social — perfil completo (Google)

Depois do `18`, rode:

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 19 | `19_login_social_perfil.sql` | Adiciona `public.perfis.perfil_completo` (padrão `true`), atualiza o trigger de cadastro para ler nome social (`nome`, `name` ou `full_name`) e marcar `perfil_completo = false` quando não há `tipo_conta` válido e cria `public.completar_cadastro_social(text, text, text)`, que o próprio usuário autenticado usa uma vez para informar nome, tipo de conta e batalha enquanto a conta está pendente. | O select final mostra `coluna_perfil_completo`, `trigger_nome_social`, `trigger_cadastro`, `funcao_completar_cadastro` e `authenticated_pode_completar` como `true`, `anon_pode_completar = false`, e a contagem de perfis incompletos. |

> O `19` é seguro para rodar mais de uma vez. Ele não apaga dados e não muda
> o papel das contas: o cadastro com Google continua nascendo pendente e depende
> da aprovação manual do administrador. Se você rodar o `02_perfis_papeis.sql`
> ou o `09_contas_mc.sql` de novo depois dele, rode o `19` de novo em seguida:
> esses scripts recriam o trigger de cadastro sem o nome social e sem
> `perfil_completo`. O passo a passo manual de ativação do Google está em
> [`../docs/LOGIN-SOCIAL.md`](../docs/LOGIN-SOCIAL.md).

Para reverter só o `19` (depois de tratar as contas sociais):

```sql
drop function if exists public.completar_cadastro_social(text, text, text);
alter table public.perfis drop column if exists perfil_completo;
```

E rode `02_perfis_papeis.sql` e `09_contas_mc.sql` de novo para restaurar o
trigger anterior.

## Edição avulsa, ranking anual, títulos em destaque do MC e sorteio em todas as fases

Depois do `14` — e **antes de rodar/reexecutar o `15` e o `16`** — rode:

| Ordem | Arquivo | O que faz | Como conferir |
|---|---|---|---|
| 20 | `20_edicao_avulsa_destaques_mc.sql` | Adiciona `public.edicoes.avulsa`, `public.edicoes.rotulo` e `public.edicoes.sorteio_fases` (booleano, padrão falso) e a trava `edicoes_tipo_coerente` (normal exige temporada aberta, número inteiro ≥ 1 e `temporada_id`; avulsa exige `temporada_id` e `numero` nulos e rótulo de 1 a 80 caracteres, sem espaços nas pontas). Recria `public.salvar_edicao(uuid, uuid, integer, jsonb)` (aceita o tipo avulsa, guarda `sorteio_fases` e mantém `conta_pontos` como escolha da edição) e `public.publicar_edicao(uuid, integer)` (avulsa não exige temporada aberta; no sorteio em todas as fases, todo vencedor de fase não final precisa aparecer na fase seguinte). Cria `public.destaques_mc` (RLS, só o próprio MC lê e grava; público não acessa a tabela), `public.listar_titulos_do_mc()`, `public.salvar_destaques_mc(uuid[], uuid[])` e `public.listar_destaques_do_mc_publico(uuid)` (somente leitura pública via função). | O select final mostra `coluna_avulsa = true`, `coluna_rotulo = true`, `coluna_sorteio_fases = true`, `salvar_edicao = true`, `publicar_edicao = true`, `tabela_destaques = true`, `listar_titulos_mc = true`, `salvar_destaques_mc = true`, `destaques_publicos = true`, `anon_le_destaques = true` e `anon_lista_titulos = false`. |

> **Ordem no Supabase:** rode o `20` primeiro. Depois **reexecute o
> `15_backup_exportacao.sql` e o `16_backup_restauracao.sql`**, porque os
> scripts anteriores à avulsa não exportavam nem restauravam `avulsa`,
> `rotulo` e `sorteio_fases`. Em instalação nova: `01` a `14` → `20` → `15` e
> `16` → `17` a `19`. O `20` é seguro para rodar mais de uma vez: se Arthur já
> tiver rodado uma versão anterior do `20` (sem `sorteio_fases`), basta rodar o
> arquivo final de novo e reexecutar `15` e `16` em seguida. Se rodar o `07` de
> novo depois dele, rode o `20` em seguida (o `07` recria `salvar_edicao` e
> `publicar_edicao` sem o ramo avulsa nem `sorteio_fases`). Se rodar o `20` de
> novo, reexecute o `15` e o `16` depois.

Regras da edição avulsa:

- Não pertence a temporada: `temporada_id` e `numero` ficam nulos e o campo
  único **Edição** aceita um nome livre de 1 a 80 caracteres (`rotulo`).
- O checkbox **Conta pontos no ranking anual** define se pontos, twolalas,
  vices e participações entram no ranking anual. Desmarcada, a edição fica fora
  dos rankings (temporada e anual), mas o título, o vice, as twolalas e as
  participações continuam nas estatísticas e no Histórico do MC.
- Os títulos em destaque são escolhidos pelo próprio MC em **Meu perfil de
  MC** (`#/mc`) e aparecem na aba **Geral** do perfil público; valem títulos do
  sistema (inclusive avulsos) e títulos do histórico importado. Títulos
  cancelados ou sem resultado e batalhas excluídas/desativadas não aparecem.

Regras do sorteio em todas as fases:

- `public.edicoes.sorteio_fases` é um booleano (padrão `false`) marcado no
  passo 2 do assistente no lugar de “Lados por confronto”; `lados_por_confronto`
  continua 2. Marcar ou desmarcar não apaga os confrontos já montados.
- A primeira fase (e a pré-fase, quando houver) continua preenchida à mão como
  hoje, com os nomes digitados direto nos confrontos. Com o sorteio marcado, as
  fases seguintes da chave principal (`segunda`, `semifinal` e `final`) não
  recebem o vencedor pela posição: cada vaga mostra um select com os vencedores
  da fase anterior, no formato “Vencedor do confronto N — Nome”.
- Cada vencedor da fase anterior só pode ser usado uma vez na fase seguinte e
  todos precisam ser usados; a fase seguinte só libera quando a anterior
  estiver completa. Enquanto a anterior não termina, a seguinte fica
  desabilitada (“Aguardando a fase anterior”); escolhas salvas que ficaram
  inválidas aparecem marcadas em vermelho para o organizador trocar.
- O cliente valida antes de salvar (`validarSorteioDasFases`) e o banco recusa
  a publicação (`publicar_edicao`) quando algum vencedor de `primeira`,
  `segunda` ou `semifinal` não aparece na fase seguinte. A pré-fase continua
  conferida à parte (`validarVencedoresDaPreFase`).
- O sorteio em todas as fases é exportado e restaurado pelo backup (`15`/`16`).

## Antes de rodar

1. Confirme no painel do Supabase que a confirmação de e-mail está **desativada**
   (Authentication → Providers → Email).
2. Rode `01_utilidades.sql`, `02_perfis_papeis.sql`, `03_funcoes_admin.sql`,
   `04_garantir_perfis.sql`, `05_batalhas_equipe.sql` e
   `06_regras_temporadas.sql` nesta ordem. Se um deles falhar, pare e me envie
   a mensagem.
3. Crie sua conta pelo site (`#/cadastro`). O trigger do passo 2 gera o perfil.
   Se a conta já existia antes, o script 02 também preenche o perfil dela.
4. Rode `99_admin_inicial.sql` com o seu e-mail.
5. Depois de rodar o 03, o 05 e o 06, rode `notify pgrst, 'reload schema';` para
   a API enxergar as funções e tabelas novas. O 05 e o 06 já trazem esse aviso
   no fim.

> O `06_regras_temporadas.sql` só roda depois do `05` (ele usa a tabela
> `batalhas` e a função `private.eh_equipe`). O modo de pontuação é **somente
> colocação final**; o organizador preenche todos os valores, sem padrão.

> O 05 cria o bucket público `batalhas` (leitura pública; upload só pela equipe
> da batalha; JPEG, PNG e WebP até 2 MB). Se o SQL Editor não tiver permissão
> para criar o bucket, crie em **Storage → New bucket** com o nome `batalhas`,
> marcado como público, limite de 2 MB e esses três tipos, e rode o 05 de novo
> para criar as políticas.

> O `05_batalhas_equipe.sql` substitui a função `revogar_organizador` criada no
> 03 (agora ela bloqueia quem ainda responde por batalha e remove os vínculos
> de co-organização). Se você rodar o 03 de novo depois, rode o 05 de novo em
> seguida.

> O 05 cria o bucket público `batalhas` (leitura pública; upload só pela equipe
> da batalha; JPEG, PNG e WebP até 2 MB). Se o SQL Editor não tiver permissão
> para criar o bucket, crie em **Storage → New bucket** com o nome `batalhas`,
> marcado como público, limite de 2 MB e esses três tipos, e rode o 05 de novo
> para criar as políticas.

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
- `organizador`: pode criar e gerir as próprias batalhas, com foto, regras, temporadas e equipe.
- `admin`: vê todos os perfis, aprova, recusa, revoga e libera organizadores de novo; vê todas as batalhas, transfere a responsabilidade, desativa, reativa e restaura.

O papel fica em `public.perfis.papel`, nunca em `user_metadata`. Ninguém
consegue alterar o próprio papel pelo site: só as funções de administrador
(ou o SQL Editor) mudam esse campo.

`aprovar_organizador` aceita conta `pendente` ou `publico`. Assim, uma conta
recusada ou revogada pode ser liberada de novo pelo painel, sem SQL.

## Reverter

Os scripts são idempotentes na primeira execução. Para remover a etapa 4
(regras, temporadas, batalhas, equipe, funções e políticas da foto):

```sql
-- 06 — regras e temporadas
drop table if exists public.temporadas;
drop table if exists public.regras_fases;
drop table if exists public.regras;
drop function if exists public.salvar_regras(uuid, integer, boolean, text[], jsonb, jsonb);
drop function if exists public.status_batalha(uuid);
drop function if exists public.criar_temporada(uuid, text);
drop function if exists public.renomear_temporada(uuid, text);
drop function if exists public.encerrar_temporada(uuid);
drop function if exists public.reabrir_temporada(uuid);
drop function if exists private.normalizar_regras_chave(integer, jsonb);
drop function if exists private.desempate_valido(text[]);

-- 05 — batalhas, equipe e fotos
drop policy if exists batalhas_fotos_leitura on storage.objects;
drop policy if exists batalhas_fotos_insercao on storage.objects;
drop policy if exists batalhas_fotos_atualizacao on storage.objects;
drop policy if exists batalhas_fotos_exclusao on storage.objects;
drop table if exists public.batalha_coorganizadores;
drop table if exists public.batalhas cascade;
drop function if exists public.criar_batalha(text, text, text, text, text, text, text);
drop function if exists public.atualizar_batalha(uuid, text, text, text, text, text, text, text);
drop function if exists public.definir_foto(uuid, text);
drop function if exists public.excluir_batalha(uuid);
drop function if exists public.restaurar_batalha(uuid);
drop function if exists public.desativar_batalha(uuid);
drop function if exists public.reativar_batalha(uuid);
drop function if exists public.adicionar_coorganizador(uuid, text);
drop function if exists public.remover_coorganizador(uuid, uuid);
drop function if exists public.transferir_responsavel(uuid, uuid);
drop function if exists public.equipe_batalha(uuid);
drop function if exists public.minhas_batalhas();
```

O 05 substitui `revogar_organizador`; para voltar ao comportamento do 03, rode
o `03_funcoes_admin.sql` de novo. As fotos e o bucket `batalhas` são apagados
em **Storage → Buckets** (não pelo SQL).

Para desfazer só o backup (etapa 9), sem tocar nos dados:

```sql
-- 16 — restauração
drop function if exists public.restaurar_backup(jsonb, text);
drop function if exists public.previa_restauracao_backup(jsonb);
drop function if exists private.restaurar_batalha_backup(jsonb, uuid);
drop function if exists private.slug_restaurado(text, text[]);
drop function if exists private.validar_backup(jsonb);
drop function if exists private.validar_batalha_backup(jsonb);
drop function if exists private.array_texto_backup(jsonb);

-- 15 — exportação
drop function if exists public.exportar_tudo();
drop function if exists public.exportar_batalha(uuid);
drop function if exists private.montar_backup_batalha(uuid);
```

Para recomeçar do zero depois disso (apaga os perfis e a auditoria, **não
apaga as contas do Auth**):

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
