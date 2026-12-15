# Operação — ValeRANK

Este guia é para quem cuida do site no dia a dia: backup, restauração,
reativação do Supabase e o que fazer quando algo sai do ar.

O ValeRANK **não faz backup automático**. A proteção dos dados é o arquivo JSON
baixado pelo próprio site. Guarde cada arquivo fora do repositório, no
computador ou numa nuvem pessoal.

## 1. Rotina de backup

- **Depois de cada edição publicada:** baixe o backup da batalha.
- **Antes de importações grandes:** baixe o backup geral.
- **Antes de mudanças de regra que afetam o passado:** baixe o backup geral.
- **Uma vez por semana, mesmo sem novidade:** baixe o backup geral.
- **Antes de excluir uma batalha:** baixe o backup dela.

Os arquivos podem conter textos de importação e motivos de ajuste. Trate como
documento privado.

## 2. Baixar o backup de uma batalha

Quem faz parte da equipe da batalha (responsável, co-organizador ou
administrador) pode baixar:

1. Abra a batalha em `#/painel`.
2. Entre na aba **Exportar** (ou use o botão **Exportar dados** no resumo).
3. Clique em **Baixar backup desta batalha**.
4. Guarde o arquivo `valerank-<slug>-<data>.json`.

O arquivo inclui:

- dados da batalha (nome, cidade, endereço, dia, frequência, descrição,
  estado ativo/inativo e marca de demonstração);
- regras, pontos por fase e critérios de desempate;
- temporadas, com a data de criação e o fechamento;
- MCs, com nome e apelidos;
- edições (publicadas e rascunhos), fases, lados, confrontos, placares, W.O.,
  twolalas, MVP e datas de publicação;
- ajustes manuais, com tipo, valor, motivo e data;
- importações de histórico, com o texto original, o resumo, os rankings, as
  listas, os itens e os títulos.

O arquivo **não inclui**:

- contas de login, senhas ou sessões;
- a equipe da batalha (co-organizadores);
- os vínculos dos nomes de MC com contas;
- a foto da batalha;
- o histórico de auditoria.

## 3. Baixar o backup geral (administrador)

O backup geral reúne todas as batalhas **não excluídas** num único arquivo.

1. Entre com a conta de administrador.
2. Abra `#/admin?aba=backup`.
3. Clique em **Baixar backup geral**.
4. Guarde o arquivo `valerank-backup-geral-<data>.json`.

Além das batalhas, o arquivo traz um **registro dos perfis** (nome, e-mail,
papel, tipo de conta, cidade e data de criação). Esse registro serve só para
consulta: a restauração **ignora os perfis** e nunca recria contas.

## 4. Restaurar um backup (administrador)

A restauração cria **cópias novas** das batalhas do arquivo. Nada existente é
apagado ou alterado.

1. Entre com a conta de administrador.
2. Abra `#/admin?aba=backup`, seção **Restaurar dados de batalha**.
3. Escolha o arquivo JSON.
4. Confira a prévia: nome, cidade, novo endereço (slug), contagens e avisos.
5. Digite **RESTAURAR** no campo de confirmação.
6. Clique em **Restaurar cópias** e confirme no diálogo.

Regras da restauração:

- a cópia pertence a **quem restaurou** (o administrador), como responsável;
- o endereço da cópia ganha o sufixo `-restaurado`; se já existir, `-2`, `-3`
  e assim por diante (ex.: `batalha-do-vale-restaurado`);
- o estado ativo/inativo e a marca de demonstração são mantidos;
- as datas de criação das temporadas, de publicação das edições, dos ajustes e
  das importações são preservadas;
- o dono de cada lista de ranking importada é preservado, então **desfazer uma
  importação** continua funcionando depois da restauração;
- contas, equipe, vínculos de MC e foto **não** são restaurados: refaça esses
  ajustes na cópia, se precisar;
- a restauração inteira é atômica: se uma batalha falhar, nenhuma cópia do
  arquivo fica gravada.

### Depois de testar

Se a cópia foi só um teste:

1. Abra a cópia em `#/painel`.
2. Use **Excluir batalha** (exclusão lógica, reversível pelo administrador).
3. Se quiser apagar de vez, use o SQL Editor com autorização e conferindo o
   nome antes:

```sql
-- Confira a batalha antes de apagar.
select id, slug, nome, criada_em
from public.batalhas
where slug like '%restaurado%';

-- Apaga a cópia de teste e tudo que pertence a ela.
delete from public.batalhas
where id = 'COLOQUE-O-ID-AQUI';
```

## 5. Se a tela de backup disser que os scripts não foram aplicados

Rode, nesta ordem, no SQL Editor do Supabase:

1. `sql/15_backup_exportacao.sql`
2. `sql/16_backup_restauracao.sql`

Depois recarregue o site. As duas funções ficam disponíveis na hora; o fim de
cada script traz um select de conferência.

## 6. Projeto Supabase pausado

No plano gratuito, o Supabase pausa projetos com pouca atividade (por volta de
7 dias sem uso). Quando isso acontece, o site abre mas não carrega dados.

1. Entre em `https://supabase.com/dashboard`.
2. Abra o projeto do ValeRANK.
3. Use o botão de **reativar/restaurar** o projeto e espere alguns minutos.
4. Abra o site e confira a página inicial e uma batalha pública.
5. Se o primeiro acesso falhar, recarregue depois de alguns minutos.

Para evitar a pausa, abra o site ou o painel do Supabase de vez em quando.

## 7. Se o site cair

Confira nesta ordem:

1. **O endereço está certo?** O site é
   `https://bomfasopoeta.github.io/valerank/`, com `#` nas rotas.
2. **O GitHub Pages está publicando?** Abra o repositório no GitHub, entre em
   **Actions** e veja a última execução “pages build and deployment”. Se ela
   falhou, corrija e publique de novo.
3. **O Supabase está de pé?** Abra o painel. Se o projeto estiver pausado,
   reative (seção 6). Se estiver ativo, confira **Project Settings → API** e a
   URL em `js/config.js`.
4. **O navegador está com cache antigo?** Recarregue com `Ctrl+F5` (no celular,
   feche e abra a aba de novo). Os arquivos usam `?v=`, então uma versão nova
   aparece mesmo com cache.
5. **A tela mostra erro de permissão?** Saia e entre de novo. Se continuar,
   confira o papel da conta em `#/admin?aba=usuarios`.
6. **O console mostra erro de função ausente?** Falta um script SQL. Confira a
   ordem em [`sql/README.md`](../sql/README.md) e rode o que faltar.

## 8. Se o banco perder dados

1. Não apague nada e não rode scripts “de limpeza”.
2. Baixe o backup geral atual, se ainda for possível, para não perder o que
   restou.
3. Aplique os scripts `01` a `16` na ordem, se o banco estiver vazio.
4. Restaure o backup geral mais recente pelo site (seção 4).
5. Confira as contagens na prévia e abra cada cópia.
6. Refaça equipe, vínculos de MC e fotos, que não entram no backup.
7. Se as contas de login também tiverem sido perdidas, recrie cada conta pelo
   cadastro e ajuste o papel pelo painel ou pelo SQL Editor. A restauração
   **não** recria contas.

## 9. Checklist rápido

- [ ] Backup da batalha depois de cada edição publicada.
- [ ] Backup geral antes de importação grande.
- [ ] Arquivo guardado fora do repositório.
- [ ] Uma restauração de teste feita em batalha fictícia.
- [ ] Cópia de teste excluída depois da conferência.
- [ ] Projeto Supabase ativo.
- [ ] Scripts SQL 15 e 16 aplicados.
