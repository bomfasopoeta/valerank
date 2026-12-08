# ValeRANK: especificação e prompt de construção

Este arquivo é a fonte da verdade do projeto. Na etapa 1, crie um `AGENTS.md` curto (o OpenCode o carrega sozinho) que mande ler este arquivo e o `PROGRESSO.md` antes de qualquer tarefa.

## 1. Seu papel e como trabalhar
Você é o desenvolvedor full-stack que vai construir o ValeRANK do zero até publicado e funcionando. O dono é Arthur, que também será o administrador. Ele tem conhecimento básico de HTML, CSS e PHP. Fale em português do Brasil e explique em passos numerados tudo o que ele precisar fazer manualmente (criar contas, copiar chaves, publicar).

Ciclo de cada etapa:
1. Releia a seção correspondente e liste o que vai fazer.
2. Implemente em partes pequenas.
3. Rode testes e build e confira o resultado.
4. Atualize o `PROGRESSO.md` (feito, pendente, decisões) e faça um commit. Envie ao GitHub só com o "ok" de Arthur.
5. Diga a Arthur como testar no celular e espere o "ok".

Regras:
- Regra de negócio ambígua ou ausente: pergunte, junto com a sua sugestão. Não invente.
- Nunca diga que algo funciona sem ter executado. Se não conseguiu testar, diga.
- Não apague nem afrouxe um teste para ele passar.
- Confira versões, limites e uso de bibliotecas na documentação oficial, não na memória.
- Após duas tentativas sem resolver o mesmo erro, pare e explique.
- Peça confirmação antes de qualquer ação que apague dados ou reescreva o histórico do Git.

## 2. Contexto
Batalhas de rima de pequeno porte anotam confrontos e somam o ranking à mão no WhatsApp, o que gera erros. No ValeRANK, o organizador registra os confrontos de cada edição, e o sistema calcula pontos e twolalas e atualiza o ranking sozinho.

| Termo | Significado |
|---|---|
| MC | Competidor |
| Batalha | O evento recorrente, com regras, equipe e ranking próprios |
| Edição | Uma noite da batalha |
| Temporada | Conjunto de edições definido pelo organizador |
| Confronto | Disputa entre dois lados (às vezes três) |
| Lado | Um MC, dupla ou trio |
| Pré-fase | Confrontos extras para chegar ao tamanho da chave principal |
| Twolala | Vitória por 2x0 em confronto de 3 rounds |
| WO | Vitória porque o adversário não compareceu ou desistiu |

## 3. Escopo
**Primeira versão:** página inicial com busca, entrada como público, login e cadastro, página pública da batalha, painel do administrador, painel do organizador, registro de edições com chaveamento e importação de histórico por texto.

**Fora do escopo:** painel do MC (futuro), cálculo automático de ranking anual, ranking unificado entre batalhas, pagamentos, anúncios e logo.

## 4. Decisões e tecnologia

### 4.1 Já decidido: não proponha alternativas
Arthur decidiu usar GitHub e Supabase para evitar complicações no começo.
- **Código e hospedagem:** GitHub, publicado no GitHub Pages.
- **Banco e login:** Supabase (Postgres, Auth e Row Level Security).
- **Login:** e-mail e senha, com a confirmação de e-mail **desativada** no Supabase. A barreira é a liberação manual pelo administrador. Não configure SMTP nem login social.
- **Senha esquecida:** a tela orienta a falar com o administrador, que define uma senha provisória pelo painel do Supabase (entregue o script SQL e o passo a passo). O usuário logado pode trocar a própria senha. O envio padrão de e-mail do Supabase não entrega para pessoas de fora da equipe do projeto, então não crie fluxo que dependa dele.

### 4.2 Dados do projeto
Se algum campo estiver em branco, peça na etapa 1.

| Item | Valor |
|---|---|
| URL do projeto Supabase | `https://yqsqllbhtyuasjnbealq.supabase.co` |
| Chave publicável | `sb_publishable_8IFDfm17SOGSwF7dCGmXag_O_ACvTPk` |
| Usuário e repositório no GitHub | `bomfasopoeta/valerank` (`https://github.com/bomfasopoeta/valerank`) |
| Endereço do site | `https://bomfasopoeta.github.io/valerank/` |
| Link de contato para quem aguarda liberação | `https://www.instagram.com/bomfasopoeta/` (Instagram) |
| Quem envia o código ao GitHub | O agente, somente após o "ok" de Arthur |

