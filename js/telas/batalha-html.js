import {
  rotuloDia,
  rotuloFrequencia,
  resumoChecklist,
  urlFoto
} from '../core/batalhas.js';
import { formatarData } from '../core/formato.js';
import { escaparHtml } from '../ui/componentes.js';

function itemChecklist({ ok, titulo, texto }) {
  return `
    <li class="checklist__item ${ok ? 'checklist__item--ok' : ''}">
      <span class="checklist__marca" aria-hidden="true">${ok ? '✓' : '—'}</span>
      <span class="checklist__texto">
        <strong>${escaparHtml(titulo)}</strong>
        <span>${escaparHtml(texto)}</span>
      </span>
    </li>
  `;
}

function blocoFoto(batalha, { somenteLeitura = false } = {}) {
  const foto = urlFoto(batalha.foto_path);

  return `
    <section class="cartao batalha__bloco batalha__bloco--foto" aria-labelledby="titulo-foto">
      <h2 class="batalha__subtitulo" id="titulo-foto">Foto da batalha</h2>
      ${foto
        ? `<img class="batalha__imagem" src="${escaparHtml(foto)}" alt="Foto da batalha ${escaparHtml(batalha.nome)}">`
        : `
          <div class="batalha__sem-foto">
            <span class="batalha__sem-foto-texto">Sem foto ainda</span>
            <span class="batalha__sem-foto-dica">JPG, PNG ou WebP, até 2 MB.</span>
          </div>
        `}
      ${somenteLeitura ? '' : `
        <div class="campo">
          <label class="campo__rotulo" for="foto-batalha">${foto ? 'Trocar foto' : 'Enviar foto'}</label>
          <input
            class="campo__controle campo__controle--arquivo"
            id="foto-batalha"
            name="foto-batalha"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            data-foto-batalha
          >
        </div>
        ${foto ? `
          <button class="botao botao--perigo botao--pequeno" type="button" data-acao="remover-foto">
            Remover foto
          </button>
        ` : ''}
      `}
    </section>
  `;
}

function blocoChecklist(batalha, status) {
  const checklist = resumoChecklist(status);
  const chaves = checklist.chaves.length
    ? `Chave${checklist.chaves.length > 1 ? 's' : ''} ${checklist.chaves.join(' e ')}`
    : 'Nenhuma chave completa';

  return `
    <section class="cartao batalha__bloco" aria-labelledby="titulo-checklist">
      <h2 class="batalha__subtitulo" id="titulo-checklist">Checklist</h2>
      <ul class="checklist">
        ${itemChecklist({
          ok: checklist.foto,
          titulo: 'Foto',
          texto: checklist.foto ? 'Enviada' : 'Ainda não enviada'
        })}
        ${itemChecklist({
          ok: checklist.pontos,
          titulo: 'Pontos',
          texto: checklist.pontos ? `Definidos · ${chaves}` : 'Faltam os pontos de pelo menos uma chave'
        })}
      </ul>
      <div class="batalha__atalhos">
        <a class="botao botao--fantasma botao--pequeno" href="#/batalhas/${escaparHtml(batalha.id)}/regras">
          ${checklist.pontos ? 'Ver regras de pontuação' : 'Definir pontos'}
        </a>
      </div>
    </section>
  `;
}

function blocoDados(batalha) {
  return `
    <section class="cartao batalha__bloco" aria-labelledby="titulo-dados">
      <h2 class="batalha__subtitulo" id="titulo-dados">Dados da batalha</h2>
      <dl class="batalha__dados">
        <div>
          <dt>Cidade</dt>
          <dd>${escaparHtml(batalha.cidade)}</dd>
        </div>
        <div>
          <dt>Endereço</dt>
          <dd>${escaparHtml(batalha.endereco)}</dd>
        </div>
        <div>
          <dt>Dia</dt>
          <dd>${escaparHtml(rotuloDia(batalha.dia_semana))}</dd>
        </div>
        <div>
          <dt>Frequência</dt>
          <dd>${escaparHtml(rotuloFrequencia(batalha.frequencia, batalha.frequencia_detalhe))}</dd>
        </div>
        <div>
          <dt>Criada em</dt>
          <dd>${escaparHtml(formatarData(batalha.criado_em))}</dd>
        </div>
      </dl>
      ${batalha.descricao
        ? `<p class="batalha__descricao">${escaparHtml(batalha.descricao)}</p>`
        : '<p class="batalha__vazio">Sem descrição.</p>'}
    </section>
  `;
}

