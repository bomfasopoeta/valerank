import { formatarData } from '../core/formato.js';
import { normalizarTextoMc } from '../core/mc.js';
import { escaparHtml } from '../ui/componentes.js';
import { abasBatalha } from './batalha-html.js';

const TIPOS_BLOCO = [
  { valor: 'titulos', rotulo: 'Histórico de títulos' },
  { valor: 'anual', rotulo: 'Ranking anual' },
  { valor: 'temporada', rotulo: 'Ranking de temporada' },
  { valor: 'derivada', rotulo: 'Derivada (não importar)' },
  { valor: 'nao_reconhecido', rotulo: 'Não reconhecido' }
];

const METRICAS = [
  { valor: 'pontos', rotulo: 'Pontos' },
  { valor: 'twolalas', rotulo: 'Twolalas' },
  { valor: 'titulos', rotulo: 'Títulos' }
];

function opcoes(itens, valorAtual, vazio = null) {
  const lista = [];
  if (vazio !== null) {
    lista.push(`<option value="">${escaparHtml(vazio)}</option>`);
  }
  for (const item of itens) {
    lista.push(`
      <option value="${escaparHtml(item.valor)}" ${String(item.valor) === String(valorAtual) ? 'selected' : ''}>
        ${escaparHtml(item.rotulo)}
      </option>
    `);
  }
  return lista.join('');
}

function opcoesTemporadas(temporadas = [], valorAtual = '', vazio = 'Não vincular') {
  return `
    <option value="">${escaparHtml(vazio)}</option>
    ${temporadas.map((temporada) => `
      <option value="${escaparHtml(temporada.id)}" ${temporada.id === valorAtual ? 'selected' : ''}>
        ${escaparHtml(temporada.nome)}${temporada.encerrada_em ? ' (encerrada)' : ' (aberta)'}
      </option>
    `).join('')}
  `;
}

function campoNumero({ rotulo, valor, atributo, min = null, max = null, placeholder = '' }) {
  return `
    <label class="importar__campo-mini">
      <span>${escaparHtml(rotulo)}</span>
      <input
        class="campo__controle campo__controle--compacto"
        type="number"
        inputmode="numeric"
        ${min !== null ? `min="${escaparHtml(min)}"` : ''}
        ${max !== null ? `max="${escaparHtml(max)}"` : ''}
        placeholder="${escaparHtml(placeholder)}"
        ${atributo}
        value="${valor === null || valor === undefined ? '' : escaparHtml(valor)}"
      >
    </label>
  `;
}

function campoTexto({ rotulo, valor, atributo, placeholder = '', type = 'text' }) {
  return `
    <label class="importar__campo-mini">
      <span>${escaparHtml(rotulo)}</span>
      <input
        class="campo__controle campo__controle--compacto"
        type="${escaparHtml(type)}"
        ${atributo}
        placeholder="${escaparHtml(placeholder)}"
        value="${escaparHtml(valor ?? '')}"
      >
    </label>
  `;
}

export function linhaTituloHtml(item = {}) {
  const ehEvento = item.tipo === 'evento' || (!item.numero && item.nomeEvento);
  return `
    <tr data-titulo-item data-tipo-item="${ehEvento ? 'evento' : 'edicao'}">
      <td>
        <input
          class="campo__controle campo__controle--compacto importar__input-numero"
          type="number"
          inputmode="numeric"
          min="1"
          max="9999"
          data-campo-item="numero"
          aria-label="Número da edição"
          value="${item.numero ?? ''}"
        >
      </td>
      <td>
        <input
          class="campo__controle campo__controle--compacto"
          type="text"
          data-campo-item="nomeEvento"
          aria-label="Nome do evento sem número"
          placeholder="Evento sem número"
          value="${escaparHtml(item.nomeEvento ?? '')}"
        >
      </td>
      <td>
        <input
          class="campo__controle campo__controle--compacto importar__input-nomes"
          type="text"
          data-campo-item="campeoes"
          aria-label="Campeões separados por vírgula"
          placeholder="MC Alfa, MC Beta"
          value="${escaparHtml((item.campeoes ?? []).join(', '))}"
        >
      </td>
      <td>
        <input
          class="campo__controle campo__controle--compacto"
          type="text"
          data-campo-item="etiqueta"
          aria-label="Etiqueta da edição"
          placeholder="DESAFIO"
          value="${escaparHtml(item.etiqueta ?? '')}"
        >
      </td>
      <td class="importar__celula-check">
        <label class="importar__check" title="Marcação manual; a coroa não marca sozinha">
          <input type="checkbox" data-campo-item="especial" ${item.especial ? 'checked' : ''}>
          <span>Especial</span>
        </label>
      </td>
      <td class="importar__celula-check">
        <label class="importar__check">
          <input type="checkbox" data-campo-item="cancelada" ${item.cancelada ? 'checked' : ''}>
          <span>Cancelada</span>
        </label>
      </td>
      <td>
        <button class="botao botao--fantasma botao--pequeno" type="button" data-acao="remover-linha">
          Remover
        </button>
      </td>
    </tr>
  `;
}

