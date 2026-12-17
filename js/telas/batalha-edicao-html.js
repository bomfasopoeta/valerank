import {
  anotarEstrutura,
  ehTwolalaConfronto,
  FORMATOS_CHAVE,
  FORMATOS_LADO,
  limitesLadosChave,
  rotuloEdicao,
  rotuloFase,
  rotuloFormatoChave,
  rotuloFormatoLado
} from '../core/edicao.js';
import { formatarData, formatarDataSimples } from '../core/formato.js';
import { escaparHtml } from '../ui/componentes.js';
import { abasBatalha } from './batalha-html.js';
import { renderizarChave } from './batalha-edicao-chave-html.js';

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
  return abasBatalha(batalha.id, 'edicoes');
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
        <span class="selo selo--neon">${edicao ? escaparHtml(rotuloEdicao(edicao)) : 'Nova edição'}</span>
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
  const avulsa = Boolean(edicao?.avulsa);
  const temporadaAtual = edicao?.temporada_id
    ?? temporadas.find((temporada) => !temporada.encerrada_em)?.id
    ?? '';
  const fechada = temporadas.find((temporada) => temporada.id === temporadaAtual && temporada.encerrada_em);
  const contaPontos = edicao?.conta_pontos !== false;

  return `
    <form class="formulario cartao edicao__cartao" novalidate data-form-passo="1">
      <h2 class="edicao__subtitulo">Cabeçalho da edição</h2>

      <div class="formulario__grade formulario__grade--dois">
        <div class="campo">
          <label class="campo__rotulo" for="avulsa">Tipo de edição</label>
          <select class="campo__controle" id="avulsa" name="avulsa">
            <option value="normal" ${avulsa ? '' : 'selected'}>Normal (com temporada)</option>
            <option value="avulsa" ${avulsa ? 'selected' : ''}>Avulsa (sem temporada)</option>
          </select>
          <p class="campo__dica">
            A edição avulsa tem nome livre, não pertence a uma temporada e, marcada, conta pontos só no ranking anual.
          </p>
        </div>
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
      </div>

      <div class="formulario__grade formulario__grade--tres">
        <div data-campos-normais ${avulsa ? 'hidden' : ''}>
          ${campoNumero({
            id: 'numero',
            rotulo: 'Número da edição',
            valor: edicao?.numero ?? sugestaoNumero,
            min: 1,
            dica: 'Sugerimos o próximo número livre.'
          })}
        </div>
        <div data-campos-avulsa ${avulsa ? '' : 'hidden'}>
          <div class="campo">
            <label class="campo__rotulo" for="rotulo">Edição</label>
            <input
              class="campo__controle"
              id="rotulo"
              name="rotulo"
              type="text"
              maxlength="80"
              value="${escaparHtml(edicao?.rotulo ?? '')}"
              placeholder="Nome ou número da edição"
              aria-describedby="rotulo-erro"
            >
            <p class="campo__dica">Campo livre: aceita número ou nome.</p>
            <p class="campo__erro" id="rotulo-erro" data-erro="rotulo" hidden></p>
          </div>
        </div>
        <div class="campo" data-campos-normais ${avulsa ? 'hidden' : ''}>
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

      ${fechada && !avulsa ? `
        <div class="nota nota--aviso">
          A temporada ${escaparHtml(fechada.nome)} está encerrada. Reabra em
          <a href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">Temporadas</a> antes de salvar
          — ou escolha outra temporada aberta.
        </div>
      ` : ''}

      <label class="campo__check">
        <input type="checkbox" name="conta_pontos" ${contaPontos ? 'checked' : ''}>
        <span data-rotulo-pontos>${avulsa
          ? 'Conta pontos no ranking anual'
          : 'Esta edição conta pontos no ranking'}</span>
      </label>
      <p class="campo__dica" data-dica-pontos>
        ${avulsa
          ? 'Desmarcado, a edição fica fora dos rankings, mas título, vice, twolalas e participações continuam no perfil e no histórico do MC.'
          : 'Desmarcado, a edição fica registrada e os twolalas, títulos e participações continuam valendo.'}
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
  const sorteioFases = Boolean(edicao?.sorteio_fases);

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
          <span class="campo__rotulo">Chaveamento</span>
          <label class="campo__check" for="sorteio_fases">
            <input
              type="checkbox"
              id="sorteio_fases"
              name="sorteio_fases"
              ${sorteioFases ? 'checked' : ''}
            >
            <span>Sorteio em todas as fases</span>
          </label>
          <p class="campo__dica">
            Desmarcado, o vencedor avança sozinho pela posição da chave. Marcado, você
            escolhe os vencedores da fase anterior em cada vaga da fase seguinte.
          </p>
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
          outra quantidade de MCs. Mudar os rounds atualiza todos os confrontos já montados; confira
          os placares depois. Marcar ou desmarcar o sorteio em todas as fases não apaga os
          confrontos. Os MCs cadastrados continuam.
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
  return lado?.nome || nomes || 'Sem MC';
}

function cartaoLado(lado, indice, total, mcsPorId) {
  return `
    <article class="edicao-lado" data-lado-id="${escaparHtml(lado.id)}">
      <div class="edicao-lado__topo">
        <p class="edicao-lado__mcs">${escaparHtml(rotuloDoLado(lado, mcsPorId))}</p>
        <div class="edicao-lado__acoes">
          <button
            class="botao botao--fantasma botao--pequeno"
            type="button"
            data-acao="subir-lado"
            data-id="${escaparHtml(lado.id)}"
            ${indice === 0 ? 'disabled' : ''}
            aria-label="Mover para cima"
          ><svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg></button>
          <button
            class="botao botao--fantasma botao--pequeno"
            type="button"
            data-acao="descer-lado"
            data-id="${escaparHtml(lado.id)}"
            ${indice === total - 1 ? 'disabled' : ''}
            aria-label="Mover para baixo"
          ><svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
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