A URL e a chave publicável podem ficar no código (um arquivo `config.js`, por exemplo). O projeto não usa Next.js nem variáveis `NEXT_PUBLIC_`. O site fica na subpasta `/valerank/`, então use caminhos relativos nos arquivos.

Este arquivo pode ficar em repositório público: não escreva aqui senhas, chaves secretas nem e-mails.

**Nunca peça nem grave** a chave secreta (`sb_secret_...` ou `service_role`), a senha do banco ou tokens de acesso. Não use as chaves antigas `anon` e `service_role`, que serão descontinuadas no início de 2027.

### 4.3 Restrições
- Custo zero: sem cartão e sem APIs pagas.
- Celular em primeiro lugar (a partir de 360 px) e totalmente funcional no computador.
- Interface em português do Brasil, datas em DD/MM/AAAA, fuso America/Sao_Paulo.
- Código no GitHub, sem segredos no repositório.

### 4.4 Sugestões de front-end e organização (avalie, não são obrigatórias)
- Sem etapa de build: HTML, CSS e JavaScript em módulos pequenos, que o GitHub Pages publica como estão. Evite um único arquivo gigante.
- Bibliotecas por CDN, com versão fixa.
- Cálculo de pontos, chaveamento e parser em funções puras, separadas da tela e testáveis com `node --test`.
- Mudanças de banco em arquivos numerados na pasta `sql/`. Arthur executa cada um no SQL Editor do Supabase, e você explica o que ele faz e como conferir.
- O Supabase não expõe tabelas novas à API automaticamente. Todo script que criar tabela precisa dos `GRANT` explícitos para os papéis `anon` (só o que for público) e `authenticated`, além de ativar o RLS e criar as políticas. Aqui `anon` é o papel do banco, não a chave antiga.

### 4.5 Cuidados
- **Links diretos:** use rotas com `#` (ex.: `#/batalha/nome`), para o link não dar erro 404 no GitHub Pages.
- **Pausa e backup:** o plano gratuito do Supabase pausa projetos com pouca atividade em 7 dias e não inclui backup diário. Documente como reativar e crie a exportação de dados.

## 5. Acesso e permissões

| Ação | Público | Pendente | Co-organizador | Responsável | Administrador |
|---|---|---|---|---|---|
| Ver rankings, edições e histórico publicados | sim | sim | sim | sim | sim |
| Criar batalha | não | não | sim (vira responsável) | sim | sim |
| Editar regras, temporadas, MCs, edições e importações | não | não | sim | sim | sim |
| Adicionar ou remover co-organizadores | não | não | não | sim | sim |
| Excluir batalha ou transferir a responsabilidade | não | não | não | sim | sim |
| Liberar ou revogar organizadores, desativar batalha | não | não | não | não | sim |

"Co-organizador" e "Responsável" valem apenas dentro da própria batalha. Um organizador liberado pode ser responsável por uma e co-organizador de outra.

**Fluxo de liberação**
1. A pessoa se cadastra informando nome, e-mail e o nome da batalha que quer registrar.
2. Fica "pendente" e vê uma tela com o botão para falar com Arthur (link da seção 4.2).
3. No painel, Arthur vê os pendentes e aprova ou recusa.
4. Ao revogar um organizador, as batalhas e os dados permanecem, e o administrador pode transferir a responsabilidade.

Co-organizadores são escolhidos entre usuários já liberados, informando o e-mail exato (sem expor a lista de usuários). Explique como criar o primeiro administrador.

