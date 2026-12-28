// Endereçamento da peça: MESMA regra do MWRecebimentoTelas (Services/EnderecamentoEngine.cs) e do MWCorteTecido.
// Programas irmãos: mudou a regra lá, muda aqui na mesma entrega (e vice-versa).
//   - quantos vãos = arredondar para cima (largura / largura do vão);
//   - vãos vizinhos à direita, mesma prateleira, mesmo andar; o primeiro informado é sempre o primeiro;
//   - menos vãos que o necessário só encostado na ponta (a peça fica para fora, com aviso e nota na observação);
//   - largura menor que o mínimo não vai para andar superior (sem piso);
//   - endereço genérico: sozinho, observação obrigatória.
//   - prateleiras sem metragem (P4 e P5, ENDERECO_SEM_METRAGEM): não completa vizinhos nem confere largura/piso (pedido 28/12/2026).
// Layout: inv_inventarios.layout_endereco (EX_MW_PARAMETROS ENDERECO_*, levado pelo MWInventarioSync).

const PADRAO = 'P1=A,B,C,D,E,F,G,H,I,J,K,L|P2=M,N,O,P,Q|P3=R,S,T,U,V|P4=X,Y,Z,AA,BB,CC,DD|P5=EE,FF,GG,HH,II,JJ,KK'
const br = (v, d) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })

export function lerLayout(p) {
  const s = (k, pad) => (p && p[k] != null && String(p[k]).trim() !== '' ? String(p[k]).trim() : pad)
  const d = (k, pad) => { const v = Number(s(k, '').replace(',', '.')); return v > 0 ? v : pad }
  const andares = parseInt(s('ENDERECO_ANDARES', '7'), 10)
  const prateleiras = s('ENDERECO_PRATELEIRAS', PADRAO).split('|').map((b) => b.split('='))
    .filter((x) => x.length === 2 && x[0].trim())
    .map(([c, v]) => ({ codigo: c.trim().toUpperCase(), vaos: v.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean) }))
    .filter((x) => x.vaos.length)
  return {
    larguraVao: d('ENDERECO_LARGURA_VAO', 1.5), larguraMinSuperior: d('ENDERECO_LARGURA_MIN_SUPERIOR', 1.4),
    andares: andares >= 1 ? andares : 7, generico: s('ENDERECO_GENERICO', 'GENERICO').toUpperCase(), prateleiras,
    semMetragem: s('ENDERECO_SEM_METRAGEM', 'P4,P5').toUpperCase().split(/[,;\s]+/).filter(Boolean),
  }
}

export const necessarios = (largura, l) => (!(largura > 0) ? 1 : Math.max(1, Math.ceil(Number(largura) / l.larguraVao - 1e-9)))

export function interpretar(codigo, l) {
  const p = String(codigo || '').trim().toUpperCase().split('-')
  if (p.length !== 3) return null
  const prat = l.prateleiras.find((x) => x.codigo === p[0])
  if (!prat) return null
  const indice = prat.vaos.indexOf(p[1])
  const andar = Number(p[2])
  if (indice < 0 || !Number.isInteger(andar) || andar < 1 || andar > l.andares) return null
  return { codigo: p.join('-'), prat, indice, andar }
}

export function sugerirVizinhos(primeiro, qtd, l) {
  const e = interpretar(primeiro, l)
  if (!e) return [String(primeiro).trim().toUpperCase()]
  const r = []
  for (let i = e.indice; i < Math.min(e.prat.vaos.length, e.indice + qtd); i++) r.push(`${e.prat.codigo}-${e.prat.vaos[i]}-${e.andar}`)
  return r
}

