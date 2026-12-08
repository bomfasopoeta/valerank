import {
  FORMATOS_CHAVE,
  FORMATOS_LADO,
  limitesLadosChave,
  listarPerdedoresDisponiveis,
  rotuloFase,
  rotuloFormatoChave,
  rotuloFormatoLado
} from '../core/edicao.js';
import { formatarData, formatarDataSimples } from '../core/formato.js';
import { escaparHtml } from '../ui/componentes.js';

const PASSOS = [
  { numero: 1, rotulo: 'Cabeçalho' },
  { numero: 2, rotulo: 'Formato' },
  { numero: 3, rotulo: 'Especial e W.O.' },
  { numero: 4, rotulo: 'Participantes' },
  { numero: 5, rotulo: 'Resultados' },
  { numero: 6, rotulo: 'Revisão' }
];

export function urlEdicao(batalhaId, edicaoId, passo) {
  const base = edicaoId
    ? `#/batalhas/${escaparHtml(batalhaId)}/edicoes/${escaparHtml(edicaoId)}`
    : `#/batalhas/${escaparHtml(batalhaId)}/edicoes/nova`;
  return `${base}?passo=${Number(passo) || 1}`;
}

function hojeIso() {
  const agora = new Date();
  const local = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function opcoes(itens, atual, { vazio = null } = {}) {
  const partes = [];
  if (vazio !== null) partes.push(`<option value="">${escaparHtml(vazio)}</option>`);
  for (const item of itens) {
    const selecionado = String(item.valor) === String(atual) ? 'selected' : '';
    partes.push(`<option value="${escaparHtml(item.valor)}" ${selecionado}>${escaparHtml(item.rotulo)}</option>`);
  }
  return partes.join('');
}

function abas(batalha) {
  return `
    <nav class="abas edicao__abas" aria-label="Seções da batalha">
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}">Resumo</a>
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/regras">Regras</a>
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">Temporadas</a>
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes" aria-current="page">Edições</a>
      <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/equipe">Equipe</a>
    </nav>
  `;
}

function navegacaoPassos({ batalha, edicao, passo }) {
  return `
    <nav class="edicao-passos" aria-label="Passos da edição">
      <ol class="edicao-passos__lista">
        ${PASSOS.map((item) => {
          const ativo = item.numero === passo;
          const disponivel = Boolean(edicao) || item.numero <= 2;
          if (!disponivel) {
            return `
              <li class="edicao-passos__item edicao-passos__item--bloqueado">
                <span class="edicao-passos__numero">${item.numero}</span>
                <span class="edicao-passos__rotulo">${escaparHtml(item.rotulo)}</span>
              </li>
            `;
          }
          return `
            <li class="edicao-passos__item ${ativo ? 'edicao-passos__item--atual' : ''}">
              <a
                class="edicao-passos__link"
                href="${urlEdicao(batalha.id, edicao?.id, item.numero)}"
                ${ativo ? 'aria-current="step"' : ''}
              >
                <span class="edicao-passos__numero">${item.numero}</span>
                <span class="edicao-passos__rotulo">${escaparHtml(item.rotulo)}</span>
              </a>
            </li>
          `;
        }).join('')}
      </ol>
    </nav>
  `;
}

function topo({ batalha, edicao, passo, subtitulo, publicada = false }) {
  return `
    <div class="edicao__topo">
      <div>
        <span class="selo selo--neon">${edicao ? `Edição ${escaparHtml(edicao.numero)}` : 'Nova edição'}</span>
        <h1 class="edicao__titulo">${escaparHtml(batalha.nome)}</h1>
        <p class="edicao__texto">${escaparHtml(subtitulo)}</p>
      </div>
      <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes">
        Voltar às edições
      </a>
    </div>
    ${abas(batalha)}
    ${publicada ? '' : navegacaoPassos({ batalha, edicao, passo })}
  `;
}

function campoNumero({ id, rotulo, valor, min = 0, max = null, dica = '', erro = null }) {
  return `
    <div class="campo">
      <label class="campo__rotulo" for="${escaparHtml(id)}">${escaparHtml(rotulo)}</label>
      <input
        class="campo__controle"
        id="${escaparHtml(id)}"
        name="${escaparHtml(id)}"
        type="number"
        inputmode="numeric"
        min="${min}"
        ${max === null ? '' : `max="${max}"`}
        step="1"
        value="${escaparHtml(valor)}"
        aria-describedby="${escaparHtml(id)}-erro"
      >
      ${dica ? `<p class="campo__dica">${escaparHtml(dica)}</p>` : ''}
      <p class="campo__erro" id="${escaparHtml(id)}-erro" data-erro="${escaparHtml(erro ?? id)}" hidden></p>
    </div>
  `;
}

function passo1({ batalha, edicao, temporadas, sugestaoNumero }) {
  const temporadaAtual = edicao?.temporada_id
    ?? temporadas.find((temporada) => !temporada.encerrada_em)?.id
    ?? '';
  const fechada = temporadas.find((temporada) => temporada.id === temporadaAtual && temporada.encerrada_em);

  return `
    <form class="formulario cartao edicao__cartao" novalidate data-form-passo="1">
      <h2 class="edicao__subtitulo">Cabeçalho da edição</h2>

      <div class="formulario__grade formulario__grade--tres">
        ${campoNumero({
          id: 'numero',
          rotulo: 'Número da edição',
          valor: edicao?.numero ?? sugestaoNumero,
          min: 1,
          dica: 'Sugerimos o próximo número livre.'
        })}
        <div class="campo">
          <label class="campo__rotulo" for="data">Data</label>
          <input
            class="campo__controle"
            id="data"
            name="data"
            type="date"
            value="${escaparHtml(edicao?.data ?? hojeIso())}"
            aria-describedby="data-erro"
          >
          <p class="campo__erro" id="data-erro" data-erro="data" hidden></p>
        </div>
        <div class="campo">
          <label class="campo__rotulo" for="temporada_id">Temporada</label>
          <select class="campo__controle" id="temporada_id" name="temporada_id" aria-describedby="temporada_id-erro">
            <option value="">Escolha</option>
            ${temporadas.map((temporada) => `
              <option
                value="${escaparHtml(temporada.id)}"
                ${temporada.id === temporadaAtual ? 'selected' : ''}
                ${temporada.encerrada_em && temporada.id !== temporadaAtual ? 'disabled' : ''}
              >${escaparHtml(temporada.nome)}${temporada.encerrada_em ? ' (encerrada)' : ''}</option>
            `).join('')}
          </select>
          <p class="campo__erro" id="temporada_id-erro" data-erro="temporada_id" hidden></p>
        </div>
      </div>

      ${fechada ? `
        <div class="nota nota--aviso">
          A temporada ${escaparHtml(fechada.nome)} está encerrada. Reabra em
          <a href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">Temporadas</a> antes de salvar
          — ou escolha outra temporada aberta.
        </div>
      ` : ''}

      <label class="campo__check">
        <input type="checkbox" name="conta_pontos" ${edicao?.conta_pontos === false ? '' : 'checked'}>
        <span>Esta edição conta pontos no ranking</span>
      </label>
      <p class="campo__dica">
        Desmarcado, a edição fica registrada e os twolalas, títulos e participações continuam valendo.
      </p>

      <p class="formulario__erro" data-erro-geral hidden></p>

      <div class="formulario__acoes formulario__acoes--linha">
        <button
          class="botao botao--principal"
          type="submit"
          data-acao="salvar-passo"
        >${edicao ? 'Salvar e continuar' : 'Continuar'}</button>
        <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes">Cancelar</a>
      </div>
    </form>
  `;
}

export function textoLimites(tamanhoChave, formato) {
  const { minimo, maximo } = limitesLadosChave(tamanhoChave, formato);
  if (formato === 'direta') return `A chave direta usa exatamente ${minimo} lados.`;
  if (formato === 'pre-fase') return `A pré-fase aceita de ${minimo} a ${maximo} lados.`;
  if (formato === 'repescagem') return `A repescagem aceita de ${minimo} a ${maximo} lados.`;
  return 'Escolha o formato do chaveamento.';
}

function passo2({ batalha, edicao }) {
  const tamanhoChave = Number(edicao?.tamanho_chave ?? 8);
  const formato = edicao?.formato_chave ?? 'direta';

  return `
    <form class="formulario cartao edicao__cartao" novalidate data-form-passo="2">
      <h2 class="edicao__subtitulo">Formato e chave</h2>

      <div class="formulario__grade formulario__grade--tres">
        <div class="campo">
          <label class="campo__rotulo" for="tamanho_lado">Formato do lado</label>
          <select class="campo__controle" id="tamanho_lado" name="tamanho_lado">
            ${opcoes(FORMATOS_LADO, edicao?.tamanho_lado ?? 1)}
          </select>
        </div>
        <div class="campo">
          <label class="campo__rotulo" for="rounds">Rounds</label>
          <select class="campo__controle" id="rounds" name="rounds">
            ${opcoes([
              { valor: 3, rotulo: '3 rounds' },
              { valor: 5, rotulo: '5 rounds' }
            ], edicao?.rounds ?? 3)}
          </select>
        </div>
        <div class="campo">
          <label class="campo__rotulo" for="lados_por_confronto">Lados por confronto</label>
          <select class="campo__controle" id="lados_por_confronto" name="lados_por_confronto" disabled>
            <option value="2" selected>2 lados</option>
          </select>
          <p class="campo__dica">3 lados fica para o modo livre, numa próxima etapa.</p>
        </div>
      </div>

      <div class="formulario__grade formulario__grade--dois">
        <div class="campo">
          <label class="campo__rotulo" for="tamanho_chave">Tamanho da chave</label>
          <select class="campo__controle" id="tamanho_chave" name="tamanho_chave">
            ${opcoes([
              { valor: 8, rotulo: 'Chave de 8' },
              { valor: 16, rotulo: 'Chave de 16' }
            ], tamanhoChave)}
          </select>
        </div>
        <div class="campo">
          <label class="campo__rotulo" for="formato_chave">Formato do chaveamento</label>
          <select class="campo__controle" id="formato_chave" name="formato_chave">
            ${opcoes(FORMATOS_CHAVE, formato)}
          </select>
          <p class="campo__dica" data-dica-lados>${escaparHtml(textoLimites(tamanhoChave, formato))}</p>
        </div>
      </div>

      ${edicao ? `
        <div class="nota nota--aviso">
          Mudar o tamanho da chave ou o formato apaga os confrontos já gerados, para você montar a
          chave de novo. Mudar o formato do lado apaga também os lados, porque cada lado passa a ter
          outra quantidade de MCs. Os MCs cadastrados continuam.
        </div>
      ` : ''}

      <p class="formulario__erro" data-erro-geral hidden></p>

      <div class="formulario__acoes formulario__acoes--linha">
        <button class="botao botao--principal" type="submit" data-acao="salvar-passo">
          ${edicao ? 'Salvar e continuar' : 'Criar rascunho'}
        </button>
        <a class="botao botao--fantasma" href="${urlEdicao(batalha.id, edicao?.id, 1)}">Voltar</a>
      </div>
    </form>
  `;
}

function passo3({ batalha, edicao }) {
  const especial = Boolean(edicao?.especial);
  const efeito = edicao?.especial_efeito ?? 'multiplicador';
  const wo = edicao?.wo_ausente_pontua;

  return `
    <form class="formulario cartao edicao__cartao" novalidate data-form-passo="3">
      <h2 class="edicao__subtitulo">Edição especial e W.O.</h2>

      <label class="campo__check">
        <input type="checkbox" name="especial" ${especial ? 'checked' : ''}>
        <span>Esta edição é especial</span>
      </label>

      <div class="edicao__bloco-especial" data-bloco-especial ${especial ? '' : 'hidden'}>
        <div class="campo">
          <label class="campo__rotulo" for="especial_nome">Nome da edição especial</label>
          <input
            class="campo__controle"
            id="especial_nome"
            name="especial_nome"
            type="text"
            maxlength="80"
            value="${escaparHtml(edicao?.especial_nome ?? '')}"
            aria-describedby="especial_nome-erro"
          >
          <p class="campo__erro" id="especial_nome-erro" data-erro="especial_nome" hidden></p>
        </div>

        <div class="formulario__grade formulario__grade--dois">
          <div class="campo">
            <label class="campo__rotulo" for="especial_efeito">Efeito</label>
            <select class="campo__controle" id="especial_efeito" name="especial_efeito">
              ${opcoes([
                { valor: 'multiplicador', rotulo: 'Multiplicador' },
                { valor: 'bonus', rotulo: 'Bônus' }
              ], efeito)}
            </select>
          </div>
          <div class="campo" data-campo-multiplicador ${efeito === 'multiplicador' ? '' : 'hidden'}>
            <label class="campo__rotulo" for="especial_multiplicador">Multiplicador</label>
            <input
              class="campo__controle"
              id="especial_multiplicador"
              name="especial_multiplicador"
              type="number"
              inputmode="numeric"
              min="1"
              step="1"
              value="${escaparHtml(edicao?.especial_multiplicador ?? 2)}"
              aria-describedby="especial_multiplicador-erro"
            >
            <p class="campo__erro" id="especial_multiplicador-erro" data-erro="especial_multiplicador" hidden></p>
          </div>
          <div class="campo" data-campo-bonus ${efeito === 'bonus' ? '' : 'hidden'}>
            <label class="campo__rotulo" for="especial_bonus">Bônus (pontos)</label>
            <input
              class="campo__controle"
              id="especial_bonus"
              name="especial_bonus"
              type="number"
              inputmode="numeric"
              min="0"
              step="1"
              value="${escaparHtml(edicao?.especial_bonus ?? 0)}"
              aria-describedby="especial_bonus-erro"
            >
            <p class="campo__erro" id="especial_bonus-erro" data-erro="especial_bonus" hidden></p>
          </div>
        </div>

        <label class="campo__check" data-campo-twolala-especial ${efeito === 'multiplicador' ? '' : 'hidden'}>
          <input type="checkbox" name="especial_afeta_twolala" ${edicao?.especial_afeta_twolala ? 'checked' : ''}>
          <span>O multiplicador também vale para os pontos de twolala</span>
        </label>
        <p class="campo__dica">A quantidade de twolalas nunca é multiplicada; só o valor em pontos.</p>
      </div>

      <fieldset class="edicao__grupo">
        <legend class="edicao__legenda">W.O.</legend>
        <div class="campo">
          <label class="campo__rotulo" for="wo_ausente_pontua">Quem faltou recebe os pontos da fase?</label>
          <select class="campo__controle" id="wo_ausente_pontua" name="wo_ausente_pontua">
            ${opcoes([
              { valor: 'sim', rotulo: 'Sim, recebe' },
              { valor: 'nao', rotulo: 'Não, fica sem os pontos da fase' }
            ], wo === true ? 'sim' : wo === false ? 'nao' : '', { vazio: 'Ainda não decidido' })}
          </select>
          <p class="campo__dica">Se houver W.O., o sistema exige esta resposta antes de publicar.</p>
        </div>
        <label class="campo__check">
          <input type="checkbox" name="wo_como_twolala" ${edicao?.wo_como_twolala ? 'checked' : ''}>
          <span>Confronto decidido por W.O. conta como twolala</span>
        </label>
      </fieldset>

      <p class="formulario__erro" data-erro-geral hidden></p>

      <div class="formulario__acoes formulario__acoes--linha">
        <button class="botao botao--principal" type="submit" data-acao="salvar-passo">Salvar e continuar</button>
        <a class="botao botao--fantasma" href="${urlEdicao(batalha.id, edicao.id, 2)}">Voltar</a>
      </div>
    </form>
  `;
}

function nomesDoLado(lado, mcsPorId) {
  const nomes = (lado?.integrantes ?? [])
    .map((id) => mcsPorId.get(id)?.nome ?? 'MC removido')
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return nomes.join(' + ');
}

function rotuloDoLado(lado, mcsPorId) {
  const nomes = nomesDoLado(lado, mcsPorId);
  if (lado?.nome && nomes) return `${lado.nome} (${nomes})`;
  return lado?.nome || nomes || 'Lado sem MC';
}

function cartaoLado(lado, indice, total, mcsPorId) {
  return `
    <article class="edicao-lado" data-lado-id="${escaparHtml(lado.id)}">
      <div class="edicao-lado__topo">
        <div>
          <h3 class="edicao-lado__titulo">Lado ${indice + 1}</h3>
          <p class="edicao-lado__mcs">${escaparHtml(rotuloDoLado(lado, mcsPorId))}</p>
        </div>
        <div class="edicao-lado__acoes">
          <button
            class="botao botao--fantasma botao--pequeno"
            type="button"
            data-acao="subir-lado"
            data-id="${escaparHtml(lado.id)}"
            ${indice === 0 ? 'disabled' : ''}
            aria-label="Subir o lado ${indice + 1}"
          >↑</button>
          <button
            class="botao botao--fantasma botao--pequeno"
            type="button"
            data-acao="descer-lado"
            data-id="${escaparHtml(lado.id)}"
            ${indice === total - 1 ? 'disabled' : ''}
            aria-label="Descer o lado ${indice + 1}"
          >↓</button>
          <button
            class="botao botao--perigo botao--pequeno"
            type="button"
            data-acao="remover-lado"
            data-id="${escaparHtml(lado.id)}"
          >Remover</button>
        </div>
      </div>
    </article>
  `;
}

export function renderizarListaLados({ lados = [], mcs = [] } = {}) {
  const mcsPorId = new Map(mcs.map((mc) => [mc.id, mc]));
  if (!lados.length) return '<p class="edicao__vazio">Nenhum lado ainda.</p>';
  return lados
    .map((lado, indice) => cartaoLado(lado, indice, lados.length, mcsPorId))
    .join('');
}

function passo4({ batalha, edicao, lados, confrontos, mcs }) {
  const limite = limitesLadosChave(edicao.tamanho_chave, edicao.formato_chave);
  const quantidade = lados.length;
  const dentroDoLimite = quantidade >= limite.minimo && quantidade <= limite.maximo;

  return `
    <div class="edicao__cartoes">
      <section class="cartao edicao__cartao" aria-labelledby="titulo-mcs">
        <h2 class="edicao__subtitulo" id="titulo-mcs">MCs da batalha</h2>
        <p class="edicao__texto">
          ${mcs.length} MC${mcs.length === 1 ? '' : 's'} cadastrado${mcs.length === 1 ? '' : 's'}.
          Cadastre quem ainda falta sem sair da tela.
        </p>

        <ul class="edicao-mcs">
          ${mcs.map((mc) => `
            <li class="edicao-mcs__item">
              <strong>${escaparHtml(mc.nome)}</strong>
              ${Array.isArray(mc.apelidos) && mc.apelidos.length
                ? `<span class="edicao-mcs__apelidos">${escaparHtml(mc.apelidos.join(', '))}</span>`
                : ''}
            </li>
          `).join('')}
        </ul>

        <form class="formulario edicao__form-mc" novalidate data-form-mc>
          <div class="formulario__grade formulario__grade--dois">
            <div class="campo">
              <label class="campo__rotulo" for="mc_nome">Nome do MC</label>
              <input class="campo__controle" id="mc_nome" name="nome" type="text" maxlength="80" aria-describedby="mc_nome-erro">
              <p class="campo__erro" id="mc_nome-erro" data-erro="nome" hidden></p>
            </div>
            <div class="campo">
              <label class="campo__rotulo" for="mc_apelidos">Apelidos (opcional)</label>
              <input class="campo__controle" id="mc_apelidos" name="apelidos" type="text" maxlength="200" placeholder="Separe por vírgula">
            </div>
          </div>
          <div class="formulario__acoes formulario__acoes--linha">
            <button class="botao botao--fantasma botao--pequeno" type="submit" data-acao="salvar-mc">
              Cadastrar MC
            </button>
          </div>
        </form>
      </section>

      <section class="cartao edicao__cartao" aria-labelledby="titulo-lados">
        <h2 class="edicao__subtitulo" id="titulo-lados">Lados da edição</h2>
        <p class="edicao__texto">
          ${quantidade} lado${quantidade === 1 ? '' : 's'}.
          O formato ${escaparHtml(rotuloFormatoChave(edicao.formato_chave))} com chave de ${escaparHtml(edicao.tamanho_chave)}
          pede de ${limite.minimo} a ${limite.maximo}.
          ${dentroDoLimite ? '' : ' Ajuste a quantidade antes de gerar a chave.'}
        </p>

        <div class="edicao-lados" data-lista-lados>
          ${renderizarListaLados({ lados, mcs })}
        </div>

        <form class="formulario edicao__form-lado" novalidate data-form-lado>
          <div class="campo">
            <label class="campo__rotulo" for="lado_nome">Nome do lado (opcional)</label>
            <input class="campo__controle" id="lado_nome" name="lado_nome" type="text" maxlength="80">
          </div>
          <div class="formulario__grade formulario__grade--tres">
            ${Array.from({ length: Number(edicao.tamanho_lado) }, (_, indice) => `
              <div class="campo">
                <label class="campo__rotulo" for="lado_mc_${indice + 1}">MC ${indice + 1}</label>
                <select class="campo__controle" id="lado_mc_${indice + 1}" name="lado_mc_${indice + 1}">
                  <option value="">Escolha</option>
                  ${mcs.map((mc) => `
                    <option value="${escaparHtml(mc.id)}">${escaparHtml(mc.nome)}</option>
                  `).join('')}
                </select>
              </div>
            `).join('')}
          </div>
          <p class="campo__erro" data-erro="lado" hidden></p>
          <div class="formulario__acoes formulario__acoes--linha">
            <button class="botao botao--fantasma botao--pequeno" type="submit" data-acao="adicionar-lado">
              Adicionar lado
            </button>
          </div>
        </form>

        <div class="edicao__acoes-chave">
          <button class="botao botao--principal" type="button" data-acao="salvar-lados">
            Salvar lados
          </button>
          ${confrontos.length
            ? `
              <button class="botao botao--perigo botao--pequeno" type="button" data-acao="apagar-chave">
                Apagar chave
              </button>
              <a class="botao botao--principal" href="${urlEdicao(batalha.id, edicao.id, 5)}">
                Ir para os resultados
              </a>
            `
            : `
              <div class="campo edicao__campo-sorteio">
                <label class="campo__rotulo" for="modo_sorteio">Como montar a chave</label>
                <select class="campo__controle" id="modo_sorteio" name="modo_sorteio">
                  <option value="sorteio">Sortear os confrontos</option>
                  <option value="ordem">Manter a ordem dos lados</option>
                </select>
              </div>
              <button class="botao botao--principal" type="button" data-acao="gerar-chave">
                Gerar chave
              </button>
            `}
        </div>
        <p class="formulario__erro" data-erro-chave hidden></p>
      </section>
    </div>
  `;
}

function confrontoCompleto(confronto) {
  return Boolean(confronto?.lados?.[0] && confronto?.lados?.[1]);
}

function cartaoConfronto({ confronto, indice, mcsPorId, ladosPorId, disponiveis, edicao }) {
  const nome = (id) => (id ? rotuloDoLado(ladosPorId.get(id), mcsPorId) : 'Vaga aberta');
  const completo = confrontoCompleto(confronto);
  const concluido = Boolean(confronto.vencedor);
  const faltando = confronto.lados.filter((id) => !id).length;

  const cabecalho = `
    <div class="confronto__topo">
      <h3 class="confronto__titulo">Confronto ${indice + 1}</h3>
      ${concluido ? '<span class="selo selo--verde">Concluído</span>' : ''}
    </div>
  `;

  if (!completo) {
    if (confronto.repescagem && faltando > 0) {
      const indicesAbertos = confronto.lados
        .map((id, posicao) => (id ? null : posicao))
        .filter((posicao) => posicao !== null);

      return `
        <article class="confronto confronto--aberto" data-confronto-id="${escaparHtml(confronto.id)}">
          ${cabecalho}
          <p class="confronto__aviso">
            ${faltando === 1 ? 'Vaga de repescagem' : 'Vagas de repescagem'}:
            escolha ${faltando === 1 ? 'quem perdeu e volta' : 'quem perdeu e volta em cada vaga'} para a chave.
          </p>
          ${confronto.lados.some(Boolean)
            ? `<p class="confronto__aviso">
                Já ${confronto.lados.filter(Boolean).length === 1 ? 'está' : 'estão'} na chave:
                <strong>${escaparHtml(confronto.lados.filter(Boolean).map((id) => nome(id)).join(' + '))}</strong>
              </p>`
            : ''}
          ${disponiveis.length === 0
            ? '<p class="confronto__aviso">Aguardando os resultados da primeira fase para saber quem pode voltar.</p>'
            : indicesAbertos.map((indiceVaga, posicao) => `
              <div class="campo">
                <label class="campo__rotulo" for="repescagem_${escaparHtml(confronto.id)}_${indiceVaga}">
                  ${faltando === 1 ? 'Quem entra nesta vaga?' : `Quem entra na vaga ${posicao + 1}?`}
                </label>
                <select
                  class="campo__controle"
                  id="repescagem_${escaparHtml(confronto.id)}_${indiceVaga}"
                  name="repescagem_${escaparHtml(confronto.id)}_${indiceVaga}"
                  data-repescagem="${escaparHtml(confronto.id)}"
                  data-indice="${indiceVaga}"
                >
                  <option value="">Escolha</option>
                  ${disponiveis.map((item) => `
                    <option value="${escaparHtml(item.ladoId)}">
                      ${escaparHtml(rotuloDoLado(ladosPorId.get(item.ladoId), mcsPorId))}${item.ausente ? ' (faltou em W.O.)' : ''}
                    </option>
                  `).join('')}
                </select>
              </div>
            `).join('')}
        </article>
      `;
    }

    return `
      <article class="confronto confronto--espera" data-confronto-id="${escaparHtml(confronto.id)}">
        ${cabecalho}
        <p class="confronto__aviso">Aguardando os vencedores da fase anterior.</p>
      </article>
    `;
  }

  return `
    <article class="confronto ${concluido ? 'confronto--concluido' : ''}" data-confronto-id="${escaparHtml(confronto.id)}">
      ${cabecalho}
      <div class="confronto__lados">
        ${confronto.lados.map((ladoId, posicao) => {
          return `
            <div class="confronto__lado ${confronto.vencedor === ladoId ? 'confronto__lado--vencedor' : ''}">
              <label class="confronto__escolha">
                <input
                  class="confronto__radio"
                  type="radio"
                  name="vencedor_${escaparHtml(confronto.id)}"
                  value="${escaparHtml(ladoId)}"
                  ${confronto.vencedor === ladoId ? 'checked' : ''}
                >
                <span class="confronto__nome">${escaparHtml(nome(ladoId))}</span>
              </label>
              <span class="confronto__placar">
                <label class="confronto__placar-rotulo" for="placar_${escaparHtml(confronto.id)}_${posicao}">Gols</label>
                <input
                  class="campo__controle confronto__gols"
                  id="placar_${escaparHtml(confronto.id)}_${posicao}"
                  name="placar_${escaparHtml(confronto.id)}_${posicao}"
                  data-lado="${escaparHtml(ladoId)}"
                  type="number"
                  inputmode="numeric"
                  min="0"
                  step="1"
                  value="${escaparHtml(confronto.placar?.[ladoId] ?? '')}"
                >
              </span>
            </div>
          `;
        }).join('')}
      </div>

      <div class="confronto__opcoes">
        <div class="campo confronto__rounds">
          <label class="campo__rotulo" for="rounds_${escaparHtml(confronto.id)}">Rounds</label>
          <select
            class="campo__controle"
            id="rounds_${escaparHtml(confronto.id)}"
            name="rounds_${escaparHtml(confronto.id)}"
          >
            ${opcoes([
              { valor: 3, rotulo: '3 rounds' },
              { valor: 5, rotulo: '5 rounds' }
            ], confronto.rounds ?? edicao.rounds)}
          </select>
        </div>

        <label class="campo__check">
          <input
            type="checkbox"
            name="wo_${escaparHtml(confronto.id)}"
            data-wo="${escaparHtml(confronto.id)}"
            ${confronto.wo ? 'checked' : ''}
          >
          <span>Foi W.O.</span>
        </label>

        <div class="campo confronto__ausente" data-campo-ausente="${escaparHtml(confronto.id)}" ${confronto.wo ? '' : 'hidden'}>
          <label class="campo__rotulo" for="ausente_${escaparHtml(confronto.id)}">Quem faltou?</label>
          <select
            class="campo__controle"
            id="ausente_${escaparHtml(confronto.id)}"
            name="ausente_${escaparHtml(confronto.id)}"
          >
            <option value="">Escolha</option>
            ${confronto.lados.map((ladoId) => `
              <option value="${escaparHtml(ladoId)}" ${confronto.ausente === ladoId ? 'selected' : ''}>
                ${escaparHtml(nome(ladoId))}
              </option>
            `).join('')}
          </select>
        </div>
      </div>
    </article>
  `;
}

function passo5({ batalha, edicao, lados, confrontos, mcs }) {
  const mcsPorId = new Map(mcs.map((mc) => [mc.id, mc]));
  const ladosPorId = new Map(lados.map((lado) => [lado.id, lado]));
  const disponiveis = listarPerdedoresDisponiveis(confrontos);
  const faseAnterior = { valor: null };

  return `
    <form class="formulario" novalidate data-form-passo="5">
      <div class="nota">
        Escolha o vencedor de cada confronto. Ao salvar, ele avança sozinho para a fase seguinte.
        ${edicao.formato_chave === 'repescagem'
          ? 'As vagas de repescagem aparecem quando os perdedores da primeira fase já têm resultado.'
          : ''}
      </div>

      <div class="edicao__confrontos">
        ${confrontos.map((confronto, indice) => {
          const cabecalhoFase = confronto.fase !== faseAnterior.valor
            ? `<h2 class="edicao__fase">${escaparHtml(rotuloFase(confronto.fase))}</h2>`
            : '';
          faseAnterior.valor = confronto.fase;
          return `${cabecalhoFase}${cartaoConfronto({
            confronto,
            indice,
            mcsPorId,
            ladosPorId,
            disponiveis,
            edicao
          })}`;
        }).join('')}
      </div>

      <p class="formulario__erro" data-erro-geral hidden></p>

      <div class="formulario__acoes formulario__acoes--linha">
        <button class="botao botao--principal" type="submit" data-acao="salvar-resultados">
          Salvar resultados
        </button>
        <a class="botao botao--fantasma" href="${urlEdicao(batalha.id, edicao.id, 4)}">Voltar aos participantes</a>
        <a class="botao botao--fantasma" href="${urlEdicao(batalha.id, edicao.id, 6)}">Ir para a revisão</a>
      </div>
    </form>
  `;
}

function tabelaPontos({ pontos, mcsPorId }) {
  if (!pontos?.ranking?.length) {
    return '<p class="edicao__vazio">A pontuação ainda não pode ser calculada.</p>';
  }

  return `
    <div class="tabela-rolagem">
      <table class="tabela">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">MC</th>
            <th scope="col">Pontos</th>
            <th scope="col">Twolalas</th>
            <th scope="col">Parou em</th>
          </tr>
        </thead>
        <tbody>
          ${pontos.ranking.map((linha) => `
            <tr>
              <td>${escaparHtml(linha.posicao)}º</td>
              <td>${escaparHtml(mcsPorId.get(linha.mcId)?.nome ?? 'MC removido')}</td>
              <td>${escaparHtml(linha.pontos)}</td>
              <td>${escaparHtml(linha.twolalas)}</td>
              <td>${escaparHtml(linha.faseParou ? rotuloFase(linha.faseParou) : '—')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function resumoCampeao({ pontos, lados, mcsPorId }) {
  if (!pontos?.campeaoId) return '';
  const lado = lados.find((item) => item.id === pontos.campeaoId);
  return `
    <div class="edicao__campeao">
      <span class="selo selo--neon">Campeão</span>
      <p class="edicao__campeao-nome">${escaparHtml(rotuloDoLado(lado, mcsPorId))}</p>
    </div>
  `;
}

function passo6({ batalha, edicao, lados, mcs, resumo, pontos, erroPontos = null, temporadas = [] }) {
  const mcsPorId = new Map(mcs.map((mc) => [mc.id, mc]));
  const participantes = [...new Set(
    lados.flatMap((lado) => lado.integrantes ?? [])
  )].map((id) => mcsPorId.get(id)).filter(Boolean);
  const temporada = temporadas.find((item) => item.id === edicao.temporada_id);

  return `
    <form class="formulario" novalidate data-form-passo="6">
      <section class="cartao edicao__cartao" aria-labelledby="titulo-resumo-edicao">
        <h2 class="edicao__subtitulo" id="titulo-resumo-edicao">Resumo da edição</h2>
        <dl class="edicao__resumo">
          <div><dt>Número</dt><dd>${escaparHtml(edicao.numero)}</dd></div>
          <div><dt>Data</dt><dd>${escaparHtml(formatarDataSimples(edicao.data))}</dd></div>
          <div><dt>Temporada</dt><dd>${escaparHtml(temporada?.nome ?? 'Temporada removida')}</dd></div>
          <div><dt>Lado</dt><dd>${escaparHtml(rotuloFormatoLado(edicao.tamanho_lado))}</dd></div>
          <div><dt>Chave</dt><dd>${escaparHtml(edicao.tamanho_chave)} · ${escaparHtml(rotuloFormatoChave(edicao.formato_chave))}</dd></div>
          <div><dt>Rounds</dt><dd>${escaparHtml(edicao.rounds)}</dd></div>
          <div><dt>Conta pontos</dt><dd>${edicao.conta_pontos === false ? 'Não' : 'Sim'}</dd></div>
          <div><dt>Especial</dt><dd>${edicao.especial ? escaparHtml(edicao.especial_nome || 'Sim') : 'Não'}</dd></div>
          <div><dt>W.O.</dt><dd>${edicao.wo_ausente_pontua == null ? 'Não decidido' : edicao.wo_ausente_pontua ? 'Ausente pontua' : 'Ausente não pontua'}</dd></div>
        </dl>
      </section>

      ${resumo.podePublicar
        ? `
          ${resumoCampeao({ pontos, lados, mcsPorId })}
          <section class="cartao edicao__cartao" aria-labelledby="titulo-pontos">
            <h2 class="edicao__subtitulo" id="titulo-pontos">Pontos da edição</h2>
            ${erroPontos ? `<div class="nota nota--aviso">${escaparHtml(erroPontos)}</div>` : ''}
            ${tabelaPontos({ pontos, mcsPorId })}
          </section>
        `
        : `
          <section class="cartao edicao__cartao" aria-labelledby="titulo-pendencias">
            <h2 class="edicao__subtitulo" id="titulo-pendencias">Falta para publicar</h2>
            <ul class="edicao__pendencias">
              ${resumo.pendencias.map((pendencia) => `<li>${escaparHtml(pendencia)}</li>`).join('')}
            </ul>
            <a class="botao botao--fantasma botao--pequeno" href="${urlEdicao(batalha.id, edicao.id, 5)}">
              Voltar aos resultados
            </a>
          </section>
        `}

      <section class="cartao edicao__cartao" aria-labelledby="titulo-mvp">
        <h2 class="edicao__subtitulo" id="titulo-mvp">Menção honrosa (opcional)</h2>
        <div class="campo">
          <label class="campo__rotulo" for="mvp_mc_id">MVP da edição</label>
          <select class="campo__controle" id="mvp_mc_id" name="mvp_mc_id">
            ${opcoes(
              participantes.map((mc) => ({ valor: mc.id, rotulo: mc.nome })),
              edicao.mvp_mc_id ?? '',
              { vazio: 'Sem MVP' }
            )}
          </select>
          <p class="campo__dica">O MVP não ganha ponto; é só registro.</p>
        </div>
      </section>

      <p class="formulario__erro" data-erro-geral hidden></p>

      <div class="formulario__acoes formulario__acoes--linha">
        <button class="botao botao--fantasma" type="submit" data-acao="salvar-rascunho">
          Salvar rascunho
        </button>
        ${resumo.podePublicar ? `
          <button class="botao botao--principal" type="button" data-acao="publicar">
            Publicar edição
          </button>
        ` : ''}
        <button class="botao botao--perigo botao--pequeno" type="button" data-acao="excluir-rascunho">
          Excluir rascunho
        </button>
      </div>
    </form>
  `;
}

function visaoPublicada({ batalha, edicao, lados, mcs, pontos }) {
  const mcsPorId = new Map(mcs.map((mc) => [mc.id, mc]));
  const mvp = edicao.mvp_mc_id ? mcsPorId.get(edicao.mvp_mc_id) : null;

  return `
    <section class="cartao edicao__cartao" aria-labelledby="titulo-publicada">
      <div class="edicao__publicada-topo">
        <h2 class="edicao__subtitulo" id="titulo-publicada">Edição publicada</h2>
        <span class="selo selo--verde">
          ${escaparHtml(formatarData(edicao.publicada_em))}
        </span>
      </div>
      ${resumoCampeao({ pontos, lados, mcsPorId })}
      ${mvp ? `<p class="edicao__texto">MVP: <strong>${escaparHtml(mvp.nome)}</strong></p>` : ''}
      ${tabelaPontos({ pontos, mcsPorId })}
      <p class="edicao__texto">
        Edição publicada não é editada nesta etapa. A correção com recálculo do ranking fica para
        a etapa do ranking.
      </p>
      <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes">
        Voltar às edições
      </a>
    </section>
  `;
}

const SUBTITULOS = {
  1: 'Número, data e temporada da edição.',
  2: 'Formato do lado, rounds, tamanho da chave e tipo de chaveamento.',
  3: 'Edição especial, W.O. e como os pontos extras funcionam.',
  4: 'Cadastre os MCs e monte os lados antes de gerar a chave.',
  5: 'Resultado de cada confronto. O vencedor avança sozinho.',
  6: 'Confira campeão, pontos e twolalas antes de publicar.'
};

export function renderizarEdicao(dados) {
  const { batalha, edicao = null } = dados;
  const publicada = edicao?.status === 'publicada';
  const passo = publicada ? 6 : Math.min(6, Math.max(1, Number(dados.passo) || 1));
  const subtitulo = publicada
    ? 'Esta edição já está publicada.'
    : SUBTITULOS[passo];

  let conteudo;
  if (publicada) {
    conteudo = visaoPublicada(dados);
  } else if (passo === 1) {
    conteudo = passo1(dados);
  } else if (passo === 2) {
    conteudo = passo2(dados);
  } else if (passo === 3) {
    conteudo = passo3(dados);
  } else if (passo === 4) {
    conteudo = passo4(dados);
  } else if (passo === 5) {
    conteudo = passo5(dados);
  } else {
    conteudo = passo6(dados);
  }

  return `
    <div class="secao edicao">
      <div class="secao__interno">
        ${topo({ batalha, edicao, passo, subtitulo, publicada })}
        ${conteudo}
      </div>
    </div>
  `;
}

