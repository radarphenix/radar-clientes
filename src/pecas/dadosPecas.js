// Relatórios de Peças: contas puras (testadas em tests/pecas-relatorios.test.js). Excel e PDF vêm de Equipamentos.
import { quando } from '../equipamentos/textos.js'

export const UNIDADES = { UN: ['unidade', 'unidades'], PC: ['peça', 'peças'], PAR: ['par', 'pares'], JG: ['jogo', 'jogos'], CX: ['caixa', 'caixas'], PCT: ['pacote', 'pacotes'] }
export const qtd = (n, unidade) => `${Number(n).toLocaleString('pt-BR')} ${(UNIDADES[unidade] || UNIDADES.UN)[Number(n) === 1 ? 0 : 1]}`
export const TITULO_MOV = { CADASTRO: 'Cadastro', ENTRADA: 'Entrada', TRANSFERENCIA: 'Transferência', SAIDA: 'Saída', AJUSTE: 'Ajuste', ALTERACAO: 'Alteração', INATIVACAO: 'Inativação', REATIVACAO: 'Reativação' }

const porNome = (a, b) => a.descricao.localeCompare(b.descricao, 'pt-BR') || String(a.codigo).localeCompare(String(b.codigo), 'pt-BR', { numeric: true })
// [título, valor, largura no PDF em cm]
const PECA = [['Código', (p) => p.codigo, 2.4], ['Peça', (p) => p.descricao, 5.6], ['Fabricante', (p) => p.fabricante, 3.4], ['Referência', (p) => p.referencia, 3.4]]
const deSaldo = PECA.map(([t, f, l]) => [t, (s) => f(s.peca), l])
const TOTAL = [['Total', (p) => p.total, 1.8], ['Unidade', (p) => p.unidade, 1.6], ['Mínimo', (p) => p.estoque_minimo || '', 1.8]]

export const RELATORIOS = {
  local: { nome: 'Por local ou pessoa', filtroOnde: true,
    colunas: [['Onde está', (s) => s.onde + (s.pessoaInativa ? ' (desativado)' : ''), 3.8], ...deSaldo, ['Quantidade', (s) => s.quantidade, 2], ['Unidade', (s) => s.peca.unidade, 1.6], ['Atualizado em', (s) => quando(s.atualizado_em), 3.2]],
    linhas: (pecas, { onde }) => pecas.filter((p) => p.ativo).flatMap((p) => p.saldos.map((s) => ({ ...s, peca: p })))
      .filter((s) => !onde || s.chave === onde).sort((a, b) => a.onde.localeCompare(b.onde, 'pt-BR') || porNome(a.peca, b.peca)) },
  total: { nome: 'Peças e quantidade total', colunas: [...PECA, ...TOTAL, ['Onde estão', (p) => p.saldos.map((s) => `${s.onde}: ${s.quantidade}`).join('; '), 6]],
    linhas: (pecas) => pecas.filter((p) => p.ativo).sort(porNome) },
  minimo: { nome: 'Abaixo do mínimo', colunas: [...PECA, ...TOTAL, ['Faltam', (p) => p.estoque_minimo - p.total, 1.8]],
    linhas: (pecas) => pecas.filter((p) => p.abaixo).sort((a, b) => a.total / a.estoque_minimo - b.total / b.estoque_minimo || porNome(a, b)) },
  foto: { nome: 'Sem foto', colunas: [...PECA, ...TOTAL], linhas: (pecas) => pecas.filter((p) => p.ativo && p.semFoto).sort(porNome) },
  inativas: { nome: 'Inativas', colunas: [...PECA, ['Motivo', (p) => p.inativada_motivo, 6], ['Inativada por', (p) => p.inativada_por_nome, 3], ['Em', (p) => quando(p.inativada_em), 3]],
    linhas: (pecas) => pecas.filter((p) => !p.ativo).sort((a, b) => new Date(b.inativada_em) - new Date(a.inativada_em)) },
  movimentos: { nome: 'Movimentações', periodo: true, colunas: [['Data', (m) => quando(m.registrado_em), 3.1], ['Código', (m) => m.peca.codigo, 2.2], ['Peça', (m) => m.peca.descricao, 4.4],
    ['Tipo', (m) => TITULO_MOV[m.tipo] || m.tipo, 2.4], ['Qtd.', (m) => m.quantidade ?? '', 1.4], ['De', (m) => m.de, 2.9], ['Para', (m) => m.para, 2.9],
    ['Informado por', (m) => m.informado_por_nome, 2.7], ['Registrado por', (m) => m.registrado_por_nome, 2.7], ['Detalhe', (m) => [m.detalhe, m.observacao].filter(Boolean).join(' · '), 3.8]] },
}

export function montar(tipo, linhas) {
  const c = RELATORIOS[tipo].colunas
  return { titulos: c.map((x) => x[0]), larguras: c.map((x) => x[2]), linhas: linhas.map((l) => c.map((x) => x[1](l) ?? '')) }
}