## 6. Telas
- **Inicial:** o que é o ValeRANK em poucas linhas, busca por nome ou cidade (ignorando acentos), botões "Entrar" e "Entrar como público" (leva à busca, sem cadastro).
- **Login, cadastro, senha esquecida, troca de senha e aguardando liberação.**
- **Pública da batalha:** abas *Ranking* (temporada atual por padrão, com seletor), *Edições* (com chaveamento), *Campeões* e *Histórico anual*. Link compartilhável.
- **Detalhe do MC no ranking:** de onde veio cada ponto (edições e ajustes). Não é o painel do MC.
- **Painel do organizador:** minhas batalhas; dentro de cada uma: Nova edição (destaque), Edições e rascunhos, Temporadas, MCs, Regras, Equipe, Importar histórico e Exportar dados.
- **Painel do administrador:** pendentes, usuários, batalhas e backup geral.

O botão **"Copiar ranking"** gera um texto pronto para colar no WhatsApp (posição, MC, pontos, twolalas, temporada e data).

## 7. Regras de pontuação

### 7.1 Configuradas por batalha
- Nome, cidade e descrição.
- Modo de pontuação:
  - **Colocação final:** o MC recebe um único valor, o da fase em que parou (pré-fase, oitavas, quartas, semifinal, vice ou campeão).
  - **Acumulado:** o MC soma o valor de cada confronto vencido, conforme a fase.
- Os valores de cada fase (permitir fases extras, como 16 avos) e um bônus de participação (padrão: 0), somado uma vez por edição.
- Formato padrão: 1x1, dupla, trio ou outro.
- Rounds padrão: melhor de 3 ou de 5, podendo mudar em um confronto específico (por exemplo, a final).
- Ponto extra por twolala (padrão: 1; aceita 0, e a estatística continua contando).
- WO (o organizador escolhe, sem padrão): se o vencedor recebe os pontos da fase e, no modo colocação final, se o ausente recebe os pontos da colocação em que parou.
- WO como twolala (padrão: não; nunca em 5 rounds).
- Dupla ou trio: cada integrante recebe pontos, twolala e título cheios (padrão: sim) ou há divisão, caso em que o organizador define como.
- Ordem de desempate entre pontos, twolalas, títulos, vices e participações (padrão: pontos, twolalas, títulos, vices).

### 7.2 Regras fixas
- Placares válidos: 2x0 e 2x1 (3 rounds); 3x0, 3x1 e 3x2 (5 rounds).
- Só 2x0 em confronto de 3 rounds é twolala. **Em 5 rounds não existe twolala**, mesmo que comece 2x0.
- Confronto com três lados não gera twolala automático; o organizador marca, se for o caso.
- Empate em todos os critérios divide a posição (1º, 2º, 3º, 3º, 5º).
- O ranking é calculado a partir dos registros (edições publicadas e ajustes). O histórico importado (seção 10) é só registro e não entra no cálculo. Nunca há um total editável.
- Cada edição guarda uma cópia das regras usadas. Mudar as regras não altera o passado; o recálculo exige confirmação e mostra antes o que vai mudar.

### 7.3 Casos de teste obrigatórios
Os valores abaixo são fictícios, apenas para testar. 8 MCs, 3 rounds, twolala +1, bônus de participação 0.

| Fase | Confronto | Resultado |
|---|---|---|
| Quartas | A x B | A 2x0 |
| Quartas | C x D | C 2x1 |
| Quartas | E x F | E 2x0 |
| Quartas | G x H | H por WO (G ausente) |
| Semifinal | A x C | A 2x1 |
| Semifinal | E x H | E 2x0 |
| Final | A x E | A 2x0 |

- **Colocação final** (campeão 5, vice 3, semi 2, quartas 1; ausente não recebe): A 7 (2 twolalas), E 5 (2), C 2, H 2, B 1, D 1, F 1, G 0. Posições: 1º, 2º, 3º, 3º, 5º, 5º, 5º, 8º.
- **Acumulado** (vitória nas quartas 1, semi 2, final 3; vencedor por WO recebe): A 8, E 5, C 1, H 1, demais 0.
- **Especial em dobro**, no primeiro caso: A faz 12 se o multiplicador não valer para o twolala e 14 se valer.