function passo4({
  batalha,
  edicao,
  lados = [],
  confrontos = [],
  mcs = [],
  configChave = null
}) {
  const tamanhoChave = Number(edicao.tamanho_chave);
  const formato = edicao.formato_chave;
  const preConfrontos = confrontos.filter((confronto) => confronto.fase === 'pre').length;
  const preAtual = preConfrontos || Number(configChave?.quantidadePreFase) || 0;
  const ladosAtual = Number(configChave?.quantidadeLados) || lados.length;
  const maxPre = limitesLadosChave(tamanhoChave, 'pre-fase').maximo - tamanhoChave;
  const limitesRepescagem = limitesLadosChave(tamanhoChave, 'repescagem');
  const anotados = confrontos.length
    ? (confrontos.some((confronto) => Array.isArray(confronto.origem))
      ? confrontos
      : anotarEstrutura(confrontos, {
        tamanhoChave,
        formatoChave: formato,
        quantidadeLados: ladosAtual || null,
        sorteioFases: Boolean(edicao.sorteio_fases)
      }))
    : [];
  const montada = anotados.length > 0;
  const resumoFormato = [
    rotuloFormatoChave(formato),
    `chave de ${tamanhoChave}`,
    formato === 'pre-fase'
      ? `${preAtual} confronto${preAtual === 1 ? '' : 's'} de pré-fase`
      : '',
    formato === 'repescagem'
      ? `${ladosAtual} lado${ladosAtual === 1 ? '' : 's'}`
      : ''
  ].filter(Boolean).join(' · ');

  return `
    <p class="formulario__erro" data-erro-chave hidden></p>

    ${montada ? `
      <section class="cartao edicao__cartao" aria-labelledby="titulo-chave">
        <div class="chave__topo">
          <div>
            <h2 class="edicao__subtitulo" id="titulo-chave">Chave e resultados</h2>
            <p class="edicao__texto">${escaparHtml(resumoFormato)}</p>
          </div>
          <button
            class="botao botao--perigo botao--pequeno"
            type="button"
            data-acao="recomecar-chave"
          >Recomeçar chave</button>
        </div>

        <details class="chave__mcs">
          <summary>MCs cadastrados (${mcs.length})</summary>
          <p class="campo__dica">
            Procure pelo nome ou pela cidade para reconhecer o MC. Escolher uma conta
            cadastrada grava o vínculo na hora. Um nome novo é cadastrado sem vínculo.
          </p>
          ${mcs.length
            ? `
              <ul class="edicao-mcs">
                ${mcs.map((mc) => `
                  <li class="edicao-mcs__item">
                    <strong>${escaparHtml(mc.nome)}</strong>
                    ${mc.cidade
                      ? `<span class="edicao-mcs__cidade">${escaparHtml(mc.cidade)}</span>`
                      : ''}
                    ${Array.isArray(mc.apelidos) && mc.apelidos.length
                      ? `<span class="edicao-mcs__apelidos">${escaparHtml(mc.apelidos.join(', '))}</span>`
                      : ''}
                  </li>
                `).join('')}
              </ul>
            `
            : '<p class="edicao__vazio">Nenhum MC cadastrado ainda.</p>'}
        </details>

        <form class="formulario" novalidate data-form-chave>
          <div data-chave>
            ${renderizarChave({ edicao, confrontos: anotados, lados, mcs })}
          </div>

          <div class="formulario__acoes formulario__acoes--linha">
            <button class="botao botao--principal" type="submit" data-acao="salvar-chave">
              Salvar chave e resultados
            </button>
            <a class="botao botao--fantasma" href="${urlEdicao(batalha.id, edicao.id, 5)}">
              Conferir resultados
            </a>
          </div>
        </form>
      </section>
    ` : `
      <section class="cartao edicao__cartao" aria-labelledby="titulo-montar-chave">
        <h2 class="edicao__subtitulo" id="titulo-montar-chave">Montar a chave</h2>
        <p class="edicao__texto">
          ${escaparHtml(resumoFormato)}. Monte a chave e preencha os espaços com os MCs.
        </p>

        <form class="formulario" novalidate data-form-setup-chave>
          ${formato === 'pre-fase' ? `
            <div class="campo">
              <label class="campo__rotulo" for="quantidade_pre_fase">Confrontos de pré-fase</label>
              <input
                class="campo__controle"
                id="quantidade_pre_fase"
                name="quantidade_pre_fase"
                type="number"
                inputmode="numeric"
                min="1"
                max="${maxPre}"
                step="1"
                value="${preAtual || 1}"
              >
              <p class="campo__dica">
                Informe quantos confrontos aconteceram antes da chave principal. Cada vencedor
                entra na lista de nomes para você colocar no confronto que quiser.
              </p>
            </div>
          ` : ''}

          ${formato === 'repescagem' ? `
            <div class="campo">
              <label class="campo__rotulo" for="quantidade_lados">Lados na chave</label>
              <input
                class="campo__controle"
                id="quantidade_lados"
                name="quantidade_lados"
                type="number"
                inputmode="numeric"
                min="${limitesRepescagem.minimo}"
                max="${limitesRepescagem.maximo}"
                step="1"
                value="${ladosAtual || limitesRepescagem.minimo}"
              >
              <p class="campo__dica">
                A repescagem desta chave aceita de ${limitesRepescagem.minimo} a
                ${limitesRepescagem.maximo} lados. As vagas que faltam são preenchidas por quem perdeu.
              </p>
            </div>
          ` : ''}

          ${formato === 'direta' ? `
            <p class="edicao__texto">
              A chave direta usa exatamente ${tamanhoChave} lados, sem pré-fase e sem repescagem.
            </p>
          ` : ''}

          <div class="formulario__acoes formulario__acoes--linha">
            <button class="botao botao--principal" type="submit" data-acao="montar-chave">
              Montar chave
            </button>
          </div>
        </form>
      </section>
    `}
  `;
}

