import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RELATORIOS, montar, qtd } from '../src/pecas/dadosPecas.js'

const saldo = (onde, quantidade, extra = {}) => ({ onde, quantidade, chave: onde, atualizado_em: '2026-12-21T10:00:00Z', ...extra })
const peca = (descricao, saldos, extra = {}) => {
  const p = { descricao, codigo: 'PC-' + descricao.length, unidade: 'UN', estoque_minimo: 0, ativo: true, saldos, total: saldos.reduce((a, s) => a + s.quantidade, 0), semFoto: false, ...extra }
  p.abaixo = p.ativo && p.estoque_minimo > 0 && p.total < p.estoque_minimo
  return p
}
const pecas = [
  peca('Rotor', [saldo('Produção', 5), saldo('Almoxarifado', 2)], { estoque_minimo: 10 }),
  peca('Agulha', [saldo('Almoxarifado', 50)], { estoque_minimo: 20, semFoto: true }),
  peca('Correia', [], { ativo: false, inativada_em: '2026-12-20T10:00:00Z', inativada_motivo: 'fora de linha' }),
]

test('quantidade com unidade no singular e no plural', () => {
  assert.equal(qtd(1, 'UN'), '1 unidade')
  assert.equal(qtd(1200, 'CX'), '1.200 caixas')
  assert.equal(qtd(0, 'PAR'), '0 pares')
})
test('por local: uma linha por lugar, sem inativas, ordenado pelo local', () => {
  const l = RELATORIOS.local.linhas(pecas, {})
  assert.deepEqual(l.map((s) => `${s.onde}:${s.peca.descricao}`), ['Almoxarifado:Agulha', 'Almoxarifado:Rotor', 'Produção:Rotor'])
  assert.equal(RELATORIOS.local.linhas(pecas, { onde: 'Produção' }).length, 1)
})
test('total e abaixo do mínimo', () => {
  assert.deepEqual(RELATORIOS.total.linhas(pecas).map((p) => p.descricao), ['Agulha', 'Rotor'])
  const m = montar('minimo', RELATORIOS.minimo.linhas(pecas))
  assert.equal(m.linhas.length, 1)
  assert.equal(m.linhas[0][m.titulos.indexOf('Faltam')], 3)
})
test('sem foto e inativas', () => {
  assert.deepEqual(RELATORIOS.foto.linhas(pecas).map((p) => p.descricao), ['Agulha'])
  assert.deepEqual(RELATORIOS.inativas.linhas(pecas).map((p) => p.descricao), ['Correia'])
})
test('tabela: uma célula por coluna e nada nulo', () => {
  for (const k of Object.keys(RELATORIOS).filter((k) => !RELATORIOS[k].periodo)) {
    const t = montar(k, RELATORIOS[k].linhas(pecas, {}))
    for (const l of t.linhas) { assert.equal(l.length, t.titulos.length); assert.ok(l.every((v) => v != null)) }
  }
  const mov = montar('movimentos', [{ registrado_em: '2026-12-21T10:00:00Z', tipo: 'SAIDA', quantidade: 3, de: 'Tadeu', peca: pecas[0], observacao: 'tear 3' }])
  assert.ok(mov.linhas[0].includes('Saída') && mov.linhas[0].every((v) => v != null))
})
