# PROGRESSO — ValeRANK

## Estado atual

- **Etapa 1 — Plano:** em andamento (plano escrito, aguardando aprovação de Arthur e respostas às dúvidas).
- Etapas 2 a 9: não iniciadas.

## Feito

- [x] `PROMPT_ValeRANK.md` copiado para o repositório (fonte da verdade).
- [x] `AGENTS.md` criado.
- [x] `PROGRESSO.md` criado.
- [x] `docs/PLANO-ETAPA-1.md` criado com arquitetura, modelo de dados, telas, segurança, testes e implantação.

## Pendente na etapa 1

- [ ] Respostas de Arthur às dúvidas 1 a 9 (ver seção 13 do plano). As dúvidas 10 a 20 podem seguir a sugestão e ser confirmadas depois.
- [ ] Arthur enviar os textos reais de importação (histórico de títulos, ranking de temporada e ranking anual da primeira batalha) e textos de pelo menos duas outras batalhas.
- [ ] Aprovação do plano para iniciar a etapa 2.

### Dúvidas bloqueantes (resumo)

1. Vice e MVP de edições especiais: guardar agora ou deixar para depois? (sugestão: depois, mantendo o texto original)
2. Ranking só de pódio: aceitar como "Top 3"? (sugestão: sim)
3. Vincular edições históricas a temporadas pelo intervalo? (sugestão: sugerir e confirmar)
4. Edição especial com "bônus": bônus para todos os participantes ou só para o campeão? (sugestão: todos)
5. Dupla/trio com divisão: como dividir pontos, twolala e título? (sugestão: pontos iguais, arredondando para baixo; twolala e título cheios)
6. WO: o interruptor do vencedor vale só no acumulado? (sugestão: sim)
7. Linha única com pontos e twolalas: como importar twolalas? (sugestão: lista derivada, com aviso)
8. Dois classificados diretos no mesmo confronto: quem avança? (sugestão: organizador escolhe ou sorteia)
9. Fechar temporada com rascunho pendente: bloquear? (sugestão: sim)

## Decisões já tomadas (não perguntar de novo)

- GitHub + Supabase; site no GitHub Pages em `/valerank/`, sem build.
- Login por e-mail e senha, confirmação de e-mail desativada; liberação manual pelo administrador.
- Sem SMTP, sem login social e sem fluxo de "esqueci a senha" por e-mail.
- Chave publicável no front-end; chave secreta nunca.
- Nada vira saldo inicial: importação é só base e registro.
- Evento sem número conta como título, com número opcional e nome/tipo do evento.
- `/` não recebe tratamento especial no histórico de títulos.
- Textos de teste ficam fora do repositório público ou com nomes fictícios.

## Próximo passo

1. Arthur responde às dúvidas e envia os textos.
2. Ajustar o plano conforme as respostas.
3. Com o "ok", iniciar a etapa 2 (projeto base, visual, conexão com o Supabase e publicação).