## 8. Temporadas e MCs
- O organizador cria, nomeia e encerra temporadas quando quiser. No máximo uma aberta por batalha. Para registrar edição é preciso haver temporada aberta. Encerrada, só é corrigida se reaberta.
- Ajuste manual (bônus ou punição) pertence a uma temporada e tem MC, valor, motivo e autor. O público vê o valor; o motivo só aparece para a equipe.
- MCs são cadastrados por batalha, com autocompletar e apelidos. Sugira duplicados (maiúsculas, acentos, "MC" no nome), mas nunca una sem confirmação. Ao unir, preserve o histórico e bloqueie se os dois participaram da mesma edição.
- Modele o MC como entidade própria, que no futuro possa ser vinculada a um usuário.

## 9. Registro de edição
Assistente em passos, com botão de voltar:
1. Número (sugerir o próximo), data e temporada.
2. Formato e quantidade de lados.
3. Haverá pré-fase? O sistema sugere a conta e o organizador pode mudar.
4. Edição especial? Se sim: nome e efeito (multiplicador, bônus ou tabela própria) e se o multiplicador vale para o twolala. O número de twolalas nunca é multiplicado.
5. Participantes (cadastrar MC novo sem sair da tela) e chaveamento por sorteio ou manual.
6. Resultado de cada confronto com botões grandes. O vencedor avança sozinho.
7. Revisão: campeão, pontos e twolalas de cada MC. Só entra no ranking ao **publicar**.

**Chaveamento**
- Aceitar qualquer quantidade a partir de 2. Com N lados e P = maior potência de 2 menor ou igual a N: a pré-fase tem N − P confrontos, e 2P − N lados passam direto. Exemplo: com 11, são 3 confrontos de pré-fase e 5 classificados direto.
- **Modo livre** para formatos fora do padrão (repescagem, três lados, disputa de 3º lugar): o organizador cria fases e confrontos e escolhe quem avança.

**Segurança dos dados**
- Rascunho salvo automaticamente, inclusive no aparelho se a internet cair, e sincronizado depois. Mostrar o estado: salvo, salvando ou sem conexão.
- Publicar duas vezes (toque duplo ou conexão lenta) não pode duplicar pontos.
- Se duas pessoas editarem a mesma edição, avisar e impedir a sobrescrita silenciosa.
- Mudar o vencedor de um confronto avisa e limpa os confrontos seguintes afetados.
- Editar ou excluir edição publicada pede confirmação e recalcula o ranking.
- Registrar quem criou e alterou cada dado, e quando.

## 10. Importar histórico
No painel do organizador, a área **Importar histórico** tem três opções, cada uma com campo grande para colar o texto do WhatsApp: **Ranking anual**, **Ranking de temporada** e **Campeões e edições antigas**.

Na prática, o organizador costuma colar **um texto único com vários blocos de tipos diferentes** (histórico de títulos, rankings de vários anos, listas derivadas). Por isso, depois de colar, o parser divide o texto em blocos, sugere o tipo de cada um e o organizador confirma ou troca o tipo antes de seguir. Bloco que não é de nenhum dos três tipos aparece como "não reconhecido", sem descarte silencioso (ver 10.5).

### 10.0 Como os textos são montados (estrutura observada)
Observado nos textos reais da primeira batalha (BDP). Vale para as três opções:
- **Formatação do WhatsApp:** `*negrito*`, `_itálico_`, linhas divisórias (`➖➖➖`, `━━━`) e emojis em títulos e medalhas (🏆 🎤 📅 🏁 🔥 👑 🎖️ 🥇 🥈 🥉). Ignorar a formatação ao interpretar, mas guardar o texto original.
- **Cabeçalhos de ano:** `*_2019_*`, `*2025*`, ou só no título ("RANKING ANUAL 2026"). O ano vale para tudo até o próximo cabeçalho de ano.
- **Nomes:** um MC por nome, em geral sem o prefixo "MC". Podem ter espaço ou ponto (`Lil Alfa`, `Ka.u`). A mesma pessoa aparece com grafias diferentes dentro do mesmo texto (maiúsculas, acento, erro de digitação, por exemplo `Afro bege` e `Afro beje`), e nomes parecidos podem ser pessoas diferentes (`Nando` e `Nandy`). Sugerir a ligação, nunca unir sozinho.
- **Valores:** o sufixo varia (`pontos`, `ponto`, `pts`, `2x0`, `two lala`, `twolala`, `título`, `títulos`) e a caixa também.
- **Itens vazios existem** (`🥇-` sem nome, cabeçalho `*19 PONTOS*` sem nomes, `Início na edição :` em branco). Não são erro: mostrar como vazios na prévia e não gerar dado.