export function linhaItemHtml(item = {}) {
  return `
    <tr data-ranking-item>
      <td>
        <input
          class="campo__controle campo__controle--compacto importar__input-numero"
          type="number"
          inputmode="numeric"
          min="1"
          max="9999"
          data-campo-item="posicao"
          aria-label="Posição"
          value="${item.posicao ?? ''}"
        >
      </td>
      <td>
        <input
          class="campo__controle campo__controle--compacto"
          type="text"
          data-campo-item="nome"
          aria-label="Nome do MC"
          value="${escaparHtml(item.nome ?? '')}"
        >
      </td>
      <td>
        <input
          class="campo__controle campo__controle--compacto importar__input-valor"
          type="number"
          inputmode="numeric"
          min="0"
          max="999999"
          data-campo-item="valor"
          aria-label="Valor"
          value="${item.valor ?? ''}"
        >
      </td>
      <td class="importar__celula-check">
        <label class="importar__check">
          <input type="checkbox" data-campo-item="posicao_derivada" ${item.posicaoDerivada ? 'checked' : ''}>
          <span>Derivada</span>
        </label>
      </td>
      <td>
        <button class="botao botao--fantasma botao--pequeno" type="button" data-acao="remover-item">
          Remover
        </button>
      </td>
    </tr>
  `;
}

export function listaRankingHtml(lista = {}) {
  const itens = Array.isArray(lista.itens) && lista.itens.length > 0
    ? lista.itens
    : [{}];

  return `
    <section class="importar__lista" data-ranking-lista>
      <div class="importar__lista-topo">
        <label class="importar__campo-mini">
          <span>Métrica</span>
          <select class="campo__controle campo__controle--compacto" data-campo-lista="metrica">
            ${opcoes(METRICAS, lista.metrica ?? 'pontos')}
          </select>
        </label>
        <label class="importar__check">
          <input type="checkbox" data-campo-lista="completa" ${lista.completa ? 'checked' : ''}>
          <span>Lista completa</span>
        </label>
        <button class="botao botao--perigo botao--pequeno" type="button" data-acao="remover-lista">
          Remover métrica
        </button>
      </div>

      <div class="tabela-rolagem">
        <table class="tabela tabela--importar">
          <thead>
            <tr>
              <th>Pos.</th>
              <th>MC</th>
              <th>Valor</th>
              <th>Posição</th>
              <th></th>
            </tr>
          </thead>
          <tbody data-itens-lista>
            ${itens.map((item) => linhaItemHtml(item)).join('')}
          </tbody>
        </table>
      </div>

      <button class="botao botao--fantasma botao--pequeno" type="button" data-acao="adicionar-item">
        Adicionar MC
      </button>
    </section>
  `;
}