const FASES_RESULTADO = Object.freeze(['pre', 'primeira', 'segunda', 'semifinal', 'final']);

function resultadoDoLado(confronto, ladoId, ladosPorId, mcsPorId) {
  if (!ladoId) {
    return { nome: 'Aguardando…', placar: '—', venceu: false };
  }

  const lado = ladosPorId.get(ladoId);
  const valor = confronto.placar?.[ladoId];
  const placar = confronto.wo && confronto.ausente === ladoId
    ? 'W.O.'
    : (valor == null ? '—' : String(valor));

  return {
    nome: rotuloDoLado(lado, mcsPorId) || 'Sem MC',
    placar,
    venceu: confronto.vencedor === ladoId
  };
}

function linhaResultado({ confronto, edicao, ladosPorId, mcsPorId }) {
  const [lado1 = null, lado2 = null] = confronto.lados ?? [];
  const a = resultadoDoLado(confronto, lado1, ladosPorId, mcsPorId);
  const b = resultadoDoLado(confronto, lado2, ladosPorId, mcsPorId);
  const rounds = Number(confronto.rounds ?? edicao?.rounds) === 5 ? 5 : 3;
  const twolala = ehTwolalaConfronto(
    {
      lados: confronto.lados,
      placar: confronto.placar,
      rounds,
      wo: Boolean(confronto.wo)
    },
    { woComoTwolala: Boolean(edicao?.wo_como_twolala) }
  );
  const final = confronto.fase === 'final';

  return `
    <article class="resultado ${final ? 'resultado--final' : ''}">
      <div class="resultado__topo">
        <span class="resultado__confronto">Confronto ${escaparHtml(confronto.ordem)} · ${rounds} rounds</span>
        <span class="resultado__selos">
          ${twolala ? '<span class="selo selo--neon">Twolala</span>' : ''}
          ${confronto.wo ? '<span class="selo selo--demo">W.O.</span>' : ''}
          ${confronto.vencedor ? '<span class="selo selo--verde">Decidido</span>' : ''}
        </span>
      </div>
      <div class="resultado__duelo">
        <div class="resultado__lado ${a.venceu ? 'resultado__lado--vencedor' : ''}">
          <span class="resultado__nome">${escaparHtml(a.nome)}</span>
          <span class="resultado__placar">${escaparHtml(a.placar)}</span>
        </div>
        <span class="resultado__x" aria-hidden="true">×</span>
        <div class="resultado__lado ${b.venceu ? 'resultado__lado--vencedor' : ''}">
          <span class="resultado__nome">${escaparHtml(b.nome)}</span>
          <span class="resultado__placar">${escaparHtml(b.placar)}</span>
        </div>
      </div>
      ${lado1 && lado2 && !confronto.vencedor
        ? '<p class="resultado__nota">Sem resultado.</p>'
        : ''}
    </article>
  `;
}

