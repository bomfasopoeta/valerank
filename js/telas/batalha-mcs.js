import {
  rotuloTipoAjuste,
  textoValorAjuste,
  validarAjuste
} from '../core/ajustes.js';
import { mensagemErroAuth } from '../core/validacao-auth.js';
import { mensagensDaUniaoMc, normalizarTextoMc } from '../core/mc.js';
import { carregarBatalhaComStatus } from '../dados/batalha.js';
import {
  criarAjusteMc,
  desvincularMcDaBatalha,
  editarAjusteMc,
  excluirAjusteMc,
  listarAjustesMcDaBatalha,
  listarMcsDaBatalha,
  unirMcsDaBatalha
} from '../dados/mc.js';
import { obterEstado } from '../estado.js';
import { recarregarRota } from '../router.js';
import { supabase } from '../supabase.js';
import { escaparHtml, toast } from '../ui/componentes.js';
import { confirmar } from '../ui/dialogo.js';
import { definirCarregando } from '../ui/formulario.js';
import { renderizarFilaMc } from './mc-html.js';

function telaErro(erro) {
  return `
    <div class="secao batalha">
      <div class="secao__interno">
        <div class="estado estado--erro" role="alert">
          <p class="estado__titulo">Não foi possível abrir os pedidos de MC</p>
          <p class="estado__texto">${escaparHtml(mensagemErroAuth(erro))}</p>
          <a class="botao botao--fantasma" href="#/painel">Voltar ao painel</a>
        </div>
      </div>
    </div>
  `;
}

