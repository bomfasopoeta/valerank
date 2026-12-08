// Geração de chaveamento das edições.
// Módulo puro: sem DOM e sem rede, para poder ser testado no Node.
//
// A chave principal é sempre explícita: 8 ou 16 lados.
// O organizador escolhe o formato:
// - direta: a chave tem exatamente 8/16 lados;
// - pré-fase: mais lados que a chave principal, até o limite;
// - repescagem: menos lados que a chave principal; as vagas que faltam são
//   preenchidas por MCs que perderam e voltam (repescados).
//
// Chaves de 2 e 4 não existem neste sistema.

const TAMANHOS = Object.freeze([8, 16]);
const FORMATOS = Object.freeze(['direta', 'pre-fase', 'repescagem']);
const FASES_POR_TAMANHO = Object.freeze({
  8: Object.freeze(['primeira', 'semifinal', 'final']),
  16: Object.freeze(['primeira', 'segunda', 'semifinal', 'final'])
});
const MAXIMO_PRE_FASE = Object.freeze({
  8: 16,
  16: 26
});

function sorteioPadrao() {
  if (globalThis.crypto?.getRandomValues) {
    const valores = new Uint32Array(1);
    globalThis.crypto.getRandomValues(valores);
    return valores[0] / 4294967296;
  }
  return Math.random();
}

function misturar(itens, aleatorio) {
  const copia = [...itens];
  for (let indice = copia.length - 1; indice > 0; indice -= 1) {
    const sorteado = Number(aleatorio());
    const base = Number.isFinite(sorteado) ? Math.min(1, Math.max(0, sorteado)) : 0;
    const alvo = Math.min(indice, Math.floor(base * (indice + 1)));
    [copia[indice], copia[alvo]] = [copia[alvo], copia[indice]];
  }
  return copia;
}

function normalizarLados(lados) {
  if (!Array.isArray(lados)) {
    throw new Error('Informe os lados do chaveamento.');
  }

  const ids = lados.map((lado) => {
    const bruto = typeof lado === 'object' && lado !== null ? lado.id : lado;
    return String(bruto ?? '');
  });

  if (ids.length < 2) {
    throw new Error('O chaveamento precisa de pelo menos 2 lados.');
  }

  if (ids.some((id) => id === '')) {
    throw new Error('Todo lado precisa de um id.');
  }

  if (new Set(ids).size !== ids.length) {
    throw new Error('Há lados repetidos no chaveamento.');
  }

  return ids;
}

function normalizarOrdem(ordem, ids) {
  if (ordem == null) return null;
  if (!Array.isArray(ordem)) {
    throw new Error('A ordem precisa ser uma lista de lados.');
  }

  const normalizada = ordem.map((id) => String(id ?? ''));
  if (normalizada.length !== ids.length) {
    throw new Error('A ordem precisa ter todos os lados.');
  }

  if (new Set(normalizada).size !== ids.length) {
    throw new Error('A ordem tem lados repetidos.');
  }

  const permitidos = new Set(ids);
  for (const id of normalizada) {
    if (!permitidos.has(id)) {
      throw new Error(`O lado ${id} não está na lista do chaveamento.`);
    }
  }

  return normalizada;
}

function conferirConfiguracao(tamanhoChave, formato, quantidadeLados) {
  if (!TAMANHOS.includes(tamanhoChave)) {
    throw new Error('A chave principal só pode ter 8 ou 16 lados.');
  }

  if (!FORMATOS.includes(formato)) {
    throw new Error('Escolha o formato do chaveamento: direta, pré-fase ou repescagem.');
  }

  if (formato === 'direta') {
    if (quantidadeLados !== tamanhoChave) {
      throw new Error(`A chave direta precisa de exatamente ${tamanhoChave} lados.`);
    }
    return {
      quantidadePreFase: 0,
      quantidadeDiretos: tamanhoChave,
      quantidadeRepescagem: 0,
      quantidadeConfrontosOriginais: tamanhoChave / 2
    };
  }

  if (formato === 'pre-fase') {
    if (quantidadeLados <= tamanhoChave) {
      throw new Error(`A pré-fase precisa de mais de ${tamanhoChave} lados.`);
    }
    const maximo = MAXIMO_PRE_FASE[tamanhoChave];
    if (quantidadeLados > maximo) {
      throw new Error(`A pré-fase da chave de ${tamanhoChave} aceita no máximo ${maximo} lados.`);
    }
    return {
      quantidadePreFase: quantidadeLados - tamanhoChave,
      quantidadeDiretos: 2 * tamanhoChave - quantidadeLados,
      quantidadeRepescagem: 0,
      quantidadeConfrontosOriginais: 0
    };
  }

  if (quantidadeLados >= tamanhoChave) {
    throw new Error(`A repescagem precisa de menos de ${tamanhoChave} lados.`);
  }

  const quantidadeRepescagem = tamanhoChave - quantidadeLados;
  const quantidadeConfrontosOriginais = Math.floor(quantidadeLados / 2);

  if (quantidadeRepescagem > quantidadeConfrontosOriginais) {
    throw new Error(
      `Com ${quantidadeLados} lados não dá para fechar a chave de ${tamanhoChave} na repescagem: ` +
      `faltam ${quantidadeRepescagem} vagas e só ${quantidadeConfrontosOriginais} perdedores entram na lista.`
    );
  }

  return {
    quantidadePreFase: 0,
    quantidadeDiretos: 0,
    quantidadeRepescagem,
    quantidadeConfrontosOriginais
  };
}