function grupoRankingHtml(grupo, contexto) {
  const tipoGrupo = grupo.tipo === 'temporada' ? 'temporada' : 'anual';
  const metadados = grupo.metadados ?? {};
  const listas = Array.isArray(grupo.listas) && grupo.listas.length > 0
    ? grupo.listas
    : [];
  const encerrada = grupo.encerrada ?? contexto.encerrada ?? null;
  const temporadas = contexto.temporadas ?? [];

  return `
    <section class="importar__grupo" data-ranking-grupo data-tipo-grupo="${tipoGrupo}">
      <div class="importar__grupo-topo">
        <h3 class="importar__subtitulo">${escaparHtml(grupo.rotulo ?? (tipoGrupo === 'temporada' ? 'Temporada' : 'Anual'))}</h3>
        <span class="selo ${tipoGrupo === 'temporada' ? 'selo--neon' : 'selo--verde'}">
          ${tipoGrupo === 'temporada' ? 'Temporada' : 'Anual'}
        </span>
      </div>

      <div class="importar__campos-grupo">
        ${campoNumero({
          rotulo: 'Ano',
          valor: grupo.ano ?? '',
          atributo: 'data-campo-grupo="ano"',
          min: 1900,
          max: 2100
        })}
        ${campoTexto({
          rotulo: 'Rótulo',
          valor: grupo.rotulo ?? (tipoGrupo === 'temporada' ? 'Temporada' : 'Anual'),
          atributo: 'data-campo-grupo="rotulo"'
        })}
        ${tipoGrupo === 'temporada' ? `
          ${campoTexto({
            rotulo: 'Início',
            valor: metadados.inicioData ?? '',
            atributo: 'data-campo-grupo="inicio"',
            type: 'date'
          })}
          ${campoTexto({
            rotulo: 'Fim',
            valor: metadados.finalizacaoData ?? '',
            atributo: 'data-campo-grupo="fim"',
            type: 'date'
          })}
          <label class="importar__campo-mini">
            <span>Encerrada?</span>
            <select class="campo__controle campo__controle--compacto" data-campo-grupo="encerrada">
              <option value="" ${encerrada === null || encerrada === undefined ? 'selected' : ''}>Perguntar</option>
              <option value="true" ${encerrada === true ? 'selected' : ''}>Sim</option>
              <option value="false" ${encerrada === false ? 'selected' : ''}>Não</option>
            </select>
          </label>
          <label class="importar__campo-mini">
            <span>Temporada existente</span>
            <select class="campo__controle campo__controle--compacto" data-campo-grupo="temporada">
              ${opcoesTemporadas(temporadas, grupo.temporadaId ?? '')}
            </select>
          </label>
          <label class="importar__check importar__check--linha">
            <input type="checkbox" data-campo-grupo="criar_temporada">
            <span>Criar uma temporada encerrada com esse nome</span>
          </label>
        ` : ''}
      </div>

      <div data-listas-grupo>
        ${listas.map((lista) => listaRankingHtml(lista)).join('')}
      </div>

      <button class="botao botao--fantasma botao--pequeno" type="button" data-acao="adicionar-lista">
        Adicionar métrica
      </button>
    </section>
  `;
}

/**
 * Devolve os grupos de ranking do bloco já com os campos editáveis e sem
 * criar cópias: a revisão altera estes mesmos objetos e o envio lê daqui.
 */
export function gruposDoBloco(bloco) {
  const dados = bloco?.dados;
  if (!dados) return [];

  const preparar = (grupo, ano) => {
    if (!grupo) return grupo;
    if (grupo.ano === undefined || grupo.ano === null) grupo.ano = ano ?? null;
    if (grupo.encerrada === undefined) {
      grupo.encerrada = dados.temporadaSugerida?.encerrada ?? null;
    }
    if (grupo.temporadaId === undefined) grupo.temporadaId = '';
    if (grupo.criarTemporada === undefined) grupo.criarTemporada = false;
    grupo.listas = Array.isArray(grupo.listas) ? grupo.listas : [];
    return grupo;
  };

  if (Array.isArray(dados.anos)) {
    const grupos = [];
    for (const ano of dados.anos) {
      for (const grupo of ano.grupos ?? []) {
        grupos.push(preparar(grupo, ano.ano));
      }
    }
    return grupos;
  }

  if (Array.isArray(dados.grupos) && dados.grupos.length > 0) {
    const temporada = dados.tipo === 'temporada'
      ? dados.grupos.filter((grupo) => grupo.tipo === 'temporada')
      : [];
    const lista = temporada.length > 0 ? temporada : dados.grupos;
    return lista.map((grupo) => preparar(grupo, dados.ano));
  }

  const grupo = preparar({
    tipo: dados.tipo ?? 'temporada',
    rotulo: dados.rotulo ?? 'Temporada',
    listas: dados.listas ?? [],
    metadados: dados.metadados ?? {}
  }, dados.ano);
  dados.grupos = [grupo];
  return [grupo];
}

