// Funções puras dos ajustes manuais (bônus e punição) por temporada e MC.
// Sem DOM e sem rede, para testar no Node.
//
// Regras aplicadas nesta etapa (15/12/2026):
//   - bônus soma e punição subtrai;
//   - valor inteiro de 1 a 999;
//   - motivo obrigatório, de 2 a 300 caracteres, só visível para a equipe;
//   - o ajuste só é lançado, editado ou excluído com a temporada aberta.

export const TIPOS_AJUSTE = Object.freeze([
  { valor: 'bonus', rotulo: 'Bônus' },
  { valor: 'punicao', rotulo: 'Punição' }
]);

export const LIMITES_AJUSTE = Object.freeze({
  valorMin: 1,
  valorMax: 999,
  motivoMin: 2,
  motivoMax: 300
});

const ROTULOS_TIPO = Object.freeze({
  bonus: 'Bônus',
  punicao: 'Punição'
});

export function rotuloTipoAjuste(tipo) {
  return ROTULOS_TIPO[tipo] ?? 'Ajuste';
}

/**
 * Normaliza o motivo: texto puro, sem espaços repetidos e sem espaços nas pontas.
 */
export function normalizarMotivoAjuste(valor) {
  return String(valor ?? '').trim().replace(/\s+/g, ' ');
}

/**
 * Efeito do ajuste nos pontos do MC: +valor para bônus e -valor para punição.
 * Valores inválidos viram 0 e não entram no cálculo.
 */
export function efeitoDoAjuste(ajuste = {}) {
  const valor = Number(ajuste?.valor);
  const valido = Number.isInteger(valor)
    && valor >= LIMITES_AJUSTE.valorMin
    && valor <= LIMITES_AJUSTE.valorMax;
  if (!valido) return 0;

  if (ajuste?.tipo === 'bonus') return valor;
  if (ajuste?.tipo === 'punicao') return -valor;
  return 0;
}

export function textoValorAjuste(ajuste = {}) {
  const efeito = efeitoDoAjuste(ajuste);
  return efeito > 0 ? `+${efeito}` : String(efeito);
}

/**
 * Valida os campos de um ajuste manual e devolve os erros por campo e os
 * dados normalizados prontos para enviar ao banco.
 */
export function validarAjuste({ tipo, valor, motivo } = {}) {
  const erros = {};
  const tipoLimpo = String(tipo ?? '').trim();
  const valorTexto = String(valor ?? '').trim();
  const motivoLimpo = normalizarMotivoAjuste(motivo);

  if (!TIPOS_AJUSTE.some((item) => item.valor === tipoLimpo)) {
    erros.tipo = 'Escolha se o ajuste é bônus ou punição.';
  }

  const numero = /^\d+$/.test(valorTexto) ? Number(valorTexto) : NaN;
  const valorValido = Number.isInteger(numero)
    && numero >= LIMITES_AJUSTE.valorMin
    && numero <= LIMITES_AJUSTE.valorMax;

  if (!valorValido) {
    erros.valor = `Informe um valor inteiro entre ${LIMITES_AJUSTE.valorMin} e ${LIMITES_AJUSTE.valorMax}.`;
  }

  if (
    motivoLimpo.length < LIMITES_AJUSTE.motivoMin
    || motivoLimpo.length > LIMITES_AJUSTE.motivoMax
  ) {
    erros.motivo = `Informe o motivo com ${LIMITES_AJUSTE.motivoMin} a ${LIMITES_AJUSTE.motivoMax} caracteres.`;
  }

  return {
    valido: Object.keys(erros).length === 0,
    erros,
    dados: {
      tipo: tipoLimpo,
      valor: valorValido ? numero : null,
      motivo: motivoLimpo
    }
  };
}

/**
 * Um ajuste de temporada encerrada não pode ser alterado nem excluído; a
 * temporada precisa ser reaberta antes.
 */
export function ajustePodeSerCorrigido(ajuste = {}, podeGerenciar = false) {
  return Boolean(podeGerenciar) && !ajuste?.temporada_encerrada_em;
}