function criarConfronto({ id, fase, rodada, confronto, vagas, repescagem = false }) {
  return { id, fase, rodada, confronto, vagas, proximoId: null, repescagem };
}

/**
 * Monta a pré-fase e a chave principal.
 *
 * Opções:
 * - tamanhoChave: 8 ou 16 (obrigatório);
 * - formato: "direta", "pre-fase" ou "repescagem" (obrigatório);
 * - ordem: lista opcional com todos os lados, para o organizador escolher
 *   quem entra na pré-fase, na repescagem ou nos confrontos;
 * - embaralhar: false para manter a ordem informada;
 * - aleatorio: função opcional para o sorteio.
 *
 * Na pré-fase, com N lados e chave de M:
 * - confrontos de pré-fase = N - M;
 * - classificados diretos = 2M - N.
 *
 * Na repescagem, com N lados e chave de M:
 * - confrontos originais = floor(N / 2);
 * - vagas de repescagem = M - N;
 * - cada vaga é preenchida depois com um MC que perdeu.
 */
export function gerarChaveamento(lados, opcoes = {}) {
  const ids = normalizarLados(lados);
  const tamanhoChave = Number(opcoes.tamanhoChave);
  const formato = opcoes.formato;
  const quantidadeLados = ids.length;
  const configuracao = conferirConfiguracao(tamanhoChave, formato, quantidadeLados);

  const ordemInformada = normalizarOrdem(opcoes.ordem, ids);
  const aleatorio = typeof opcoes.aleatorio === 'function' ? opcoes.aleatorio : sorteioPadrao;
  const ordem = ordemInformada
    ?? (opcoes.embaralhar === false ? [...ids] : misturar(ids, aleatorio));

  const fases = FASES_POR_TAMANHO[tamanhoChave];
  const preFase = [];
  const classificadosDiretos = [];
  const primeiraFase = [];
  const vagasRepescagem = [];

  if (formato === 'direta') {
    for (let indice = 0; indice < ordem.length; indice += 2) {
      primeiraFase.push(criarConfronto({
        id: `p1-${indice / 2 + 1}`,
        fase: fases[0],
        rodada: 1,
        confronto: indice / 2 + 1,
        vagas: [
          { tipo: 'lado', ref: ordem[indice] },
          { tipo: 'lado', ref: ordem[indice + 1] }
        ]
      }));
    }
  } else if (formato === 'pre-fase') {
    for (let indice = 0; indice < configuracao.quantidadePreFase; indice += 1) {
      preFase.push({
        id: `pre-${indice + 1}`,
        fase: 'pre',
        rodada: 0,
        confronto: indice + 1,
        vagas: [ordem[indice * 2], ordem[indice * 2 + 1]],
        proximoId: null
      });
    }

    classificadosDiretos.push(...ordem.slice(configuracao.quantidadePreFase * 2));

    const slotsPreFase = preFase.map((confronto) => ({
      tipo: 'vencedor',
      ref: confronto.id
    }));
    const slotsDiretos = classificadosDiretos.map((id) => ({
      tipo: 'lado',
      ref: id
    }));

    const pares = [];
    while (slotsPreFase.length > 0 && slotsDiretos.length > 0) {
      pares.push([slotsPreFase.shift(), slotsDiretos.shift()]);
    }
    while (slotsPreFase.length > 0) {
      pares.push([slotsPreFase.shift(), slotsPreFase.shift()]);
    }
    while (slotsDiretos.length > 0) {
      pares.push([slotsDiretos.shift(), slotsDiretos.shift()]);
    }

    pares.forEach((vagas, indice) => {
      const confronto = criarConfronto({
        id: `p1-${indice + 1}`,
        fase: fases[0],
        rodada: 1,
        confronto: indice + 1,
        vagas
      });

      for (const vaga of vagas) {
        if (vaga.tipo !== 'vencedor') continue;
        const confrontoPre = preFase.find((item) => item.id === vaga.ref);
        if (confrontoPre) confrontoPre.proximoId = confronto.id;
      }

      primeiraFase.push(confronto);
    });
  } else {
    const quantidadeConfrontosOriginais = configuracao.quantidadeConfrontosOriginais;
    const sobra = quantidadeLados % 2;
    let indiceLado = 0;
    let indiceVaga = 1;

    for (let indice = 0; indice < quantidadeConfrontosOriginais; indice += 1) {
      primeiraFase.push(criarConfronto({
        id: `p1-${indice + 1}`,
        fase: fases[0],
        rodada: 1,
        confronto: indice + 1,
        vagas: [
          { tipo: 'lado', ref: ordem[indiceLado] },
          { tipo: 'lado', ref: ordem[indiceLado + 1] }
        ]
      }));
      indiceLado += 2;
    }

    if (sobra === 1) {
      const vaga = { tipo: 'repescagem', ref: null, indice: indiceVaga };
      indiceVaga += 1;
      vagasRepescagem.push(vaga);

      primeiraFase.push(criarConfronto({
        id: `p1-${primeiraFase.length + 1}`,
        fase: fases[0],
        rodada: 1,
        confronto: primeiraFase.length + 1,
        vagas: [
          { tipo: 'lado', ref: ordem[indiceLado] },
          vaga
        ],
        repescagem: true
      }));
      indiceLado += 1;
    }

    const vagasRestantes = configuracao.quantidadeRepescagem - sobra;
    for (let indice = 0; indice < vagasRestantes / 2; indice += 1) {
      const vagaA = { tipo: 'repescagem', ref: null, indice: indiceVaga };
      indiceVaga += 1;
      const vagaB = { tipo: 'repescagem', ref: null, indice: indiceVaga };
      indiceVaga += 1;
      vagasRepescagem.push(vagaA, vagaB);

      primeiraFase.push(criarConfronto({
        id: `p1-${primeiraFase.length + 1}`,
        fase: fases[0],
        rodada: 1,
        confronto: primeiraFase.length + 1,
        vagas: [vagaA, vagaB],
        repescagem: true
      }));
    }
  }

  const principal = [...primeiraFase];
  let anteriores = primeiraFase;

  for (let rodada = 2; rodada <= fases.length; rodada += 1) {
    const atuais = [];

    for (let indice = 0; indice < anteriores.length; indice += 2) {
      const confronto = criarConfronto({
        id: `p${rodada}-${indice / 2 + 1}`,
        fase: fases[rodada - 1],
        rodada,
        confronto: indice / 2 + 1,
        vagas: [
          { tipo: 'vencedor', ref: anteriores[indice].id },
          { tipo: 'vencedor', ref: anteriores[indice + 1].id }
        ]
      });

      anteriores[indice].proximoId = confronto.id;
      anteriores[indice + 1].proximoId = confronto.id;
      atuais.push(confronto);
    }

    principal.push(...atuais);
    anteriores = atuais;
  }

  return {
    quantidadeLados,
    tamanhoChave,
    formato,
    quantidadePreFase: configuracao.quantidadePreFase,
    quantidadeDiretos: configuracao.quantidadeDiretos,
    quantidadeRepescagem: configuracao.quantidadeRepescagem,
    quantidadeConfrontosOriginais: configuracao.quantidadeConfrontosOriginais,
    fases: [...fases],
    preFase,
    classificadosDiretos,
    principal,
    vagasRepescagem
  };
}

