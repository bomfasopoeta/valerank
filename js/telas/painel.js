import { obterEstado } from '../estado.js';
import { resumoPerfil } from '../ui/perfil.js';
import { layoutAuth } from './auth-layout.js';

export const telaPainel = {
  titulo: 'Painel do organizador — ValeRANK',
  render() {
    const { perfil } = obterEstado();
    const ehAdmin = perfil?.papel === 'admin';

    return layoutAuth({
      selo: ehAdmin ? 'Administrador' : 'Organizador',
      titulo: 'Painel do organizador',
      texto: ehAdmin
        ? 'Seu acesso de administrador está ativo. A criação de batalhas, temporadas e edições entra na etapa 4.'
        : 'Seu acesso de organizador está liberado. A criação de batalhas, temporadas e edições entra na etapa 4.',
      conteudo: `
        ${ehAdmin ? `
          <div class="nota nota--aviso">
            Enquanto o painel do organizador não chega, use o painel do administrador para liberar contas e revogar organizadores.
          </div>
        ` : ''}
        ${resumoPerfil(perfil)}
        <div class="formulario__acoes">
          ${ehAdmin ? '<a class="botao botao--principal botao--bloco" href="#/admin">Painel do administrador</a>' : ''}
          <a class="botao botao--fantasma botao--bloco" href="#/conta">Minha conta</a>
        </div>
      `
    });
  }
};