function resumoResultados({ edicao, confrontos = [], lados = [], mcs = [] }) {
  const mcsPorId = new Map(mcs.map((mc) => [mc.id, mc]));
  const ladosPorId = new Map(lados.map((lado) => [lado.id, lado]));
  const fases = FASES_RESULTADO.filter((fase) => (
    confrontos.some((confronto) => confronto.fase === fase)
  ));
  const final = confrontos.find(
    (confronto) => confronto.fase === 'final' && confronto.vencedor
  );
  const campeao = final
    ? resultadoDoLado(final, final.vencedor, ladosPorId, mcsPorId)
    : null;
  const viceId = final
    ? (final.lados ?? []).find((id) => id && id !== final.vencedor)
    : null;
  const vice = viceId
    ? resultadoDoLado(final, viceId, ladosPorId, mcsPorId)
    : null;

  return `
    <div class="resultados">
      ${campeao ? `
        <div class="resultados__podio">
          <div class="resultados__podio-item resultados__podio-item--campeao">
            <span class="resultados__podio-rotulo">Campeão</span>
            <strong class="resultados__podio-nome">${escaparHtml(campeao.nome)}</strong>
          </div>
          ${vice ? `
            <div class="resultados__podio-item">
              <span class="resultados__podio-rotulo">Vice-campeão</span>
              <strong class="resultados__podio-nome">${escaparHtml(vice.nome)}</strong>
            </div>
          ` : ''}
        </div>
      ` : ''}

      ${fases.map((fase) => {
        const lista = confrontos
          .filter((confronto) => confronto.fase === fase)
          .sort((a, b) => Number(a.ordem) - Number(b.ordem));

        return `
          <section class="resultados__fase ${fase === 'final' ? 'resultados__fase--final' : ''}">
            <h3 class="resultados__titulo">
              <span>${escaparHtml(rotuloFase(fase))}</span>
              <span class="chave__contagem">${lista.length}</span>
            </h3>
            <div class="resultados__lista">
              ${lista.map((confronto) => linhaResultado({
                confronto,
                edicao,
                ladosPorId,
                mcsPorId
              })).join('')}
            </div>
          </section>
        `;
      }).join('')}
    </div>
  `;
}