function blocoTitulosHtml(bloco, indice, contexto = {}) {
  const dados = bloco.dados ?? {};
  const itens = dados.itens ?? [...(dados.edicoes ?? []), ...(dados.eventos ?? [])];
  const ano = dados.anos?.[0]?.ano ?? bloco.ano ?? '';

  return `
    <div class="importar__conteudo">
      <div class="importar__campos-grupo">
        ${campoNumero({
          rotulo: 'Ano do bloco',
          valor: ano,
          atributo: 'data-campo-bloco="ano"',
          min: 1900,
          max: 2100
        })}
        <label class="importar__campo-mini">
          <span>Temporada (opcional)</span>
          <select class="campo__controle campo__controle--compacto" data-campo-bloco="temporada">
            ${opcoesTemporadas(contexto.temporadas ?? [], bloco.temporadaId ?? '')}
          </select>
        </label>
      </div>

      <p class="importar__dica">
        A coroa 👑 não marca edição especial sozinha. Marque “Especial” à mão nas edições que precisarem.
      </p>

      <div class="tabela-rolagem">
        <table class="tabela tabela--importar">
          <thead>
            <tr>
              <th>Nº</th>
              <th>Evento sem número</th>
              <th>Campeões</th>
              <th>Etiqueta</th>
              <th>Especial</th>
              <th>Cancelada</th>
              <th></th>
            </tr>
          </thead>
          <tbody data-titulos-itens>
            ${itens.map((item) => linhaTituloHtml(item)).join('')}
          </tbody>
        </table>
      </div>

      <button class="botao botao--fantasma botao--pequeno" type="button" data-acao="adicionar-titulo">
        Adicionar edição ou evento
      </button>
    </div>
  `;
}

function blocoRankingHtml(bloco, indice, contexto) {
  const grupos = gruposDoBloco(bloco);
  return `
    <div class="importar__conteudo">
      ${grupos.length === 0 ? '<p class="batalha__vazio">Nenhuma lista reconhecida neste bloco.</p>' : ''}
      <div data-grupos-ranking>
        ${grupos.map((grupo) => grupoRankingHtml({
          ...grupo,
          tipo: grupo.tipo ?? bloco.tipo,
          ano: grupo.ano ?? bloco.ano
        }, contexto)).join('')}
      </div>
      <p class="importar__dica">
        Listas completas podem substituir um pódio da mesma métrica. O valor do texto não é recalculado.
      </p>
    </div>
  `;
}

function blocoHtml(bloco, indice, contexto) {
  const importavel = ['titulos', 'anual', 'temporada'].includes(bloco.tipo);
  const dados = bloco.dados;

  return `
    <article class="cartao importar__bloco" data-bloco data-indice="${indice}">
      <div class="importar__bloco-topo">
        <label class="importar__check">
          <input type="checkbox" data-importar-bloco ${bloco.importar && importavel ? 'checked' : ''} ${importavel ? '' : 'disabled'}>
          <span>Importar este bloco</span>
        </label>
        <label class="importar__campo-mini">
          <span>Tipo</span>
          <select class="campo__controle campo__controle--compacto" data-tipo-bloco>
            ${opcoes(TIPOS_BLOCO, bloco.tipo)}
          </select>
        </label>
        <span class="importar__linhas">linhas ${bloco.inicio ?? '?'}–${bloco.fim ?? '?'}</span>
      </div>

      <h2 class="importar__titulo-bloco">${escaparHtml(bloco.titulo || 'Bloco sem título')}</h2>
      ${dados?.avisos?.length ? `
        <ul class="importar__avisos">
          ${dados.avisos.map((aviso) => `<li>${escaparHtml(aviso.mensagem)}</li>`).join('')}
        </ul>
      ` : ''}

      ${bloco.tipo === 'titulos' ? blocoTitulosHtml(bloco, indice, contexto) : ''}
      ${bloco.tipo === 'anual' || bloco.tipo === 'temporada' ? blocoRankingHtml(bloco, indice, contexto) : ''}
      ${bloco.tipo === 'derivada' || bloco.tipo === 'nao_reconhecido' ? `
        <div class="importar__fora">
          <p class="nota nota--aviso">
            Este bloco fica fora da primeira versão. O texto original é guardado e não será importado.
          </p>
          <pre class="importar__pre">${escaparHtml(bloco.textoOriginal ?? '')}</pre>
        </div>
      ` : ''}
    </article>
  `;
}