export function renderizarBatalha({ batalha, status = null, perfilId = null, ehAdmin = false } = {}) {
  const ehResponsavel = ehAdmin || perfilId === batalha.responsavel_id;
  const excluida = Boolean(batalha.excluida_em);

  const situacao = excluida
    ? '<span class="selo selo--demo">Excluída</span>'
    : batalha.ativa
      ? '<span class="selo selo--verde">Ativa</span>'
      : '<span class="selo selo--demo">Desativada</span>';

  return `
    <div class="secao batalha">
      <div class="secao__interno">
        <div class="batalha__topo">
          <div>
            <span class="selo selo--neon">Batalha</span>
            <h1 class="batalha__titulo">${escaparHtml(batalha.nome)}</h1>
            <p class="batalha__texto">
              ${escaparHtml(batalha.cidade)}
              <span aria-hidden="true">·</span>
              ${escaparHtml(rotuloDia(batalha.dia_semana))}
              <span aria-hidden="true">·</span>
              ${escaparHtml(rotuloFrequencia(batalha.frequencia, batalha.frequencia_detalhe))}
            </p>
          </div>
          <div class="batalha__topo-acoes">
            ${situacao}
            <a class="botao botao--fantasma botao--pequeno" href="#/painel">Voltar ao painel</a>
          </div>
        </div>

        ${excluida ? `
          <div class="nota nota--aviso">
            Esta batalha está excluída. ${ehAdmin
              ? 'Use o botão abaixo para restaurar.'
              : 'Fale com o administrador para restaurar.'}
          </div>
        ` : ''}

        ${!excluida && !batalha.ativa ? `
          <div class="nota nota--aviso">
            Esta batalha está desativada e não aparece no site público. Os dados continuam salvos.
          </div>
        ` : ''}

        ${excluida ? '' : `
          <nav class="abas batalha__abas" aria-label="Seções da batalha">
            <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}" aria-current="page">Resumo</a>
            <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/regras">Regras</a>
            <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/temporadas">Temporadas</a>
            <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/edicoes">Edições</a>
            <a class="aba" href="#/batalhas/${escaparHtml(batalha.id)}/equipe">Equipe</a>
          </nav>
        `}

        <div class="batalha__grade">
          ${blocoFoto(batalha, { somenteLeitura: excluida })}
          ${blocoChecklist(batalha, status)}
          ${blocoDados(batalha)}
          ${excluida ? '' : `
            <section class="cartao batalha__bloco" aria-labelledby="titulo-acoes">
              <h2 class="batalha__subtitulo" id="titulo-acoes">Ações</h2>
              <div class="batalha__acoes">
                <a class="botao botao--principal" href="#/batalhas/${escaparHtml(batalha.id)}/editar">
                  Editar dados
                </a>
                <a class="botao botao--fantasma" href="#/batalhas/${escaparHtml(batalha.id)}/equipe">
                  Gerenciar equipe
                </a>
              </div>
            </section>
          `}
        </div>

        <section class="cartao batalha__perigo" aria-labelledby="titulo-perigo">
          <h2 class="batalha__subtitulo" id="titulo-perigo">Situação da batalha</h2>
          ${excluida
            ? ehAdmin
              ? `
                <p class="batalha__vazio">A batalha está excluída, mas os dados continuam salvos.</p>
                <button class="botao botao--principal botao--pequeno" type="button" data-acao="restaurar">
                  Restaurar batalha
                </button>
              `
              : '<p class="batalha__vazio">A restauração é feita pelo administrador.</p>'
            : ehResponsavel
              ? `
                <p class="batalha__vazio">
                  Excluir é uma exclusão lógica: a batalha sai do painel e do site, mas pode ser restaurada pelo administrador.
                </p>
                <button class="botao botao--perigo botao--pequeno" type="button" data-acao="excluir">
                  Excluir batalha
                </button>
              `
              : '<p class="batalha__vazio">Só a pessoa responsável ou o administrador pode excluir a batalha.</p>'}
        </section>
      </div>
    </div>
  `;
}
