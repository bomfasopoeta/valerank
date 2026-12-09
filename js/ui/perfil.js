import { formatarData, rotuloPapel, rotuloTipoConta } from '../core/formato.js';
import { escaparHtml } from './componentes.js';

export function resumoPerfil(perfil, { mostrarPapel = true } = {}) {
  if (!perfil) return '';

  const ehMc = perfil.tipo_conta === 'mc';

  return `
    <dl class="perfil">
      <div class="perfil__linha">
        <dt class="perfil__rotulo">${ehMc ? 'Nome de MC' : 'Nome'}</dt>
        <dd class="perfil__valor">${escaparHtml(perfil.nome)}</dd>
      </div>
      <div class="perfil__linha">
        <dt class="perfil__rotulo">E-mail</dt>
        <dd class="perfil__valor">${escaparHtml(perfil.email)}</dd>
      </div>
      ${
        ehMc
          ? ''
          : `
            <div class="perfil__linha">
              <dt class="perfil__rotulo">Batalha pretendida</dt>
              <dd class="perfil__valor">${escaparHtml(perfil.batalha_pretendida || 'Não informada')}</dd>
            </div>
          `
      }
      ${
        perfil.cidade
          ? `
            <div class="perfil__linha">
              <dt class="perfil__rotulo">Cidade</dt>
              <dd class="perfil__valor">${escaparHtml(perfil.cidade)}</dd>
            </div>
          `
          : ''
      }
      ${
        mostrarPapel
          ? `
            <div class="perfil__linha">
              <dt class="perfil__rotulo">Tipo de conta</dt>
              <dd class="perfil__valor">${escaparHtml(rotuloTipoConta(perfil.tipo_conta))}</dd>
            </div>
            <div class="perfil__linha">
              <dt class="perfil__rotulo">Papel</dt>
              <dd class="perfil__valor">${escaparHtml(rotuloPapel(perfil.papel))}</dd>
            </div>
          `
          : ''
      }
      <div class="perfil__linha">
        <dt class="perfil__rotulo">Conta criada em</dt>
        <dd class="perfil__valor">${escaparHtml(formatarData(perfil.criado_em))}</dd>
      </div>
    </dl>
  `;
}