### 10.1 Ranking anual (2025, 2024 etc.)
**Estrutura**
- Um ranking anual é um conjunto de listas, **uma por métrica**: pontos, twolalas e títulos. Cada métrica tem a própria ordem (o mesmo MC pode ser 1º em pontos e 5º em títulos). Nem toda métrica aparece em todo ano: anos antigos podem ter só títulos.
- Cada lista chega em uma destas formas, que o parser deve reconhecer:
  - **Completa, agrupada por valor:** um cabeçalho com o valor e a métrica (`*213 pontos*`, `*33 2x0*`, `*8 Títulos*`, `*1 título*`) seguido de um nome por linha. A ordem decrescente é a do texto e todos os nomes sob o mesmo cabeçalho empatam. Não há número de posição escrito: derivar a posição com empate (1º, 2º, 3º, 3º, 5º) e marcá-la como "derivada".
  - **Pódio:** medalha, hífen, nome(s) e valor no fim (`🥇-MC Alfa 52`). Só os três primeiros, e às vezes só o 🥇. Empate na mesma medalha vem separado por `/` (`🥈-MC Beta / MC Gama 30`), e a medalha seguinte continua normalmente: a medalha é o degrau, não a colocação. Texto livre no lugar do nome (`🥈-2 títulos muitos mcs`) não gera linha: guardar como observação do ano.
  - **Linha única:** `1º MC Alfa - 42 pts - 7 twolalas` (exemplo no fim da seção).
- Um mesmo bloco de ano pode trazer o ranking de cada temporada e, no fim, o bloco `*ANUAL*` (ver 10.2). O anual **não é necessariamente a soma das temporadas** (nos textos reais há ano em que não fecha). Não recalcular nem validar por soma; no máximo avisar.
- Lista sem rótulo de métrica (por exemplo, valores soltos antes de `*Títulos*`, com um `*pontos*` solto depois) → pedir que o organizador confirme qual é a métrica. Não adivinhar.

**Regras**
- O ano é identificado no texto e pode ser corrigido. Sem ano, o sistema exige que seja informado.
- Cada registro guarda, por métrica, uma lista de (posição, MC, valor) e se a lista é **completa** ou **só pódio** (na tela, "Top 3"). Dado ausente fica em branco, não vira zero.
- Manter a ordem e as posições do texto original, sem recalcular nem reordenar. Posição derivada (forma agrupada) é indicada como tal.
- Vai para a aba **Histórico anual** da batalha, do ano mais recente ao mais antigo.
- **Não soma** em nenhuma temporada.
- Um registro por ano em cada batalha. Reimportar pergunta, **por métrica**, se deve substituir, preservando as métricas que não vieram no novo texto (por exemplo, ano que tinha só pódio e agora vem a lista completa de pontos). Se o texto tiver vários anos, separar e confirmar cada um.
- A equipe pode editar e excluir depois.
- Alertas que não bloqueiam: mesmo nome duas vezes na mesma lista; valor anual menor que o da temporada do mesmo MC; nomes parecidos.

### 10.2 Ranking de temporada
**Estrutura**
- Aparece de dois jeitos: **bloco próprio**, com título (`RANKING XYZ 2026 - 4ª TEMPORADA`), ou **dentro do bloco do ano**, com subtítulo `*primeira temporada*`, `*segunda temporada*` etc. (por extenso, com maiúscula variando). Quando o ano teve uma só, aparece `Única temporada` solto, depois das listas.
- **Metadados do cabeçalho**, todos opcionais: início (`07 de outubro de 2026`), edição de abertura, finalização (`02 de dezembro`, às vezes sem ano: assumir o ano do título e confirmar) e edição final.
- **Métricas:** pontos e twolalas (`2x0`, `two lala`), cada uma em lista própria, nas mesmas formas do 10.1 (completa agrupada por valor ou pódio). Títulos aparecem só no anual. O pódio pode ter só o 🥇.
- Com edição final e finalização, a temporada está **encerrada**. Sem esses dados, perguntar se está encerrada ou em andamento.
- O intervalo (edição de abertura até edição final) serve para sugerir a quais temporadas pertencem as edições do histórico de títulos (10.3), sempre com confirmação.

