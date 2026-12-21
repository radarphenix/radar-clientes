import test from 'node:test'
import assert from 'node:assert/strict'
import { RELATORIOS, montar } from '../src/equipamentos/dadosRelatorios.js'

const agora = new Date('2026-12-21T15:00:00').getTime()
const u = (id, x) => ({ id, equipamento: { descricao: 'Máquina ' + id }, numero_serie: 'S' + id, estado: 'EM_USO', onde: 'Produção', chaveOnde: 'l2', local_em: '2026-12-21T10:00:00', ...x })
const base = [
  u(1, { local_em: '2026-09-22T23:00:00', garantia_ate: '2026-12-21' }),
  u(2, { local_em: '2026-09-21T08:00:00', garantia_ate: '2027-02-19', onde: 'Almoxarifado', chaveOnde: 'l1' }),
  u(3, { garantia_ate: '2027-02-20', semFoto: true }),
  u(4, { garantia_ate: '2026-12-20' }),
  u(5, { estado: 'BAIXADO', local_em: '2025-01-01T08:00:00', garantia_ate: '2027-01-01', semFoto: true, baixa_em: '2026-12-01T08:00:00', baixa_motivo: 'Queimou' }),
]
const ids = (t, o = {}) => RELATORIOS[t].linhas(base, { agora, ...o }).map((x) => x.id)

test('por local: sem baixadas, ordenado pelo local', () => assert.deepEqual(ids('local'), [2, 1, 3, 4]))
test('por local: filtro', () => assert.deepEqual(ids('local', { onde: 'l1' }), [2]))
test('sem confirmação conta dias do calendário (90 não entra, 91 entra)', () => assert.deepEqual(ids('confirmar', { dias: 90 }), [2]))
test('garantia: vence hoje e no último dia entram; vencida, além do prazo e baixada não', () => assert.deepEqual(ids('garantia', { dias: 60 }), [1, 2]))
test('sem foto ignora baixada', () => assert.deepEqual(ids('foto'), [3]))
test('baixadas', () => assert.deepEqual(ids('baixadas'), [5]))
test('tabela: uma célula por coluna e nada nulo', () => {
  for (const t of ['local', 'confirmar', 'garantia', 'foto', 'baixadas']) {
    const x = montar(t, RELATORIOS[t].linhas(base, { agora, dias: 60 }), agora)
    for (const l of x.linhas) { assert.equal(l.length, x.titulos.length); assert.ok(l.every((v) => v !== null && v !== undefined)) }
  }
})
