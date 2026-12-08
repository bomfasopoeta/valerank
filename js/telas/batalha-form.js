import { mensagemErroAuth } from '../core/validacao-auth.js';
import {
  DIAS,
  FREQUENCIAS,
  LIMITES_BATALHA,
  validarBatalha,
  validarFoto
} from '../core/batalhas.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import {
  aplicarErros,
  definirCarregando,
  limparErroGeral,
  limparErros,
  mostrarErroGeral,
  valores
} from '../ui/formulario.js';

function opcoes(itens, selecionado, vazio) {
  const inicial = vazio === undefined
    ? ''
    : `<option value="">${escaparHtml(vazio)}</option>`;
  return inicial + itens.map((item) => `
    <option value="${escaparHtml(item.valor)}" ${item.valor === selecionado ? 'selected' : ''}>
      ${escaparHtml(item.rotulo)}
    </option>
  `).join('');
}

function campoTexto({ id, rotulo, valor = '', dica, maxlength, placeholder, tipo = 'text', inputmode }) {
  return `
    <div class="campo">
      <label class="campo__rotulo" for="${id}">${escaparHtml(rotulo)}</label>
      <input
        class="campo__controle"
        id="${id}"
        name="${id}"
        type="${escaparHtml(tipo)}"
        value="${escaparHtml(valor)}"
        ${inputmode ? `inputmode="${escaparHtml(inputmode)}"` : ''}
        ${placeholder ? `placeholder="${escaparHtml(placeholder)}"` : ''}
        ${Number.isInteger(maxlength) ? `maxlength="${maxlength}"` : ''}
        required
        aria-describedby="${id}-dica ${id}-erro"
      >
      ${dica ? `<p class="campo__dica" id="${id}-dica">${escaparHtml(dica)}</p>` : ''}
      <p class="campo__erro" id="${id}-erro" data-erro="${id}" hidden></p>
    </div>
  `;
}

export function renderizarFormularioBatalha({
  modo = 'nova',
  valores: dados = {},
  voltarHref = '#/painel',
  voltarRotulo = 'Voltar ao painel',
  cancelarHref = '#/painel'
} = {}) {
  const criando = modo === 'nova';
  const frequencia = dados.frequencia ?? '';
  const detalheVisivel = frequencia === 'outra';

  return `
    <div class="secao batalha-form">
      <div class="secao__interno">
        <div class="batalha-form__topo">
          <div>
            <span class="selo selo--neon">${criando ? 'Nova batalha' : 'Editar batalha'}</span>
            <h1 class="batalha-form__titulo">${criando ? 'Criar batalha' : 'Editar batalha'}</h1>
            <p class="batalha-form__texto">
              ${criando
                ? 'Preencha os dados da batalha. A foto é opcional agora e pode ser enviada depois.'
                : 'Atualize os dados da batalha. A foto é trocada na página da batalha.'}
            </p>
          </div>
          <a class="botao botao--fantasma botao--pequeno" href="${escaparHtml(voltarHref)}">${escaparHtml(voltarRotulo)}</a>
        </div>

        <form class="formulario cartao batalha-form__cartao" novalidate data-form-batalha>
          <div class="formulario__grade">
            ${campoTexto({
              id: 'nome',
              rotulo: 'Nome da batalha',
              valor: dados.nome ?? '',
              dica: 'De 2 a 80 caracteres.',
              maxlength: LIMITES_BATALHA.nomeMax
            })}

            ${campoTexto({
              id: 'cidade',
              rotulo: 'Cidade',
              valor: dados.cidade ?? '',
              dica: 'Cidade onde a batalha acontece.',
              maxlength: LIMITES_BATALHA.cidadeMax
            })}

            ${campoTexto({
              id: 'endereco',
              rotulo: 'Endereço',
              valor: dados.endereco ?? '',
              dica: 'Rua, número e ponto de referência, se precisar.',
              maxlength: LIMITES_BATALHA.enderecoMax
            })}

            <div class="campo">
              <label class="campo__rotulo" for="dia_semana">Dia da semana</label>
              <select class="campo__controle" id="dia_semana" name="dia_semana">
                <option value="">Sem dia fixo</option>
                ${DIAS.map((dia) => `
                  <option value="${escaparHtml(dia.valor)}" ${dia.valor === dados.dia_semana ? 'selected' : ''}>
                    ${escaparHtml(dia.rotulo)}
                  </option>
                `).join('')}
              </select>
              <p class="campo__dica">Escolha o dia ou deixe “Sem dia fixo”.</p>
              <p class="campo__erro" data-erro="dia_semana" hidden></p>
            </div>

            <div class="campo">
              <label class="campo__rotulo" for="frequencia">Frequência</label>
              <select class="campo__controle" id="frequencia" name="frequencia" required>
                ${opcoes(FREQUENCIAS, frequencia, 'Escolha a frequência')}
              </select>
              <p class="campo__erro" data-erro="frequencia" hidden></p>
            </div>

            <div class="campo" data-campo-detalhe ${detalheVisivel ? '' : 'hidden'}>
              <label class="campo__rotulo" for="frequencia_detalhe">Explique a frequência</label>
              <input
                class="campo__controle"
                id="frequencia_detalhe"
                name="frequencia_detalhe"
                type="text"
                value="${escaparHtml(dados.frequencia_detalhe ?? '')}"
                maxlength="${LIMITES_BATALHA.frequenciaDetalheMax}"
                ${detalheVisivel ? 'required' : ''}
                aria-describedby="frequencia_detalhe-dica frequencia_detalhe-erro"
              >
              <p class="campo__dica" id="frequencia_detalhe-dica">Ex.: “Todo primeiro sábado do mês”.</p>
              <p class="campo__erro" id="frequencia_detalhe-erro" data-erro="frequencia_detalhe" hidden></p>
            </div>

            <div class="campo campo--largo">
              <label class="campo__rotulo" for="descricao">Descrição (opcional)</label>
              <textarea
                class="campo__controle campo__controle--area"
                id="descricao"
                name="descricao"
                maxlength="${LIMITES_BATALHA.descricaoMax}"
                rows="4"
                placeholder="Conte um pouco sobre a batalha, o formato ou a história."
                aria-describedby="descricao-dica descricao-erro"
              >${escaparHtml(dados.descricao ?? '')}</textarea>
              <p class="campo__dica" id="descricao-dica">Até 500 caracteres.</p>
              <p class="campo__erro" id="descricao-erro" data-erro="descricao" hidden></p>
            </div>

            ${criando ? `
              <div class="campo campo--largo">
                <label class="campo__rotulo" for="foto">Foto da batalha (opcional)</label>
                <input
                  class="campo__controle campo__controle--arquivo"
                  id="foto"
                  name="foto"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-describedby="foto-dica foto-erro"
                  data-foto
                >
                <p class="campo__dica" id="foto-dica">JPG, PNG ou WebP, até 2 MB.</p>
                <p class="campo__erro" id="foto-erro" data-erro="foto" hidden></p>
                <div class="foto-previa" data-foto-previa hidden>
                  <img class="foto-previa__imagem" alt="Prévia da foto escolhida" data-foto-img>
                  <button class="botao botao--texto botao--pequeno" type="button" data-acao="remover-foto">
                    Remover foto
                  </button>
                </div>
              </div>
            ` : ''}
          </div>

          <p class="formulario__erro" data-erro-geral hidden></p>

          <div class="formulario__acoes formulario__acoes--linha">
            <button class="botao botao--principal" type="submit" data-acao="salvar">
              ${criando ? 'Criar batalha' : 'Salvar alterações'}
            </button>
            <a class="botao botao--fantasma" href="${escaparHtml(cancelarHref)}">Cancelar</a>
          </div>
        </form>
      </div>
    </div>
  `;
}