function nomesDoBloco(bloco) {
  const nomes = [];
  const dados = bloco.dados;
  if (!dados) return nomes;

  if (bloco.tipo === 'titulos') {
    for (const item of dados.itens ?? []) {
      for (const nome of item.campeoes ?? []) nomes.push(nome);
    }
    return nomes;
  }

  const grupos = gruposDoBloco(bloco);
  for (const grupo of grupos) {
    for (const lista of grupo.listas ?? []) {
      for (const item of lista.itens ?? []) {
        if (item.nome) nomes.push(item.nome);
      }
    }
  }
  return nomes;
}

function mapaNomesHtml(blocos, mcs) {
  const porChave = new Map();
  for (const bloco of blocos) {
    if (!bloco.importar) continue;
    for (const nome of nomesDoBloco(bloco)) {
      const chave = normalizarTextoMc(nome);
      if (!chave || porChave.has(chave)) continue;
      const exato = mcs.find((mc) => normalizarTextoMc(mc.nome) === chave);
      porChave.set(chave, {
        chave,
        nome,
        mcId: exato?.id ?? ''
      });
    }
  }

  const nomes = [...porChave.values()];
  if (nomes.length === 0) {
    return '<p class="batalha__vazio">Nenhum nome de MC para vincular.</p>';
  }

  return `
    <div class="importar__nomes-grid">
      ${nomes.map((nome) => `
        <label class="importar__campo-mini">
          <span>${escaparHtml(nome.nome)}</span>
          <select class="campo__controle campo__controle--compacto" data-nome-mapa data-nome-chave="${escaparHtml(nome.chave)}">
            <option value="">Criar novo MC</option>
            ${mcs.map((mc) => `
              <option value="${escaparHtml(mc.id)}" ${mc.id === nome.mcId ? 'selected' : ''}>
                ${escaparHtml(mc.nome)}
              </option>
            `).join('')}
          </select>
        </label>
      `).join('')}
    </div>
    <p class="importar__dica">
      “Criar novo” reaproveita um MC com o mesmo nome normalizado; nunca une nomes parecidos sozinho.
    </p>
  `;
}

