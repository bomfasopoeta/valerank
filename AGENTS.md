# ValeRANK — instruções para o agente

Antes de qualquer tarefa, leia **`PROMPT_ValeRANK.md`** (fonte da verdade) e **`PROGRESSO.md`** (estado atual, decisões e pendências).

Regras curtas:
- Fale em português do Brasil e explique em passos numerados o que Arthur precisa fazer manualmente.
- Siga o ciclo de etapas da seção 1 do prompt: listar, implementar em partes pequenas, testar, atualizar o `PROGRESSO.md`, commitar e só enviar ao GitHub com o "ok" de Arthur.
- Não invente regra de negócio. Pergunte junto com uma sugestão.
- Nunca diga que algo funciona sem ter executado. Se não testou, diga.
- Não apague nem afrouxe testes para eles passarem.
- Confira versões e APIs na documentação oficial, não na memória.
- Nunca peça, grave ou use chave secreta, senha do banco ou token. A chave publicável pode ficar no front-end.
- Peça confirmação antes de apagar dados ou reescrever o histórico do Git.
- Não crie logo nem ícone; o nome ValeRANK é só texto.