**Regras**
- **Nada vira saldo inicial na primeira versão** (decisão de Arthur). Todo ranking de temporada importado é base e registro: aparece na tela identificado como importado e **nunca soma** nem entra no cálculo do ranking. Vale para temporada encerrada e em andamento.
- Temporada encerrada: entra como histórico daquela temporada. Associar a uma temporada existente ou criar uma já encerrada, com o nome e o intervalo do texto.
- Temporada em andamento: o texto é guardado como registro importado dela, sem ser somado às edições registradas no sistema.
- Reimportar substitui, nunca soma. É comum haver o pódio antigo e, depois, a lista completa da mesma temporada: a completa substitui o pódio, com confirmação, por métrica.

### 10.3 Histórico de títulos (campeões e edições antigas)
**Estrutura**
- Título como `HISTÓRICO DE TÍTULOS XYZ`, com blocos por ano. A numeração das edições é **contínua entre os anos** (1, 2, 3 ... 361).
- **Linha de edição:** `<nº>-<campeões>`, às vezes com espaço depois do hífen e com emoji antes do número (👑 marca edição especial, como a de aniversário).
- **Campeões:** um ou mais, separados por ` e `, vírgula, `/` ou só espaço (`12-Zeta Mano Beta`). Separar só por espaço é ambíguo com nome de várias palavras; resolver pelos MCs já cadastrados e pelos nomes das listas derivadas do mesmo texto, e na dúvida mostrar na prévia para confirmar. A caixa varia (tudo minúsculo é comum).
- **Etiquetas entre parênteses** após o nome (`(DESAFIO)`, `(CPBMC)`, `( zona punch )`): tipo de evento ou competição. Guardar como etiqueta da edição.
- `*CANCELADA*` no lugar do campeão: edição cancelada, sem título. `<nº>-` sem nome: edição ainda sem resultado; avisar e ignorar.
- **Eventos avulsos sem número** (`liga da cidade : MC Alfa`, `Festival tal-MC Beta`, `Central/CBS-MC Gama e MC Delta`): ficam entre duas edições numeradas e valem o ano do bloco em que estão. Não têm número, mas **contam como título** (decisão de Arthur; nos textos reais, os totais de títulos por MC só fecham com eles). O número da edição é opcional e o evento guarda nome ou tipo. Destacar na prévia como "evento sem número".
- **Número repetido** em duas linhas (`13-MC Alfa` e `13-MC Beta`): importar as duas linhas como estão no texto, com o alerta de número repetido já previsto.
- **O `/` não recebe tratamento especial** (decisão de Arthur): é um separador comum entre nomes e a linha é importada exatamente como está no texto, sem pergunta e sem decidir se são co-campeões ou eventos separados. Cada nome da linha recebe o título.
- **Listas derivadas no mesmo texto** (não importar, o sistema calcula): quadro de totais (`🏆 86 TÍTULOS` com os nomes embaixo, em faixas), maiores campeões por ano e maior sequência de vitórias. Usar como **conferência**: comparar o total calculado de cada MC com o do texto e mostrar as divergências. O quadro de totais também serve de lista de nomes oficiais.

**Regras**
- Número da edição, campeão (um ou mais MCs) e data e temporada, se houver (nos textos reais não há data nem temporada: ficam em branco).
- Não gera pontos. Conta como título do MC e entra no desempate apenas da temporada à qual a edição estiver vinculada. Sem vínculo, conta só na aba **Campeões**.
- Guardar a etiqueta (texto livre) e a marca de edição especial.
- Alertar sobre número de edição repetido.

### 10.4 Para as três opções
- Parser com regras próprias, sem IA paga, tolerando formatação do WhatsApp (`*`, `_`), emojis, separadores, numeração e variações como "pts", "pontos", "twolala", "two lala" e "2x0".
- Dividir o texto em blocos, classificar cada um e deixar o organizador confirmar ou trocar o tipo. Importar só os blocos marcados.
- Prévia editável, com opção de adicionar ou remover linhas. Linhas e blocos não reconhecidos ficam destacados; nada é descartado em silêncio nem gravado sem confirmação.
- Ligar cada nome a um MC existente ou criar um novo. Grafias parecidas no mesmo texto são sugeridas em conjunto, nunca unidas sem confirmação.
- Guardar o texto original, detectar importação repetida e permitir desfazer.
- Se o parser falhar, permitir preencher a tabela à mão.