function passo5({
  batalha,
  edicao,
  lados = [],
  confrontos = [],
  mcs = [],
  configChave = null
}) {
  const tamanhoChave = Number(edicao.tamanho_chave);
  const formato = edicao.formato_chave;
  const ladosAtual = Number(configChave?.quantidadeLados) || lados.length;
  const anotados = confrontos.length
    ? (confrontos.some((confronto) => Array.isArray(confronto.origem))
      ? confrontos
      : anotarEstrutura(confrontos, {
        tamanhoChave,
        formatoChave: formato,
        quantidadeLados: ladosAtual || null,
        sorteioFases: Boolean(edicao.sorteio_fases)
      }))
    : [];
  const semVencedor = anotados.filter((confronto) => !confronto.vencedor);

  return `
    <section class="cartao edicao__cartao" aria-labelledby="titulo-conferencia">
      <h2 class="edicao__subtitulo" id="titulo-conferencia">Conferência dos resultados</h2>
      <p class="edicao__texto">
        Confira o resultado de cada confronto. Para corrigir algo, volte à chave.
      </p>

      ${anotados.length === 0
        ? '<p class="edicao__vazio">A chave ainda não foi montada.</p>'
        : resumoResultados({ edicao, confrontos: anotados, lados, mcs })}

      ${anotados.length === 0
        ? ''
        : (semVencedor.length === 0
          ? '<p class="nota">Todos os confrontos estão decididos.</p>'
          : `<p class="nota nota--aviso">Faltam ${semVencedor.length} resultado${semVencedor.length === 1 ? '' : 's'} para fechar a chave.</p>`)}

      <div class="formulario__acoes formulario__acoes--linha">
        <a class="botao botao--fantasma" href="${urlEdicao(batalha.id, edicao.id, 4)}">
          Voltar à chave
        </a>
        <a class="botao botao--principal" href="${urlEdicao(batalha.id, edicao.id, 6)}">
          Ir para a revisão
        </a>
      </div>
    </section>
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
  const avulsa = Boolean(edicao.avulsa);

  return `
    <form class="formulario" novalidate data-form-passo="6">
      <section class="cartao edicao__cartao" aria-labelledby="titulo-resumo-edicao">
        <h2 class="edicao__subtitulo" id="titulo-resumo-edicao">Resumo da edição</h2>
        <dl class="edicao__resumo">
          ${avulsa
            ? `<div><dt>Edição</dt><dd>${escaparHtml(rotuloEdicao(edicao))}</dd></div>`
            : `<div><dt>Número</dt><dd>${escaparHtml(edicao.numero)}</dd></div>`}
          <div><dt>Data</dt><dd>${escaparHtml(formatarDataSimples(edicao.data))}</dd></div>
          ${avulsa
            ? '<div><dt>Temporada</dt><dd>Avulsa (sem temporada)</dd></div>'
            : `<div><dt>Temporada</dt><dd>${escaparHtml(temporada?.nome ?? 'Temporada removida')}</dd></div>`}
          <div><dt>Lado</dt><dd>${escaparHtml(rotuloFormatoLado(edicao.tamanho_lado))}</dd></div>
          <div><dt>Chave</dt><dd>${escaparHtml(edicao.tamanho_chave)} · ${escaparHtml(rotuloFormatoChave(edicao.formato_chave))}</dd></div>
          <div><dt>Sorteio</dt><dd>${edicao.sorteio_fases
            ? 'Em todas as fases'
            : 'Não · vencedor pela posição'}</dd></div>
          <div><dt>Rounds</dt><dd>${escaparHtml(edicao.rounds)}</dd></div>
          <div><dt>Conta pontos</dt><dd>${edicao.conta_pontos === false
            ? (avulsa ? 'Não · fora do ranking' : 'Não')
            : (avulsa ? 'Sim · ranking anual' : 'Sim')}</dd></div>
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
            <a class="botao botao--fantasma botao--pequeno" href="${urlEdicao(batalha.id, edicao.id, 4)}">
              Voltar à chave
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
  1: 'Número ou nome avulso, data e temporada da edição.',
  2: 'Formato do lado, rounds, tamanho da chave e tipo de chaveamento.',
  3: 'Edição especial, W.O. e como os pontos extras funcionam.',
  4: 'Monte a chave e lance os resultados de cada confronto.',
  5: 'Confira os resultados de cada confronto antes de revisar.',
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

