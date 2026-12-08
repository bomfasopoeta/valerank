# PROGRESSO — ValeRANK

## Estado atual

- **Etapa 1 — Plano:** plano fechado com as respostas de Arthur; aguardando reativação do Supabase e aprovação para iniciar a etapa 2.
- Etapas 2 a 9: não iniciadas.

## Feito

- [x] `PROMPT_ValeRANK.md` copiado para o repositório (fonte da verdade).
- [x] `AGENTS.md` criado.
- [x] `PROGRESSO.md` criado.
- [x] `docs/PLANO-ETAPA-1.md` criado e atualizado com arquitetura, modelo de dados, telas, segurança, testes e implantação.
- [x] Respostas de Arthur incorporadas: pontos cheios em dupla/trio/quarteto/quinteto; twolala já incluído no texto; MVP sem ponto; edição especial com "conta pontos"; pré-fase N−P; fechar temporada com rascunho bloqueado; batalhas fictícias autorizadas.
- [x] `docs/BATALHAS-FICTICIAS.md` criado com três batalhas de demonstração e textos de teste.
- [x] Ranking anual automático incluído na primeira versão; histórico importado não soma nele.
- [x] Edição "somente registro" definida: aparece tudo, inclusive pré-fase; não soma pontos; título entra na galeria normalmente.

## Pendente na etapa 1

- [ ] Arthur reativar o projeto Supabase (está pausado).
- [ ] Aprovação do plano para iniciar a etapa 2.

## Decisões já tomadas (não perguntar de novo)

- GitHub + Supabase; site no GitHub Pages em `/valerank/`, sem build.
- Login por e-mail e senha, confirmação de e-mail desativada; liberação manual pelo administrador.
- Sem SMTP, sem login social e sem fluxo de "esqueci a senha" por e-mail.
- Chave publicável no front-end; chave secreta nunca.
- Nada vira saldo inicial: importação é só base e registro.
- Evento sem número conta como título, com número opcional e nome/tipo do evento.
- `/` não recebe tratamento especial no histórico de títulos.
- Dupla, trio, quarteto e quinteto: cada integrante recebe pontos cheios (ex.: lado ganha 8, cada MC recebe 8). Sem divisão.
- Twolala em texto importado já está incluído nos pontos; é informação extra e nunca soma de novo.
- MVP é menção honrosa, sem ponto; campo opcional na edição registrada no sistema.
- Edição especial pode contar pontos ou ser somente registro; o organizador escolhe em cada edição.
- Edição "somente registro": aparece no histórico com pré-fase e chaveamento, não soma pontos, mas twolalas, título, vice e participação contam normalmente; o campeão entra na galeria de títulos.
- Ranking anual automático na primeira versão: soma as temporadas registradas no sistema; histórico importado (anual, temporada e títulos) não soma nele.
- Pré-fase: N lados, P = maior potência de 2 ≤ N, pré-fase = N − P.
- Fechar temporada com rascunho pendente: bloquear até publicar.
- Bônus de edição especial: para todos os MCs participantes.
- Batalhas fictícias autorizadas para demonstração e testes.
- Textos de teste ficam fora do repositório público ou com nomes fictícios.

## Próximo passo

1. Arthur reativa o Supabase.
2. Arthur dá o "ok" no plano.
3. Iniciar a etapa 2: projeto base, visual, conexão com o Supabase e publicação.
