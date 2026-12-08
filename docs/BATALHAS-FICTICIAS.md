# Batalhas fictícias para demonstração e testes

> Dados inventados. Nenhum nome, cidade ou resultado corresponde a uma batalha real.
> Serão criadas pelo script `sql/12_seed_demo.sql`, marcadas com `demo = true` e escondidas da busca pública.

## 1. Batalha do Vale (1x1, colocação final)

| Item | Valor |
|---|---|
| Nome | Batalha do Vale |
| Cidade | Vale do Sol (fictícia) |
| Formato | 1x1 |
| Rounds | 3 |
| Modo | Colocação final |
| Pontos | Pré-fase 1; quartas 2; semi 4; vice 6; campeão 10 |
| Twolala | +1 |
| Bônus de participação | 0 |
| WO | Vencedor recebe; ausente não recebe; não conta como twolala |
| Temporada | 1ª Temporada 2026, encerrada |
| Edições | 1 (11 MCs, com pré-fase) e 2 (8 MCs, sem pré-fase) |

**MCs:** Alfa, Bento, Cauã, Duda, Élio, Fábio, Gabi, Heitor, Íris, Joca, Kaique.

**Edição 1 — 11 MCs, com pré-fase**
- Pré-fase: Alfa 2x0 Bento; Cauã 2x1 Duda; Élio 2x0 Fábio.
- Classificados diretos: Gabi, Heitor, Íris, Joca, Kaique.
- Quartas: Alfa 2x1 Gabi; Heitor 2x0 Cauã; Élio 2x0 Íris; Joca 2x0 Kaique.
- Semifinais: Alfa 2x0 Heitor; Joca 2x1 Élio.
- Final: Alfa 2x1 Joca.
- Campeão: Alfa. Vice: Joca. Semifinalistas: Heitor e Élio. Quartas: Cauã, Gabi, Íris e Kaique. Pré-fase: Bento, Duda e Fábio.

**Edição 2 — 8 MCs, sem pré-fase**
- Quartas: Gabi 2x0 Bento; Alfa 2x1 Heitor; Cauã 2x0 Íris; Joca 2x0 Kaique.
- Semifinais: Gabi 2x0 Cauã; Alfa 2x1 Joca.
- Final: Gabi 2x0 Alfa.
- Campeão: Gabi. Vice: Alfa. Semifinalistas: Cauã e Joca. Quartas: Bento, Heitor, Íris e Kaique.

**Ranking da temporada (calculado)**
| Pos. | MC | Pontos | 2x0 | Títulos | Vices |
|---|---|---|---|---|---|
| 1º | Alfa | 18 | 2 | 1 | 1 |
| 2º | Gabi | 15 | 3 | 1 | 0 |
| 3º | Joca | 12 | 2 | 0 | 1 |
| 4º | Heitor | 7 | 1 | 0 | 0 |
| 4º | Cauã | 7 | 1 | 0 | 0 |
| 6º | Élio | 6 | 2 | 0 | 0 |
| 7º | Íris | 4 | 0 | 0 | 0 |
| 7º | Kaique | 4 | 0 | 0 | 0 |
| 9º | Bento | 3 | 0 | 0 | 0 |
| 10º | Duda | 1 | 0 | 0 | 0 |
| 10º | Fábio | 1 | 0 | 0 | 0 |

**Texto de ranking de temporada (formato WhatsApp, para testar o parser)**
```
*🏆 RANKING BATALHA DO VALE 2026*
🔥 1ª TEMPORADA
📅 Início: 10 de janeiro de 2026
🎤 Edição de abertura: 1
🏁 Finalização: 24 de maio de 2026
🏆 Edição final: 2

*🎤 RANKING GERAL DE PONTOS*
*18 PONTOS*
Alfa
*15 PONTOS*
Gabi
*12 PONTOS*
Joca
*7 PONTOS*
Heitor
Cauã
*6 PONTOS*
Élio
*4 PONTOS*
Íris
Kaique
*3 PONTOS*
Bento
*1 PONTO*
Duda
Fábio

*⚡ RANKING DE TWO LALA*
*3 2x0*
Gabi
*2 2x0*
Alfa
Joca
Élio
*1 2x0*
Heitor
Cauã
```

**Texto de ranking anual (formato WhatsApp)**
```
*🏆 RANKING ANUAL 2026 — BATALHA DO VALE*

*RANKING DE PONTOS*
*18 pontos*
Alfa
*15 pontos*
Gabi
*12 pontos*
Joca
*7 pontos*
Heitor
Cauã
*6 pontos*
Élio
*4 pontos*
Íris
Kaique
*3 pontos*
Bento
*1 ponto*
Duda
Fábio

*RANKING DE TWO LALA*
*3 2x0*
Gabi
*2 2x0*
Alfa
Joca
Élio
*1 2x0*
Heitor
Cauã

*RANKING DE TÍTULOS*
*1 título*
Alfa
Gabi
```