Exemplos **inventados**, só para ilustrar as estruturas:
```
HISTÓRICO DE TÍTULOS

*_2019_*
6-MC Alfa
7-MC Beta e MC Gama
8-MC Delta, MC Épsilon / MC Zeta
9-MC Alfa (DESAFIO)
10- *CANCELADA*
👑11-MC Beta, MC Gama e MC Delta
liga da cidade : MC Épsilon
12-Zeta Mano Beta
13-
```
```
*2019*
🥇-MC Alfa 52
🥈-MC Beta / MC Gama 30
🥉-MC Delta 24
Única temporada

*Títulos*
🥇-MC Alfa 7
🥈-2 títulos muitos mcs
```
```
*segunda temporada*
*pontos*
🥇-MC Alfa 34
*2x0*
🥇-MC Beta 9
```
```
*RANKING ANUAL 2026 XYZ*
Início na edição :
Finalizou na edição : 361 - dia 02/12

*RANKING DE PONTOS*
*213 pontos*
MC Alfa

*59 pontos*
MC Gama
MC Delta

*RANKING DE TWO LALA*
*33 2x0*
MC Alfa
```
```
*🏆 RANKING XYZ 2026*
🔥 4ª TEMPORADA
📅 Início: 07 de outubro de 2026
🎤 Edição de abertura: 352
🏁 Finalização: 02 de dezembro
🏆 Edição final: 361

*🎤 RANKING GERAL DE PONTOS*
*46 PONTOS*
MC Alfa
*26 PONTOS*
MC Gama
MC Delta
*19 PONTOS*
```
```
🏆 RANKING ANUAL 2025
1º MC Alfa - 42 pts - 7 twolalas
2º MC Beta - 38 pontos (5 twolalas)

Edição 12 - campeão: MC Alfa
```
Os textos reais valem mais que os exemplos. Arthur já reuniu textos reais da primeira batalha (histórico de títulos, ranking de temporada e ranking anual), mas eles **não estão neste arquivo**: na etapa 1, peça esses textos de novo. Peça também textos de pelo menos duas outras batalhas, porque os da primeira seguem todos o mesmo estilo. Se o repositório for público, os textos de teste ficam fora dele ou com os nomes trocados por nomes fictícios.

### 10.5 Estruturas encontradas que ficam fora da primeira versão
Aparecem misturadas aos textos acima. O parser as reconhece como "não reconhecido (fora da primeira versão)", mostra na prévia, mantém no texto original e não tenta interpretá-las:
- Série de edições especiais com 🥇 campeão, 🥈 vice, 🎖️ MVP, formato e ano, mais o resumo de campeões da série (👑 e 🎖️ por MC).
- Sistema de cards (faixas de cor por total de títulos).
- Recordes: maior sequência de vitórias seguidas e maior campeão de cada ano.
- Lista de campeões de competição externa, por ano.

### 10.6 Decisões de Arthur e pontos em aberto
**Já decidido (não perguntar de novo)**
- Nada vira saldo inicial por enquanto: toda importação é só base e registro.
- Evento sem número conta como título, com número de edição opcional e nome ou tipo do evento.
- `/` fica como está no texto, sem tratamento especial.

**Em aberto (perguntar a Arthur na etapa 1, com a sua sugestão)**
- **Vice e MVP** das edições especiais: guardar agora ou deixar para depois? (Sugestão: deixar para depois, mas manter o texto original.)
- **Ranking só de pódio:** aceitar como lista parcial por métrica e mostrar como "Top 3"? (Sugestão: sim.)
- **Vincular edições a temporadas** pelo intervalo das edições de abertura e final. (Sugestão: sugerir e pedir confirmação.)

