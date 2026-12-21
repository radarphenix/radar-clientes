import test from 'node:test'
import assert from 'node:assert/strict'
import { parecidos } from '../src/equipamentos/parecidos.js'

const base = [
  { id: 1, descricao: 'Parafusadeira', fabricante: 'Bosch', modelo: 'GSR 120' },
  { id: 2, descricao: 'Parafusadeira', fabricante: 'Makita', modelo: 'DF333' },
  { id: 3, descricao: 'Máquina de solda', fabricante: 'Esab', modelo: null },
  { id: 4, descricao: 'Furadeira de impacto 500W', fabricante: null, modelo: null },
  { id: 5, descricao: 'Furadeira de impacto 700W', fabricante: null, modelo: null },
]
const ids = (t) => parecidos(t, base).map((r) => r.equipamento.id)

test('pela metade e com erro de digitação', () => {
  assert.deepEqual(ids('paraf'), [1, 2])
  assert.deepEqual(ids('parafuzadeira'), [1, 2])
})
test('fabricante desempata', () => assert.equal(ids('parafusadeira makita')[0], 2))
test('sem acento e fora de ordem', () => assert.equal(ids('solda maquina')[0], 3))
test('potência diferente não fica na frente', () => assert.equal(ids('furadeira 700w')[0], 5))
test('nada parecido', () => assert.deepEqual(ids('empilhadeira'), []))
test('texto curto não sugere', () => assert.deepEqual(ids('p'), []))