export function validar(codigos, largura, l) {
  const r = { erro: null, avisos: [], generico: false, nota: null }
  const lista = codigos.map((c) => String(c).trim().toUpperCase()).filter(Boolean)
  if (!lista.length) { r.erro = 'Informe ao menos um endereço.'; return r }
  if (new Set(lista).size !== lista.length) { r.erro = 'Há endereço repetido na lista.'; return r }
  if (lista.some((c) => c === l.generico)) {
    if (lista.length > 1) { r.erro = 'O endereço genérico não se combina com outros - use só ele.'; return r }
    r.generico = true
    r.avisos.push('Endereço GENÉRICO: a peça não terá posição na prateleira. Informe na observação onde ela foi deixada.')
    return r
  }
  const ends = []
  for (const c of lista) {
    const e = interpretar(c, l)
    if (!e) { r.erro = `"${c}" não segue o layout das prateleiras (ex. P1-A-1).`; return r }
    ends.push(e)
  }
  if (new Set(ends.map((e) => e.prat.codigo)).size > 1) { r.erro = 'Os endereços de uma peça precisam estar na mesma prateleira (a peça não passa de uma prateleira para outra).'; return r }
  if (new Set(ends.map((e) => e.andar)).size > 1) { r.erro = 'Os endereços de uma peça precisam estar no mesmo andar.'; return r }
  const ind = ends.map((e) => e.indice).sort((a, b) => a - b)
  for (let i = 1; i < ind.length; i++) if (ind[i] !== ind[i - 1] + 1) { r.erro = 'Os vãos precisam ser vizinhos (em sequência, sem pular).'; return r }
  const andar = ends[0].andar
  if ((l.semMetragem || []).includes(ends[0].prat.codigo)) return r   // P4/P5: sem avaliação por metragem
  if (largura != null && andar > 1 && largura < l.larguraMinSuperior) {
    r.erro = `Peça com largura ${br(largura, 3)} m (menor que ${br(l.larguraMinSuperior, 2)} m) só pode ficar no andar 1 - os andares superiores não têm piso.`
    return r
  }
  if (largura == null) { r.avisos.push('Peça sem largura - não deu para conferir quantos vãos ela ocupa.'); return r }
  const nec = necessarios(largura, l)
  const prat = ends[0].prat
  const ponta = ind[0] === 0 || ind[ind.length - 1] === prat.vaos.length - 1
  if (lista.length < nec) {
    if (!ponta) { r.erro = `A peça tem ${br(largura, 3)} m de largura e precisa de ${nec} vão(s) de ${br(l.larguraVao, 2)} m - foram informados ${lista.length}.`; return r }
    const fora = largura - lista.length * l.larguraVao
    r.avisos.push(`A peça vai ficar cerca de ${br(fora, 2)} m para fora da ponta da prateleira ${prat.codigo} (vai anotado na observação).`)
    r.nota = `Peça ~${br(fora, 2)} m para fora da ponta da ${prat.codigo}.`
  } else if (lista.length > nec) r.avisos.push(`Foram informados ${lista.length} vãos, mas a peça precisa de ${nec}.`)
  return r
}

export const RegexNotaFora = /Peça ~[\d.,]+ m para fora da ponta da \S+?\.\s*/g

/** O que o operador digitou -> lista final: um endereço = primeiro vão (completa os vizinhos pela largura); vários = como digitou. */
export function calcular(texto, largura, l) {
  const t = String(texto || '').trim().toUpperCase()
  if (!t) return { lista: [], erro: null, avisos: [], nota: null, generico: false }
  // Local livre (28/12/2026): o que não começa por prateleira (P1-..., P4-...) nem é o genérico grava como escrito,
  // sem regra de vão/andar - ex. "TELAS EM PROCESSO", "FIOS EM PROCESSO", "MOLAS EM PROCESSO", "TECELAGEM".
  if (!/^P\d+-/.test(t) && t !== l.generico) {
    return { lista: [t.replace(/\s+/g, ' ').slice(0, 100)], erro: null, avisos: ['Local livre: grava como escrito, sem regra de prateleira.'], nota: null, generico: false }
  }
  const partes = t.split(/[,;\s]+/).filter(Boolean)
  const semMetragem = (l.semMetragem || []).includes(partes[0].split('-')[0])
  const lista = partes.length === 1 && partes[0] !== l.generico && !semMetragem ? sugerirVizinhos(partes[0], necessarios(largura, l), l) : partes
  return { lista, ...validar(lista, largura, l) }
}

/** Exibição resumida (MWRecebimentoTelas): vãos vizinhos da mesma prateleira/andar saem "P1-A-1... P1-D-1". */
export function resumir(texto) {
  const lista = String(texto || '').split(',').map((x) => x.trim()).filter(Boolean)
  const p = lista.map((e) => e.split('-'))
  if (p.length > 2 && p.every((x) => x.length === 3) && p.every((x) => x[0] === p[0][0] && x[2] === p[0][2])) return `${lista[0]}... ${lista[lista.length - 1]}`
  return String(texto || '')   // endereço antigo (planilha, ex. 5,6M/MAR/AS/7º) fica como está
}