/**
 * Preenche as vagas abertas da repescagem, na ordem em que aparecem.
 *
 * `repescados` pode ser uma lista de ids ou de objetos com `id`.
 * `opcoes.permitidos` é uma lista opcional com os ids que podem ser usados
 * (normalmente os perdedores que estão na lista de repescagem).
 */
export function preencherRepescagem(chave, repescados, opcoes = {}) {
  if (!chave || chave.formato !== 'repescagem') {
    throw new Error('Só dá para preencher a repescagem de uma chave nesse formato.');
  }

  const ids = (Array.isArray(repescados) ? repescados : []).map((item) => {
    const bruto = typeof item === 'object' && item !== null ? item.id : item;
    return String(bruto ?? '');
  });

  const quantidade = chave.quantidadeRepescagem;
  if (ids.length !== quantidade) {
    throw new Error(`A repescagem precisa de ${quantidade} lados.`);
  }

  if (ids.some((id) => id === '')) {
    throw new Error('Todo repescado precisa de um id.');
  }

  if (new Set(ids).size !== ids.length) {
    throw new Error('Há repescados repetidos.');
  }

  if (opcoes.permitidos != null) {
    const permitidos = new Set(
      (Array.isArray(opcoes.permitidos) ? opcoes.permitidos : []).map((item) => {
        const bruto = typeof item === 'object' && item !== null ? item.id : item;
        return String(bruto ?? '');
      })
    );
    for (const id of ids) {
      if (!permitidos.has(id)) {
        throw new Error(`O lado ${id} não está na lista de repescagem.`);
      }
    }
  }

  let indice = 0;
  const principal = chave.principal.map((confronto) => ({
    ...confronto,
    vagas: confronto.vagas.map((vaga) => {
      if (vaga.tipo !== 'repescagem') return { ...vaga };
      const id = ids[indice];
      indice += 1;
      return { tipo: 'lado', ref: id, repescado: true };
    })
  }));

  return {
    ...chave,
    principal,
    repescados: ids,
    quantidadeRepescagem: 0,
    vagasRepescagem: []
  };
}