function atualizarDetalhe(form) {
  const frequencia = form.querySelector('[name="frequencia"]');
  const campoDetalhe = form.querySelector('[data-campo-detalhe]');
  const detalhe = form.querySelector('[name="frequencia_detalhe"]');
  if (!frequencia || !campoDetalhe || !detalhe) return;

  const mostrar = frequencia.value === 'outra';
  campoDetalhe.hidden = !mostrar;
  detalhe.required = mostrar;
  if (!mostrar) detalhe.value = '';
}

function ligarFoto(form, input) {
  if (!input) return;
  const previa = form.querySelector('[data-foto-previa]');
  const imagem = form.querySelector('[data-foto-img]');
  const remover = form.querySelector('[data-acao="remover-foto"]');
  const erro = form.querySelector('[data-erro="foto"]');
  let url = null;

  const limpar = () => {
    if (url) URL.revokeObjectURL(url);
    url = null;
    if (previa) previa.hidden = true;
    if (imagem) imagem.removeAttribute('src');
  };

  input.addEventListener('change', () => {
    limpar();
    if (erro) {
      erro.textContent = '';
      erro.hidden = true;
    }
    const arquivo = input.files?.[0];
    if (!arquivo) return;

    const mensagem = validarFoto(arquivo);
    if (mensagem) {
      if (erro) {
        erro.textContent = mensagem;
        erro.hidden = false;
      }
      input.value = '';
      return;
    }

    url = URL.createObjectURL(arquivo);
    if (imagem) imagem.src = url;
    if (previa) previa.hidden = false;
  });

  remover?.addEventListener('click', () => {
    input.value = '';
    limpar();
    input.focus();
  });
}

export function ligarFormularioBatalha(container, { aoSalvar } = {}) {
  const form = container.querySelector('[data-form-batalha]');
  if (!form) return;

  const frequencia = form.querySelector('[name="frequencia"]');
  const foto = form.querySelector('[data-foto]');
  const botao = form.querySelector('[data-acao="salvar"]');

  frequencia?.addEventListener('change', () => atualizarDetalhe(form));
  ligarFoto(form, foto);

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparErros(form);
    limparErroGeral(form);

    const dados = valores(form);
    const erros = validarBatalha(dados);
    const arquivo = foto?.files?.[0] ?? null;

    if (arquivo) {
      const erroFoto = validarFoto(arquivo);
      if (erroFoto) erros.foto = erroFoto;
    }

    if (Object.keys(erros).length) {
      aplicarErros(form, erros);
      return;
    }

    definirCarregando(botao, true, 'Salvando…');

    try {
      await aoSalvar({ valores: dados, arquivo });
    } catch (erro) {
      console.error('[ValeRANK] Falha ao salvar a batalha.', erro);
      const mensagem = mensagemErroAuth(erro);
      mostrarErroGeral(form, mensagem);
      toast(mensagem, 'erro');
      definirCarregando(botao, false);
    }
  });
}