export function renderizarRevisao({ blocos, mcs, temporadas = [], avisos = [] }) {
  const importaveis = blocos.filter((bloco) => bloco.importar).length;
  return `
    <section class="importar__revisao" aria-labelledby="titulo-revisao">
      <div class="importar__revisao-topo">
        <div>
          <span class="selo selo--neon">Revisão</span>
          <h2 class="importar__titulo" id="titulo-revisao">Confira antes de importar</h2>
          <p class="importar__texto">
            ${blocos.length} bloco${blocos.length === 1 ? '' : 's'} reconhecido${blocos.length === 1 ? '' : 's'};
            ${importaveis} marcado${importaveis === 1 ? '' : 's'} para importar.
          </p>
        </div>
        <button class="botao botao--principal" type="button" data-acao="importar-selecionados">
          Importar selecionados
        </button>
      </div>

      ${avisos.length ? `
        <div class="nota nota--aviso">
          <strong>Avisos do parser</strong>
          <ul class="importar__avisos">
            ${avisos.map((aviso) => `<li>${escaparHtml(aviso.mensagem)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}

      <div class="importar__blocos">
        ${blocos.map((bloco, indice) => blocoHtml(bloco, indice, { mcs, temporadas })).join('')}
      </div>

      <section class="cartao importar__nomes" aria-labelledby="titulo-nomes">
        <h2 class="batalha__subtitulo" id="titulo-nomes">Nomes encontrados</h2>
        <p class="importar__texto">
          Ligue cada nome a um MC existente ou deixe “Criar novo”. A importação não une nomes parecidos.
        </p>
        ${mapaNomesHtml(blocos, mcs)}
      </section>
    </section>
  `;
}

export function renderizarImportacoes(importacoes = []) {
  if (!Array.isArray(importacoes) || importacoes.length === 0) {
    return `
      <div class="estado">
        <p class="estado__titulo">Nenhuma importação ainda</p>
        <p class="estado__texto">Depois de importar, o histórico aparece aqui e pode ser desfeito.</p>
      </div>
    `;
  }

  return `
    <div class="importar__importacoes">
      ${importacoes.map((item) => {
        const resumo = item.resumo ?? {};
        const desfeita = item.status === 'desfeita';
        return `
          <article class="cartao importar__importacao ${desfeita ? 'importar__importacao--desfeita' : ''}">
            <div class="importar__importacao-topo">
              <div>
                <span class="selo ${desfeita ? 'selo--demo' : 'selo--verde'}">
                  ${desfeita ? 'Desfeita' : 'Importada'}
                </span>
                <p class="importar__importacao-data">${escaparHtml(formatarData(item.criado_em))}</p>
              </div>
              ${desfeita ? '' : `
                <button class="botao botao--perigo botao--pequeno" type="button" data-acao="desfazer-importacao" data-importacao-id="${escaparHtml(item.id)}">
                  Desfazer
                </button>
              `}
            </div>
            <p class="importar__importacao-resumo">
              ${Number(resumo.rankings) || 0} ranking(s),
              ${Number(resumo.listas) || 0} lista(s),
              ${Number(resumo.itens) || 0} item(ns),
              ${Number(resumo.titulos) || 0} título(s).
            </p>
            <p class="importar__importacao-trecho">${escaparHtml(item.texto_trecho ?? '')}</p>
          </article>
        `;
      }).join('')}
    </div>
  `;
}

export function renderizarPaginaImportar({
  batalha,
  importacoes = [],
  avisos = [],
  podeImportar = true
} = {}) {
  const listaAvisos = (Array.isArray(avisos) ? avisos : [avisos]).filter(Boolean);

  return `
    <div class="secao batalha importar" data-importar>
      <div class="secao__interno">
        <div class="batalha__topo">
          <div>
            <span class="selo selo--neon">Histórico</span>
            <h1 class="batalha__titulo">Importar histórico</h1>
            <p class="batalha__texto">
              ${escaparHtml(batalha.nome)} · cole o texto do WhatsApp e confira a interpretação antes de gravar.
            </p>
          </div>
          <div class="batalha__topo-acoes">
            <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}">
              Voltar à batalha
            </a>
          </div>
        </div>

        ${abasBatalha(batalha.id, 'importar')}

        ${listaAvisos.length ? `
          <div class="nota nota--aviso">
            ${listaAvisos.map((aviso) => `<p>${escaparHtml(aviso)}</p>`).join('')}
          </div>
        ` : ''}

        ${podeImportar ? '' : `
          <div class="nota nota--aviso">
            Só o responsável e os co-organizadores podem importar ou desfazer. Você pode analisar o texto, mas a gravação fica bloqueada.
          </div>
        `}

        <section class="cartao importar__entrada" aria-labelledby="titulo-colar">
          <h2 class="batalha__subtitulo" id="titulo-colar">Colar o texto</h2>
          <p class="importar__texto">
            Pode colar um texto único com histórico de títulos, ranking anual e ranking de temporada.
            O parser separa os blocos e sugere o tipo; você confirma ou troca na revisão.
          </p>
          <label class="campo">
            <span class="campo__rotulo">Texto copiado do WhatsApp</span>
            <textarea
              class="campo__controle campo__controle--area"
              rows="12"
              maxlength="200000"
              data-texto-importacao
              placeholder="Cole aqui o texto do histórico..."
            ></textarea>
          </label>
          <div class="importar__acoes">
            <button class="botao botao--principal" type="button" data-acao="analisar">
              Analisar texto
            </button>
            <button class="botao botao--fantasma" type="button" data-acao="limpar">
              Limpar
            </button>
          </div>
        </section>

        <div data-revisao></div>

        <section class="cartao importar__importacoes-secao" aria-labelledby="titulo-importacoes">
          <h2 class="batalha__subtitulo" id="titulo-importacoes">Importações recentes</h2>
          <p class="importar__texto">
            O histórico importado é só registro: nunca soma no ranking calculado. Desfazer desativa o que esta importação gravou.
          </p>
          <div data-importacoes>
            ${renderizarImportacoes(importacoes)}
          </div>
        </section>
      </div>
    </div>
  `;
}
