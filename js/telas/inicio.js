import { navegar } from '../router.js';

const DEMO = [
  { pos: '1º', mc: 'Alfa', pontos: 18, twolalas: 2 },
  { pos: '2º', mc: 'Gabi', pontos: 15, twolalas: 3 },
  { pos: '3º', mc: 'Joca', pontos: 12, twolalas: 2 },
  { pos: '4º', mc: 'Heitor', pontos: 7, twolalas: 1 },
  { pos: '4º', mc: 'Cauã', pontos: 7, twolalas: 1 }
];

function linhasDemo() {
  return DEMO.map((linha) => `
    <tr>
      <td class="pos">${linha.pos}</td>
      <td class="mc">${linha.mc}</td>
      <td class="num destaque">${linha.pontos}</td>
      <td class="num oculto-360">${linha.twolalas}</td>
    </tr>
  `).join('');
}

export const telaInicio = {
  titulo: 'ValeRANK — ranking de batalhas de rima',
  render() {
    return `
      <section class="secao secao--hero">
        <div class="secao__interno hero">
          <div class="hero__texto">
            <p class="hero__selo">Ranking de batalhas de rima</p>
            <h1 class="hero__titulo">
              O ranking da sua batalha,
              <span class="gradiente">calculado sozinho.</span>
            </h1>
            <p class="hero__descricao">
              Registre os confrontos de cada edição e deixe o ValeRANK somar pontos,
              twolalas e títulos. Sem planilha, sem conferência no WhatsApp e sem
              ranking desatualizado.
            </p>

            <form class="hero__busca" role="search" data-form="busca">
              <label class="sr-only" for="busca-inicial">Buscar batalha por nome ou cidade</label>
              <div class="busca">
                <input
                  class="busca__campo"
                  id="busca-inicial"
                  name="q"
                  type="search"
                  placeholder="Nome da batalha ou cidade"
                  autocomplete="off"
                  enterkeyhint="search"
                  maxlength="80"
                >
                <button class="botao botao--principal" type="submit">Buscar</button>
              </div>
              <p class="hero__nota">Busca sem acentos. Você pode entrar como público, sem cadastro.</p>
            </form>

            <div class="hero__acoes">
              <button class="botao botao--fantasma" type="button" data-acao="publico">
                Entrar como público
              </button>
              <button class="botao botao--texto" type="button" data-acao="cadastro">
                Criar conta de organizador
              </button>
            </div>
          </div>

          <div class="hero__visual">
            <div class="hero__brilho" aria-hidden="true"></div>
            <div class="cartao cartao--vidro previa" aria-label="Exemplo de ranking">
              <div class="previa__topo">
                <div>
                  <p class="previa__titulo">Batalha do Vale</p>
                  <p class="previa__sub">1ª Temporada 2026 · Ranking</p>
                </div>
                <span class="selo selo--demo">Exemplo</span>
              </div>

              <div class="previa__tabela-wrap">
                <table class="tabela tabela--previa">
                  <thead>
                    <tr>
                      <th scope="col">Pos.</th>
                      <th scope="col">MC</th>
                      <th scope="col" class="num">Pts</th>
                      <th scope="col" class="num oculto-360">2x0</th>
                    </tr>
                  </thead>
                  <tbody>${linhasDemo()}</tbody>
                </table>
              </div>

              <div class="previa__rodape">
                <span><strong>1º</strong> Alfa · 18 pts</span>
                <span>Dados fictícios</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div class="faixa">
        <div class="secao__interno faixa__interno">
          <span class="faixa__item"><span class="faixa__ponto"></span> Pontos e twolalas automáticos</span>
          <span class="faixa__item"><span class="faixa__ponto"></span> Chaveamento com pré-fase</span>
          <span class="faixa__item"><span class="faixa__ponto"></span> Histórico do WhatsApp</span>
          <span class="faixa__item"><span class="faixa__ponto"></span> Ranking anual calculado</span>
        </div>
      </div>

      <section class="secao">
        <div class="secao__interno">
          <div class="secao__cabecalho">
            <div>
              <h2 class="secao__titulo">Feito para quem organiza a batalha</h2>
              <p class="secao__texto">
                O trabalho é registrar a edição. A conta, o chaveamento e o texto
                para compartilhar ficam com o ValeRANK.
              </p>
            </div>
          </div>

          <div class="recursos">
            <article class="cartao recurso">
              <span class="recurso__icone" aria-hidden="true">01</span>
              <h3 class="recurso__titulo">Ranking que fecha sozinho</h3>
              <p class="recurso__texto">
                Colocação final ou acumulado, dupla ou trio, com bônus de participação
                e ajustes. O ranking é sempre calculado a partir dos registros.
              </p>
            </article>

            <article class="cartao recurso">
              <span class="recurso__icone" aria-hidden="true">02</span>
              <h3 class="recurso__titulo">Chaveamento com pré-fase</h3>
              <p class="recurso__texto">
                A conta da pré-fase é sugerida para qualquer quantidade de lados.
                O organizador pode sortear, montar à mão ou usar o modo livre.
              </p>
            </article>

            <article class="cartao recurso">
              <span class="recurso__icone" aria-hidden="true">03</span>
              <h3 class="recurso__titulo">Histórico sem retrabalho</h3>
              <p class="recurso__texto">
                Cole o texto do WhatsApp e confira a prévia antes de importar.
                Nada é descartado em silêncio e dá para desfazer.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section class="secao">
        <div class="secao__interno">
          <div class="secao__cabecalho">
            <div>
              <h2 class="secao__titulo">Como funciona</h2>
              <p class="secao__texto">Três passos para a edição sair do papel e virar ranking.</p>
            </div>
          </div>

          <ol class="passos">
            <li class="cartao passo">
              <span class="passo__num" aria-hidden="true">1</span>
              <h3 class="passo__titulo">Configure a batalha</h3>
              <p class="passo__texto">
                Nome, cidade, regras de pontuação, temporada e MCs. Cada batalha tem
                o próprio ranking.
              </p>
            </li>
            <li class="cartao passo">
              <span class="passo__num" aria-hidden="true">2</span>
              <h3 class="passo__titulo">Registre a edição</h3>
              <p class="passo__texto">
                Participantes, chaveamento e resultados. O vencedor avança sozinho e
                o rascunho fica salvo no aparelho.
              </p>
            </li>
            <li class="cartao passo">
              <span class="passo__num" aria-hidden="true">3</span>
              <h3 class="passo__titulo">Publique e compartilhe</h3>
              <p class="passo__texto">
                Ao publicar, o ranking atualiza. O botão “Copiar ranking” gera o texto
                pronto para colar no WhatsApp.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section class="secao">
        <div class="secao__interno">
          <div class="chamada">
            <div>
              <h2 class="chamada__titulo">Sua batalha já tem ranking?</h2>
              <p class="chamada__texto">
                Crie a conta de organizador, configure a batalha e comece pela próxima edição.
              </p>
            </div>
            <button class="botao botao--principal" type="button" data-acao="cadastro">
              Criar conta
            </button>
          </div>
        </div>
      </section>
    `;
  },
  montar(container) {
    const form = container.querySelector('[data-form="busca"]');
    form?.addEventListener('submit', (evento) => {
      evento.preventDefault();
      const dados = new FormData(form);
      const termo = String(dados.get('q') || '').trim();
      navegar(termo ? `/buscar?q=${encodeURIComponent(termo)}` : '/buscar');
    });

    container.querySelectorAll('[data-acao="publico"]').forEach((botao) => {
      botao.addEventListener('click', () => navegar('/buscar'));
    });

    container.querySelectorAll('[data-acao="cadastro"]').forEach((botao) => {
      botao.addEventListener('click', () => navegar('/cadastro'));
    });
  }
};