export const telaBatalhaMcs = {
  titulo: 'MCs da batalha — ValeRANK',
  async render({ params }) {
    const [resultado, fila, equipe, listaMcs, ajustesResp, temporadasResp] = await Promise.all([
      carregarBatalhaComStatus(params.id),
      supabase.rpc('listar_reivindicacoes_batalha', { p_batalha_id: params.id }),
      supabase.rpc('equipe_batalha', { p_batalha_id: params.id }),
      listarMcsDaBatalha(params.id),
      listarAjustesMcDaBatalha(params.id),
      supabase
        .from('temporadas')
        .select('id, nome, encerrada_em, criado_em')
        .eq('batalha_id', params.id)
        .order('criado_em', { ascending: false })
    ]);

    if (resultado.erro) return telaErro(resultado.erro);

    const { perfil } = obterEstado();
    const reivindicacoes = fila.error ? [] : (fila.data ?? []);

    // Com pedidos, o próprio RPC diz quem decide. Na fila vazia, a equipe
    // resolve para o co-organizador não ver o aviso de "só acompanha".
    const meuPapel = equipe.error
      ? (perfil?.id === resultado.batalha.responsavel_id ? 'responsavel' : null)
      : (equipe.data ?? []).find((membro) => membro.usuario_id === perfil?.id)?.papel ?? null;
    const podeDecidir = reivindicacoes.length > 0
      ? reivindicacoes[0].pode_decidir === true
      : meuPapel === 'responsavel' || meuPapel === 'coorganizador';

    if (fila.error) {
      console.error('[ValeRANK] Falha ao carregar os pedidos de vínculo.', fila.error);
    }

    let mcs = [];
    let erroLista = null;

    if (listaMcs.error) {
      if (listaMcs.error.code === 'PGRST202') {
        // Compatibilidade durante a atualização: sem o SQL 12 a aba continua
        // abrindo com a fila de pedidos e mostra o aviso no lugar da lista.
        erroLista = 'O gerenciamento de MCs ainda não está ativo no banco. Rode sql/12_aba_mcs.sql no SQL Editor.';
      } else {
        console.error('[ValeRANK] Falha ao carregar os MCs da batalha.', listaMcs.error);
        erroLista = mensagemErroAuth(listaMcs.error);
      }
    } else {
      mcs = listaMcs.data ?? [];
    }

    let ajustes = [];
    let erroAjustes = null;
    if (ajustesResp.error) {
      if (ajustesResp.error.code === 'PGRST202') {
        erroAjustes = 'Os ajustes manuais ainda não estão ativos no banco. Rode sql/13_ajustes_mc.sql no SQL Editor.';
      } else {
        console.error('[ValeRANK] Falha ao carregar os ajustes manuais.', ajustesResp.error);
        erroAjustes = mensagemErroAuth(ajustesResp.error);
      }
    } else {
      ajustes = ajustesResp.data ?? [];
    }

    if (temporadasResp.error) {
      console.error('[ValeRANK] Falha ao carregar as temporadas da batalha.', temporadasResp.error);
    }
    const temporadas = temporadasResp.error ? [] : (temporadasResp.data ?? []);
    const erroTemporadas = temporadasResp.error
      ? mensagemErroAuth(temporadasResp.error)
      : null;

    const podeGerenciar = mcs.length > 0
      ? mcs[0].pode_gerenciar === true
      : ajustes.length > 0
        ? ajustes[0].pode_gerenciar === true
        : podeDecidir;

    return renderizarFilaMc({
      batalha: resultado.batalha,
      reivindicacoes,
      mcs,
      ajustes,
      temporadas,
      podeDecidir,
      podeGerenciar,
      erroFila: fila.error ? mensagemErroAuth(fila.error) : null,
      erroLista,
      erroAjustes,
      erroTemporadas
    });
  },
  montar(container) {
    const raiz = container.querySelector('[data-fila-mc]');
    if (!raiz) return;

    // Busca local: a lista inteira já está na tela.
    const busca = raiz.querySelector('[data-busca-mcs-lista]');
    if (busca) {
      const itens = [...raiz.querySelectorAll('[data-mc-item]')];
      const vazio = raiz.querySelector('[data-lista-mcs-vazia]');

      const aplicarBusca = () => {
        const termo = normalizarTextoMc(busca.value);
        let visiveis = 0;

        for (const item of itens) {
          const texto = normalizarTextoMc(item.dataset.busca ?? '');
          const mostrar = !termo || texto.includes(termo);
          item.hidden = !mostrar;
          if (mostrar) visiveis += 1;
        }

        if (vazio) vazio.hidden = visiveis > 0;
      };

      busca.addEventListener('input', aplicarBusca);
    }

    raiz.addEventListener('click', async (evento) => {
      const desvincular = evento.target.closest('[data-desvincular]');
      if (!desvincular) return;

      const id = desvincular.dataset.desvincular;
      const nome = desvincular.dataset.nome || 'este nome';
      const conta = desvincular.dataset.conta || 'esta conta';
      if (!id) return;

      const ok = await confirmar({
        titulo: 'Desvincular a conta?',
        texto: `O nome “${nome}” deixa de estar ligado à conta ${conta}. O histórico de pedidos é mantido e o nome continua na batalha.`,
        rotuloConfirmar: 'Desvincular',
        perigoso: true
      });
      if (!ok) return;

      desvincular.disabled = true;

      try {
        const { error } = await desvincularMcDaBatalha(id);
        if (error) throw error;

        toast('Conta desvinculada.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao desvincular a conta do MC.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        desvincular.disabled = false;
      }
    });

    const formUnir = raiz.querySelector('[data-form="unir-mcs"]');
    formUnir?.addEventListener('submit', async (evento) => {
      evento.preventDefault();

      const erroEl = formUnir.querySelector('[data-erro="unir"]');
      if (erroEl) erroEl.textContent = '';

      const principalId = formUnir.elements.principal?.value ?? '';
      const duplicadoId = formUnir.elements.duplicado?.value ?? '';

      if (!principalId || !duplicadoId) {
        if (erroEl) erroEl.textContent = 'Escolha os dois nomes.';
        return;
      }

      if (principalId === duplicadoId) {
        if (erroEl) erroEl.textContent = 'Escolha dois nomes diferentes para unir.';
        return;
      }

      const principalNome = formUnir.elements.principal.selectedOptions?.[0]?.dataset?.nome?.trim()
        || formUnir.elements.principal.selectedOptions?.[0]?.textContent?.trim()
        || 'nome principal';
      const duplicadoNome = formUnir.elements.duplicado.selectedOptions?.[0]?.dataset?.nome?.trim()
        || formUnir.elements.duplicado.selectedOptions?.[0]?.textContent?.trim()
        || 'nome duplicado';

      const ok = await confirmar({
        titulo: 'Unir os nomes?',
        texto: `“${principalNome}” fica e “${duplicadoNome}” some. As participações, apelidos, ajustes manuais e pedidos do nome que some passam para o que fica. Não dá para desfazer por aqui.`,
        rotuloConfirmar: 'Unir nomes',
        perigoso: true
      });
      if (!ok) return;

      const botao = formUnir.querySelector('button[type="submit"]');
      if (botao) botao.disabled = true;

      try {
        const { data, error } = await unirMcsDaBatalha(principalId, duplicadoId);
        if (error) throw error;

        for (const mensagem of mensagensDaUniaoMc(data ?? {})) {
          toast(mensagem.texto, mensagem.tipo);
        }
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao unir os nomes.', erro);
        const mensagem = mensagemErroAuth(erro);
        if (erroEl) erroEl.textContent = mensagem;
        toast(mensagem, 'erro');
        if (botao) botao.disabled = false;
      }
    });

    raiz.addEventListener('click', async (evento) => {
      const aprovar = evento.target.closest('[data-fila-aprovar]');
      const recusar = evento.target.closest('[data-fila-recusar]');
      const alvo = aprovar || recusar;
      if (!alvo) return;

      const id = aprovar ? aprovar.dataset.filaAprovar : recusar.dataset.filaRecusar;
      const nome = alvo.dataset.nome || 'este nome';
      const conta = alvo.dataset.conta || 'esta conta';
      if (!id) return;

      const ok = await confirmar({
        titulo: aprovar ? 'Aprovar o vínculo?' : 'Recusar o pedido?',
        texto: aprovar
          ? `O nome “${nome}” passa a ficar ligado à conta de ${conta} nesta batalha.`
          : `O pedido da conta de ${conta} para o nome “${nome}” será recusado.`,
        rotuloConfirmar: aprovar ? 'Aprovar vínculo' : 'Recusar',
        perigoso: !aprovar
      });
      if (!ok) return;

      alvo.disabled = true;

      try {
        const rpc = aprovar ? 'aprovar_vinculo_mc' : 'recusar_vinculo_mc';
        const { error } = await supabase.rpc(rpc, {
          p_reivindicacao_id: id,
          ...(aprovar ? {} : { p_motivo: null })
        });
        if (error) throw error;

        toast(aprovar ? 'Vínculo aprovado.' : 'Pedido recusado.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao decidir o pedido de vínculo.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        alvo.disabled = false;
      }
    });

    const formAjuste = raiz.querySelector('[data-form="ajuste-mc"]');
    const campoAjuste = (nome) => formAjuste?.querySelector(`[name="${nome}"]`) ?? null;

    const limparErroAjuste = (nome) => {
      const alvo = formAjuste?.querySelector(`[data-erro="${nome}"]`);
      if (!alvo) return;
      alvo.textContent = '';
      alvo.hidden = true;
    };

    const limparErrosAjuste = () => {
      ['ajuste', 'ajuste-tipo', 'ajuste-valor', 'ajuste-motivo'].forEach(limparErroAjuste);
    };

    const mostrarErroAjuste = (nome, mensagem) => {
      const alvo = formAjuste?.querySelector(`[data-erro="${nome}"]`);
      if (!alvo) return;
      alvo.textContent = mensagem;
      alvo.hidden = false;
    };

    const resetarFormAjuste = () => {
      if (!formAjuste) return;
      formAjuste.reset();
      const id = campoAjuste('ajuste_id');
      if (id) id.value = '';
      const temporada = campoAjuste('temporada');
      if (temporada) temporada.disabled = false;
      const mc = campoAjuste('mc');
      if (mc) mc.disabled = false;
      const titulo = raiz.querySelector('[data-titulo-form-ajuste]');
      if (titulo) titulo.textContent = 'Novo ajuste manual';
      const salvar = formAjuste.querySelector('[data-acao="salvar-ajuste"]');
      if (salvar) {
        salvar.textContent = 'Lançar ajuste';
        salvar.disabled = false;
        salvar.removeAttribute('aria-busy');
        delete salvar.dataset.textoOriginal;
      }
      const cancelar = formAjuste.querySelector('[data-cancelar-edicao-ajuste]');
      if (cancelar) cancelar.hidden = true;
      limparErrosAjuste();
    };

    raiz.addEventListener('click', async (evento) => {
      const editar = evento.target.closest('[data-editar-ajuste]');
      if (editar) {
        if (!formAjuste) return;
        resetarFormAjuste();

        const temporada = campoAjuste('temporada');
        const mc = campoAjuste('mc');
        const tipo = campoAjuste('tipo');
        const valor = campoAjuste('valor');
        const motivo = campoAjuste('motivo');
        const idCampo = campoAjuste('ajuste_id');

        if (idCampo) idCampo.value = editar.dataset.editarAjuste || '';
        if (temporada) {
          temporada.value = editar.dataset.temporadaId || '';
          temporada.disabled = true;
        }
        if (mc) {
          mc.value = editar.dataset.mcId || '';
          mc.disabled = true;
        }
        if (tipo) tipo.value = editar.dataset.tipo || 'bonus';
        if (valor) valor.value = editar.dataset.valor || '';
        if (motivo) motivo.value = editar.dataset.motivo || '';

        const titulo = raiz.querySelector('[data-titulo-form-ajuste]');
        if (titulo) titulo.textContent = 'Editar ajuste manual';
        const salvar = formAjuste.querySelector('[data-acao="salvar-ajuste"]');
        if (salvar) salvar.textContent = 'Salvar alterações';
        const cancelar = formAjuste.querySelector('[data-cancelar-edicao-ajuste]');
        if (cancelar) cancelar.hidden = false;

        formAjuste.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        valor?.focus();
        return;
      }

      const cancelarEdicao = evento.target.closest('[data-cancelar-edicao-ajuste]');
      if (cancelarEdicao) {
        resetarFormAjuste();
        return;
      }

      const excluir = evento.target.closest('[data-excluir-ajuste]');
      if (!excluir) return;

      const id = excluir.dataset.excluirAjuste;
      if (!id) return;

      const nome = excluir.dataset.mcNome || 'MC';
      const tipo = excluir.dataset.tipo || '';
      const valor = excluir.dataset.valor || '';
      const textoValor = textoValorAjuste({ tipo, valor: Number(valor) });

      const ok = await confirmar({
        titulo: 'Excluir o ajuste manual?',
        texto: `O ajuste de ${nome} (${rotuloTipoAjuste(tipo)} ${textoValor}) deixa de entrar no ranking e no detalhe do MC. O registro antigo fica na auditoria.`,
        rotuloConfirmar: 'Excluir ajuste',
        perigoso: true
      });
      if (!ok) return;

      excluir.disabled = true;

      try {
        const { error } = await excluirAjusteMc(id);
        if (error) throw error;

        toast('Ajuste excluído.', 'sucesso');
        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao excluir o ajuste manual.', erro);
        toast(mensagemErroAuth(erro), 'erro');
        excluir.disabled = false;
      }
    });

    formAjuste?.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      limparErrosAjuste();

      const id = campoAjuste('ajuste_id')?.value?.trim() ?? '';
      const temporadaId = campoAjuste('temporada')?.value ?? '';
      const mcId = campoAjuste('mc')?.value ?? '';
      const tipo = campoAjuste('tipo')?.value ?? '';
      const valor = campoAjuste('valor')?.value ?? '';
      const motivo = campoAjuste('motivo')?.value ?? '';

      if (!id && (!temporadaId || !mcId)) {
        mostrarErroAjuste('ajuste', 'Escolha a temporada e o MC.');
        return;
      }

      const { valido, erros, dados } = validarAjuste({ tipo, valor, motivo });
      if (!valido) {
        const mapa = { tipo: 'ajuste-tipo', valor: 'ajuste-valor', motivo: 'ajuste-motivo' };
        for (const [campo, mensagem] of Object.entries(erros)) {
          mostrarErroAjuste(mapa[campo], mensagem);
        }
        const primeiro = ['ajuste-tipo', 'ajuste-valor', 'ajuste-motivo']
          .find((nome) => {
            const alvo = formAjuste.querySelector(`[data-erro="${nome}"]`);
            return alvo && !alvo.hidden;
          });
        if (primeiro === 'ajuste-tipo') campoAjuste('tipo')?.focus();
        if (primeiro === 'ajuste-valor') campoAjuste('valor')?.focus();
        if (primeiro === 'ajuste-motivo') campoAjuste('motivo')?.focus();
        return;
      }

      const botao = formAjuste.querySelector('[data-acao="salvar-ajuste"]');
      definirCarregando(botao, true, id ? 'Salvando…' : 'Lançando…');

      try {
        if (id) {
          const { error } = await editarAjusteMc({
            ajusteId: id,
            tipo: dados.tipo,
            valor: dados.valor,
            motivo: dados.motivo
          });
          if (error) throw error;

          toast('Ajuste atualizado.', 'sucesso');
        } else {
          const { error } = await criarAjusteMc({
            temporadaId,
            mcId,
            tipo: dados.tipo,
            valor: dados.valor,
            motivo: dados.motivo
          });
          if (error) throw error;

          toast('Ajuste lançado.', 'sucesso');
        }

        await recarregarRota();
      } catch (erro) {
        console.error('[ValeRANK] Falha ao salvar o ajuste manual.', erro);
        const mensagem = mensagemErroAuth(erro);
        mostrarErroAjuste('ajuste', mensagem);
        toast(mensagem, 'erro');
        definirCarregando(botao, false);
      }
    });
  }
};
