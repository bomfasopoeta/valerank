// Cidades do DDD 12 (Vale do Paraíba, Serra da Mantiqueira e Litoral Norte).
// A lista é fechada de propósito: o MC escolhe uma cidade em vez de digitar,
// para o ranking e o perfil público não ficarem com grafias diferentes.
export const CIDADES_DDD_12 = Object.freeze([
  'Aparecida',
  'Arapeí',
  'Areias',
  'Bananal',
  'Caçapava',
  'Cachoeira Paulista',
  'Campos do Jordão',
  'Canas',
  'Caraguatatuba',
  'Cruzeiro',
  'Cunha',
  'Guaratinguetá',
  'Ilhabela',
  'Jacareí',
  'Jambeiro',
  'Lagoinha',
  'Lavrinhas',
  'Lorena',
  'Monteiro Lobato',
  'Natividade da Serra',
  'Paraibuna',
  'Pindamonhangaba',
  'Piquete',
  'Potim',
  'Queluz',
  'Redenção da Serra',
  'Roseira',
  'Santa Branca',
  'Santo Antônio do Pinhal',
  'São Bento do Sapucaí',
  'São José do Barreiro',
  'São José dos Campos',
  'São Luiz do Paraitinga',
  'São Sebastião',
  'Silveiras',
  'Taubaté',
  'Tremembé',
  'Ubatuba'
]);

function chaveCidade(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Devolve o nome da cidade da lista que corresponde ao texto, ou `null`.
 * Aceita "Jacareí", "Jacareí, SP", "Jacareí - SP" e "Jacareí, São Paulo",
 * ignorando acentos, caixa e espaços extras.
 */
export function normalizarCidadeParaLista(valor) {
  const texto = String(valor ?? '').trim().replace(/\s+/g, ' ');
  if (!texto) return null;

  const semUf = texto
    .replace(/\s*[,/-]\s*(?:SP|S\.?P\.?|São Paulo)\s*$/i, '')
    .trim();
  if (!semUf) return null;

  const chave = chaveCidade(semUf);
  return CIDADES_DDD_12.find((cidade) => chaveCidade(cidade) === chave) ?? null;
}

export function rotuloCidade(nome) {
  return `${nome}, SP`;
}

/**
 * Valor que fica salvo no perfil: sempre "Cidade, SP". Se o texto não for
 * uma cidade do DDD 12, devolve `null` para o formulário não gravar errado.
 */
export function valorCidade(valor) {
  const nome = normalizarCidadeParaLista(valor);
  return nome ? rotuloCidade(nome) : null;
}