### 10.7 Casos de teste do parser (a partir dos textos reais)
- Histórico: separadores `e`, vírgula, `/` e espaço; nome com espaço; etiqueta `(DESAFIO)`; `*CANCELADA*`; `<nº>-` vazio; evento sem número; número repetido; 👑 antes do número; ano em `*_2019_*` e em `*2025*`.
- Anual e temporada: lista agrupada por valor com empate; cabeçalho sem nomes; pódio com empate na medalha (inclusive com vários nomes); pódio só com o 🥇; texto livre no lugar do nome; ano só com títulos; lista sem rótulo de métrica; metadados em branco; finalização sem ano.
- Nomes: grafias parecidas no mesmo texto (sugerir, não unir); `Nando` e `Nandy` tratados como pessoas diferentes até confirmação.
- Conferência: total de títulos calculado do histórico igual ao do quadro de totais, com divergência apontada.
- Reimportação: pódio seguido de lista completa da mesma temporada; ano com só pódio seguido de nova métrica; texto repetido.

## 11. Segurança
- Permissões garantidas no banco (Row Level Security em todas as tabelas), nunca só escondendo botões.
- O papel do usuário fica em tabela que ele não pode alterar. Não use `user_metadata` para autorização, pois o próprio usuário consegue editá-lo.
- A chave publicável do Supabase pode ficar no front-end; a secreta, nunca. Se alguma Edge Function usar a secreta, ela deve conferir quem chamou antes de agir.
- Quem é administrador ou organizador é definido em um único lugar, no banco. O front-end apenas consulta.
- Rascunhos, e-mails e motivos de ajuste não são visíveis ao público.
- Tratar nomes e textos colados como texto puro (sem HTML executável) e limitar o tamanho.
- Excluir batalha pede a digitação do nome e permite recuperação pelo administrador.
- Coletar o mínimo de dados pessoais.

## 12. Visual e usabilidade
- Nome **ValeRANK** apenas em texto. Não crie logo nem ícone improvisado.
- Fundo preto, amarelo neon e verde neon. Ponto de partida: `#0A0A0A`, `#F5FF00` e `#39FF14`.
- Degradê suave entre os dois neons no título, botões principais e pódio. Sobre o degradê, texto preto; em textos longos, branco suave sobre fundo escuro.
- Botões e campos com pelo menos 44 px de altura, teclado adequado em cada campo e ações principais ao alcance do polegar.
- Ranking sem rolagem horizontal em 360 px. No computador, aproveitar a largura, principalmente no chaveamento.
- Estados de carregamento, vazio e erro com mensagem clara do que fazer.
- Informações não podem depender só de cor.

## 13. Testes e entrega
- Testes automatizados: casos da seção 7.3, twolala ausente em 5 rounds, desempate, chaveamento com 2, 3, 8, 11 e 17 lados, edição e exclusão, proteção contra contagem dobrada e parser.
- Testes de permissão para cada linha da tabela da seção 5, tentando acessar o banco direto, sem a interface, com contas fictícias e antes de entrarem dados reais.
- Uma batalha fictícia para demonstração, separada dos dados reais.
- `README.md` com instalação, publicação, primeiro administrador, redefinição de senha, backup, restauração e reativação.
- Guia de uma página para o organizador.

## 14. Etapas

| Etapa | Entrega | Pronta quando |
|---|---|---|
| 1 | Plano: front-end, modelo de dados, telas, dados que faltam na seção 4.2 e dúvidas | Arthur aprovar |
| 2 | Projeto base, visual, conexão com o Supabase e publicação no GitHub Pages | Abrir no celular dele |
| 3 | Login, liberação, permissões e painel do administrador | Testes de permissão passarem |
| 4 | Batalha, regras, equipe, temporadas e MCs | Um organizador configurar tudo sozinho |
| 5 | Motor de pontuação e chaveamento | Casos da seção 7.3 passarem |
| 6 | Registro de edição | Registrar uma edição inteira pelo celular |
| 7 | Páginas públicas, busca e "Copiar ranking" | Ver o ranking sem login |
| 8 | Importação de histórico | Textos reais importados corretamente |
| 9 | Backup, revisão final e documentação | Arthur restaurar um backup de teste |

**Comece agora pela etapa 1, sem escrever código.**