**Texto de histórico de títulos (formato WhatsApp)**
```
HISTÓRICO DE TÍTULOS BATALHA DO VALE

*_2024_*
1-Alfa
2-Gabi e Joca
3- *CANCELADA*
👑4-Heitor, Íris / Kaique
liga da cidade : Bento
5-

*_2025_*
6-Joca (DESAFIO)
7-Gabi
8-Alfa e Heitor
```

## 2. Batalha da Vila (dupla, acumulado)

| Item | Valor |
|---|---|
| Nome | Batalha da Vila |
| Cidade | Vila Nova (fictícia) |
| Formato | Dupla |
| Rounds | 3 |
| Modo | Acumulado |
| Pontos | Quartas 1; semi 2; final 3 |
| Twolala | +1 |
| Bônus de participação | 0 |
| WO | Vencedor recebe; não conta como twolala |
| Temporadas | 1ª Temporada 2025 (encerrada) e 2ª Temporada 2026 (aberta) |
| Edições | 3 edições na 1ª temporada; 1 edição especial "Aniversário" na 2ª, somente registro |

**Duplas (8 por edição, 16 MCs):**
- D1: Nando e Nandy
- D2: Bia e Bento
- D3: Cacá e Cauã
- D4: Duda e Dani
- D5: Eva e Élio
- D6: Fabi e Fábio
- D7: Gabi e Gil
- D8: Helo e Heitor

**Regra de pontos:** cada integrante da dupla vencedora recebe os pontos cheios do confronto. Se a dupla vence as quartas (1), a semi (2) e a final (3), cada MC soma 6, mais twolalas.

**Edição especial "Aniversário" (2026):** `conta_pontos = false`; aparece no histórico com campeão e MVP, não soma pontos, mas título, vice, participação e twolalas contam normalmente.

**Texto de histórico de títulos (formato WhatsApp)**
```
HISTÓRICO DE TÍTULOS BATALHA DA VILA

*_2025_*
1-Nando e Nandy
2-Bia, Bento / Cacá
3-Duda e Dani (DESAFIO)
4-Eva e Élio
5-Fabi e Fábio
6-Gabi e Gil
7-Helo e Heitor

*_2026_*
8-Bia e Bento (ANIVERSÁRIO)
```

## 3. Batalha do Cerrado (trio, 5 rounds)

| Item | Valor |
|---|---|
| Nome | Batalha do Cerrado |
| Cidade | Cerrado Alto (fictícia) |
| Formato | Trio |
| Rounds | 5 |
| Modo | Colocação final |
| Pontos | Quartas 2; semi 5; vice 9; campeão 15 |
| Twolala | Não existe em 5 rounds |
| Bônus de participação | 1 |
| WO | Vencedor recebe; ausente não recebe; WO nunca é twolala |
| Temporada | 1ª Temporada 2026, aberta |
| Edições | 1 edição com 6 trios (18 MCs), sem pré-fase |

**Trios:**
- T1: Alfa, Bento, Cauã
- T2: Duda, Élio, Fábio
- T3: Gabi, Heitor, Íris
- T4: Joca, Kaique, Lia
- T5: Nara, Olavo, Piva
- T6: Quim, Rui, Sol

**Objetivo:** testar 5 rounds, ausência de twolala automático, bônus de participação 1 e pontos cheios para os três integrantes.

## 4. O que cada batalha testa

| Batalha | Testa |
|---|---|
| Batalha do Vale | 1x1, pré-fase com 11 lados, colocação final, WO, twolala, ranking de temporada e anual, histórico com evento sem número, cancelada, 👑 e etiqueta. |
| Batalha da Vila | Dupla, acumulado, pontos cheios por integrante, duas temporadas, edição especial somente registro, nomes parecidos (`Nando` e `Nandy`). |
| Batalha do Cerrado | Trio, 5 rounds, ausência de twolala, bônus de participação, 18 MCs, MVP. |

## 5. Como será o seed

- `sql/12_seed_demo.sql` cria as três batalhas com `demo = true`.
- Cada uma tem um usuário organizador fictício ou usa o administrador existente? **Decisão:** usar o administrador existente como responsável, para não criar contas fictícias com e-mail; as batalhas ficam ocultas da busca.
- Os textos acima ficam em `tests/fixtures/` (fictícios, podem ir ao repositório público).
- O seed não toca em batalhas reais e pode ser removido por script.
