# Guia do organizador — ValeRANK

Uma página para lembrar o caminho: criar a batalha, preparar as regras, abrir a
temporada, registrar as edições e publicar. Funciona no computador e no celular.

## 1. Entrar e ser liberado

1. Crie a conta em `#/cadastro`, escolhendo **Organizador**.
2. Preencha a batalha pretendida e aguarde a liberação do administrador.
3. Quando for aprovado, o topo mostra **Painel** e a tela `#/painel` abre.

Uma conta é só de organizador ou só de MC. Para os dois papéis, use outro
e-mail.

## 2. Criar a batalha

1. Em `#/painel`, clique em **Nova batalha**.
2. Preencha nome, cidade, endereço, dia da semana (ou “sem dia fixo”) e
   frequência (semanal, quinzenal, mensal ou outra).
3. A descrição é opcional; a foto também (JPG, PNG ou WebP até 2 MB).
4. Salve. A batalha aparece no painel e ganha uma página pública.

A exclusão é lógica: a batalha sai do site, mas pode ser restaurada pelo
administrador.

## 3. Regras de pontuação

Na aba **Regras**:

1. Defina quantos pontos vale cada twolala.
2. Diga se twolala da pré-fase conta.
3. Escolha a ordem dos cinco critérios de desempate (todos são usados).
4. Preencha os pontos de colocação final das chaves de **8** e **16**.
5. Salve.

O modo é sempre **somente colocação final**. A pré-fase não pontua. Os valores
não vêm preenchidos: quem decide é o organizador.

## 4. Temporadas

Na aba **Temporadas**:

1. Crie a temporada com um nome (ex.: “Temporada 2026”).
2. Só pode existir **uma aberta** por batalha.
3. Encerre quando terminar; para mexer de novo, reabra.
4. Com rascunho de edição pendente, o fechamento é bloqueado até publicar.

## 5. Equipe

Na aba **Equipe**:

1. Adicione um co-organizador pelo e-mail da conta já cadastrada.
2. O responsável pode transferir a responsabilidade; o antigo vira
   co-organizador.
3. Responsável e co-organizador registram edições, mexem em MCs, importam e
   exportam. O administrador só acompanha.

## 6. MCs

- Os nomes são digitados no registro da edição; não é preciso cadastrar antes.
- A aba **MCs** mostra os nomes da batalha, com conta vinculada, cidade,
  edições e pedidos.
- **Desvincular** mantém o nome e o histórico; o pedido aprovado vira
  cancelado.
- **Unir nomes duplicados** move participações, apelidos, MVP, ajustes, itens
  de ranking e títulos para o nome que fica. Só funciona quando os dois têm a
  mesma conta (ou um não tem conta) e não estão no mesmo lado de uma edição.
- **Ajustes manuais** (bônus e punição) ficam na mesma aba: só com a temporada
  aberta, valor de 1 a 999 e motivo de 2 a 300 caracteres.

## 7. Registrar uma edição

Na aba **Edições**, clique em **Nova edição** e siga os seis passos:

1. **Cabeçalho:** número, data, temporada, formato do lado (solo, dupla, trio,
   quarteto ou quinteto), rounds e MVP (opcional).
2. **Formato:** chave de 8 ou 16, em três modelos:
   - **direta** — todos entram na chave;
   - **pré-fase** — alguns confrontos antes da chave;
   - **repescagem** — menos lados que a chave; os perdedores voltam em vagas.
3. **Especial e W.O.:** marque se a edição é especial (multiplicador ou bônus),
   se é “somente registro” e como o W.O. pontua.
4. **Chave visual:** monte os confrontos e lance os placares. O vencedor avança
   sozinho; o twolala é 2x0 em 3 rounds (nunca em 5).
5. **Conferência:** veja o pódio e os resultados por fase.
6. **Publicação:** confira o resumo e publique. Edição publicada não é editada
   nesta versão.

Cada MC só pode ocupar um lado da edição. Na pré-fase, o vencedor entra na
chave principal; na repescagem, só quem perdeu a primeira fase pode voltar, e
cada lado só ocupa uma vaga.

## 8. Importar histórico

Na aba **Importar**:

1. Cole o texto do WhatsApp.
2. Clique em **Analisar texto**.
3. Confira os blocos, o tipo de cada um, o ano, a temporada e as linhas.
4. Ajuste o que precisar e clique em **Importar selecionados**.
5. Para desfazer, use a lista das últimas importações.

A coroa 👑 **não** marca edição especial sozinha: a marcação é manual. Texto
repetido pede confirmação, e reimportar **substitui** a versão anterior (nunca
soma). O histórico importado não entra no ranking calculado; ele aparece nas
abas **Campeões** e **Histórico anual**.

## 9. Backup

Depois de cada edição publicada, abra a aba **Exportar** e baixe o JSON da
batalha. Antes de importações grandes ou mudanças de regra, o administrador
baixa o backup geral em `#/admin?aba=backup`.

Guarde o arquivo fora do repositório. A restauração é feita só pelo
administrador, cria cópias novas e não apaga nada. Detalhes em
[`OPERACAO.md`](OPERACAO.md).

## 10. Página pública e ranking

- A página pública fica em `#/batalha/<slug>` e mostra ranking, edições,
  campeões e histórico anual.
- O ranking é calculado no navegador a partir das **edições publicadas**;
  ajustes manuais entram na hora.
- O botão **Copiar ranking** gera o texto pronto para o WhatsApp.
- A busca em `#/buscar` procura por nome e cidade, sem acentos.

## 11. Problemas comuns

- **“Ainda não foi liberado”:** falta a aprovação do administrador.
- **“Rode sql/… no SQL Editor”:** falta aplicar um script; veja
  [`sql/README.md`](../sql/README.md).
- **“Você não faz parte da equipe”:** peça ao responsável para adicionar seu
  e-mail na aba **Equipe**.
- **Temporada encerrada bloqueando ajuste:** reabra a temporada antes.
- **Erro ao publicar:** a chave precisa estar completa, com campeão e sem vaga
  de repescagem aberta.
