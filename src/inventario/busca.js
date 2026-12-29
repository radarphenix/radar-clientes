// Busca da conferência rápida: o conferente grita um número e o Radar acha a peça.
// Procura em código do material, pedido, lote, código do cliente, identificador, endereço, descrição e nas medidas
// (comprimento/largura com tolerância de 1 cm; "4,20", "4.2" e "420" (cm) valem 4,20 m).

export const norm = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toUpperCase()

// ordem natural de endereço: P1-A-2 antes de P1-A-10
export const chaveEndereco = (e) => (String(e || '').trim() ? norm(String(e).split(/[,;]/)[0]).replace(/\d+/g, (n) => n.padStart(8, '0')) : '\uffff')   // sem endereço no fim
export const prateleira = (e) => { const p = String(e || '').split(/[,;]/)[0].trim().toUpperCase(); const i = p.indexOf('-'); return p ? (i > 0 ? p.slice(0, i) : p) : '' }

// andar = último pedaço do 1º vão (P3-R-1 -> 1); endereço antigo da planilha fica sem andar
export const andar = (e) => { const p = String(e || '').split(/[,;]/)[0].trim().toUpperCase().split('-'); return p.length === 3 && /^\d+$/.test(p[2]) ? p[2] : '' }

/** Medidas da peça do CIGAM (comprimento/largura vazios): saem das características (CO1/LA1, CO5/LA5...), só as diferentes de zero. */
export function medidasCarac(item) {
  const r = {}
  for (const m of String(item?.cd_carac || '').matchAll(/;(CO|LA)(\d+)\s+([\d.,]+)/g)) {
    const v = Number(m[3].replace(/\./g, '').replace(',', '.'))
    if (v > 0) (r[m[2]] ||= {})[m[1]] = v
  }
  return Object.keys(r).sort().map((k) => r[k]).filter((x) => x.CO || x.LA)
}

/** Todas as medidas da peça: as da peça e as das características do CIGAM. */
export const todasMedidas = (item) => [item.comprimento, item.largura, ...medidasCarac(item).flatMap((x) => [x.CO, x.LA])].filter((v) => v != null)

function medidas(t) {
  const s = String(t).trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(s)) return []
  const v = Number(s)
  const r = [v]
  if (!s.includes('.') && v >= 20) r.push(v / 100)   // 420 = 4,20 m
  return r
}

/** Nota da peça para o texto (0 = não bate). Exato > começa com > contém > medida. */
export function nota(item, texto) {
  const t = norm(texto)
  if (!t) return 1
  const campos = [item.cd_material, item.pedido, item.lote, codigoCliente(item), item.identificador]
  let n = 0
  for (const c of campos) {
    const v = norm(c)
    if (!v) continue
    if (v === t || v.replace(/^0+/, '') === t.replace(/^0+/, '')) n = Math.max(n, 10)
    else if (v.startsWith(t)) n = Math.max(n, 6)
    else if (t.length >= 3 && v.includes(t)) n = Math.max(n, 4)
  }
  for (const m of medidas(texto)) {
    if (todasMedidas(item).some((v) => Math.abs(Number(v) - m) <= 0.01)) n = Math.max(n, 5)
  }
  if (!n && t.length >= 2) {
    if (norm(item.endereco).startsWith(t)) n = 3
    else if (t.length >= 3 && (norm(item.descricao).includes(t) || norm(item.cliente_nome).includes(t) || norm(item.cli?.cliente).includes(t) || norm(item.complemento).includes(t))) n = 2
  }
  return n
}

/** Situação da peça na contagem nr: FALTA, ACHOU, NAO_ACHOU; e geral (divergente entre C1 e C2). */
export function situacao(item, nr) {
  const c = item.c?.[nr]
  if (!c) return 'FALTA'
  return c.achou ? 'ACHOU' : 'NAO_ACHOU'
}

export function divergente(item) {
  const a = item.c?.[1], b = item.c?.[2]
  if (!a || !b) return false
  if (a.achou !== b.achou) return true
  return a.achou && Math.abs(Number(a.quantidade || 0) - Number(b.quantidade || 0)) > 0.0001
}

export const num = (v, d = 2) => (v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }))

// peça das planilhas com o código escrito no campo do nome ("2271"): vale como código
export const codigoCliente = (i) => i.cliente_codigo || (/^\s*\d{3,6}\s*$/.test(i.cliente_nome || '') ? i.cliente_nome.trim() : '')
/** Nome do cliente: o anotado na peça ou, se vazio, o do cadastro de clientes (pelo código). */
export const nomeCliente = (i) => (codigoCliente(i) === String(i.cliente_nome || '').trim() ? '' : i.cliente_nome) || i.cli?.cliente || ''

/** Base crua em unidade (FELTRO BASE BRUTO UN): a quantidade é o nº de peças, não a área. */
export const emUnidade = (i) => i.unidade === 'UN' && (i.categoria === 'BASE_CRUA' || i.cd_material === '1450150001') && Number(i.quantidade) === 1

export function medidaTexto(i) {
  if (i.tipo_contagem === 'PESO') return i.quantidade != null ? `Planilha ${num(i.quantidade)} kg` : 'Planilha sem peso'
  const m = i.comprimento != null && i.largura != null ? `${num(i.comprimento)} × ${num(i.largura)}`
    : medidasCarac(i).map((x) => `${num(x.CO)} × ${num(x.LA)}`).join(' · ')
  if (i.quantidade == null) return m
  if (emUnidade(i)) return [m, `${num(i.quantidade, 0)} un`].filter(Boolean).join(' · ')
  return m ? `${m} = ${num(i.quantidade)} m²` : `${num(i.quantidade)} m²`
}

/** Campo de código bate com o texto (mesma regra da nota): serve para grifar o que a busca pegou. */
export function bateCampo(valor, texto) {
  const t = norm(texto), v = norm(valor)
  if (!t || !v) return false
  return v === t || v.replace(/^0+/, '') === t.replace(/^0+/, '') || v.startsWith(t) || (t.length >= 3 && v.includes(t))
}

export const bateMedida = (valor, texto) => valor != null && medidas(texto).some((m) => Math.abs(Number(valor) - m) <= 0.01)

/** Posição [início, fim) do texto da busca dentro do valor, ignorando acento, espaço e maiúscula (ou null). */
export function trecho(valor, texto) {
  const t = norm(texto), s = String(valor ?? '')
  if (t.length < 2 || !s) return null
  let n = '', pos = []
  for (let k = 0; k < s.length; k++) {
    const c = norm(s[k])
    for (const ch of c) { n += ch; pos.push(k) }
  }
  const i = n.indexOf(t)
  return i < 0 ? null : [pos[i], pos[i + t.length - 1] + 1]
}
