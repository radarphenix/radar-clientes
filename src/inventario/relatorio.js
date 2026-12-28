// Inventário: relatório para exportar (Excel) e peças possivelmente duplicadas.
// Pedido 28/12/2026: gramatura ("1400 gr") e CFM ("261,1 cfm") anotados na observação viram colunas;
// peça dobrada pode ter sido lançada de novo: sem lote/identificador, não conferida e com a mesma medida de outra = "possível duplicada".
import { andar as andarDe, chaveEndereco, medidasCarac, prateleira as prateleiraDe } from './busca'

const numBr = (s) => Number(String(s).replace(',', '.'))

/** "1400 gr", "111gr", "111 g/m2" -> 1400 / 111. */
export function gramatura(item) {
  if (item.gramatura != null && item.gramatura !== '') return Number(item.gramatura)
  const t = [item.observacao, item.complemento, item.descricao].filter(Boolean).join(' ')
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:gr\b|g\/m[²2]?|gsm\b)/i)
  return m ? numBr(m[1]) : null
}

/** "261,1 cfm", "600cfm" -> 261.1 / 600. */
export function cfm(item) {
  if (item.cfm != null && item.cfm !== '') return Number(item.cfm)
  const t = [item.observacao, item.complemento, item.descricao].filter(Boolean).join(' ')
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*cfm\b/i)
  return m ? numBr(m[1]) : null
}

/** Medida da peça em cm (comprimento x largura); peça do CIGAM sem medida usa a característica. */
export function medidaCm(item) {
  let co = Number(item.comprimento), la = Number(item.largura)
  if (!(co > 0) || !(la > 0)) { const c = medidasCarac(item)[0]; co = c?.CO; la = c?.LA }
  if (!(co > 0) || !(la > 0)) return null
  return { co: Math.round(co * 100), la: Math.round(la * 100) }
}

const conferida = (i) => Object.values(i.c || {}).some((c) => c.achou)
/** Sem informação = sem lote/registro e sem identificador do CIGAM. */
export const semInformacao = (i) => !i.identificador && (!i.lote || /^\s*(sem\s*lote|s\/?n|-)?\s*$/i.test(i.lote))

/**
 * Possíveis duplicadas (regra do usuário, 28/12/2026): peça AINDA NÃO CONFERIDA e SEM INFORMAÇÃO (sem lote e sem identificador)
 * que tem a mesma medida (±1 cm) de outra já lançada - pode ser a mesma peça dobrada, contada duas vezes.
 * Vale para a conferência daqui em diante; o que já foi cadastrado fica como está.
 * Map id -> nº do grupo (a suspeita e as peças iguais a ela, para comparar).
 */
export function possiveisDuplicadas(itens) {
  const lista = itens.map((i) => ({ i, m: medidaCm(i) })).filter((x) => x.m)
    .sort((a, b) => a.m.co - b.m.co || a.m.la - b.m.la)
  const grupos = []
  for (const x of lista) {
    const g = grupos.find((g) => g.some((y) => Math.abs(y.m.co - x.m.co) <= 1 && Math.abs(y.m.la - x.m.la) <= 1))
    if (g) g.push(x); else grupos.push([x])
  }
  const r = new Map()
  let n = 0
  for (const g of grupos) {
    if (g.length < 2 || !g.some((x) => !conferida(x.i) && semInformacao(x.i))) continue
    n += 1
    for (const x of g) r.set(x.i.id, n)
  }
  return r
}

// Característica do configurador do CIGAM que recebe a gramatura / o CFM no identificador (PPCACONF, export 16/11/2026).
const CARAC = {
  FELTRO: { gr: 'GR1' }, FELBRU: { gr: 'GRA' }, TFORMA: { gr: 'GR1', cfm: 'CF1' },
  TECIDA: { cfm: 'CFM' }, ESPIRA: { cfm: 'CFM' }, TECORT: { cfm: 'CFM' }, ESP: { cfm: 'CFM' }, ESP2: { cfm: 'CFM' },
}
export const caracGramatura = (i) => CARAC[String(i.configurador || '').trim().toUpperCase()]?.gr || ''
export const caracCfm = (i) => CARAC[String(i.configurador || '').trim().toUpperCase()]?.cfm || ''

const sit = (c) => (!c ? '' : c.achou ? 'Conferida' : 'Não achada')

// Campos do histórico (inv_editar grava "Campo: antes → depois", separados por " · ").
const CAMPOS_HIST = { 'Material': 'material', 'Endereço': 'endereco', 'Lote': 'lote', 'Cliente': 'cliente', 'Pedido': 'pedido',
  'Comp.': 'comprimento', 'Larg.': 'largura', 'Gramatura': 'gramatura', 'CFM': 'cfm' }

/** Valor ORIGINAL (antes da 1ª alteração) de cada campo, por peça: Map id -> { campo: valor }. */
export function valoresOriginais(alteracoes) {
  const r = new Map()
  for (const h of [...(alteracoes || [])].sort((x, y) => x.id - y.id)) {
    if (h.tipo !== 'EDICAO' || !h.detalhe) continue
    const o = r.get(h.item_id) || {}
    for (const parte of h.detalhe.split(' · ')) {
      const m = parte.match(/^([^:]+):\s*(.*?)\s*→/)
      const campo = m && CAMPOS_HIST[m[1].trim()]
      if (campo && !(campo in o)) o[campo] = m[2] === 'vazio' ? '' : m[2]
    }
    if (/Obs\. alterada/.test(h.detalhe)) o.obs = true
    r.set(h.item_id, o)
  }
  return r
}

/**
 * Metragem total da peça (m²). Na carga do inventário a QUANTIDADE de peça M2 e de quase toda UN já é a área
 * (ex.: 31,56 x 4,15 = 130,97). Regra: quantidade ≈ comprimento x largura (±5%) ou unidade M2 -> é a metragem;
 * UN com quantidade inteira pequena -> nº de peças (área x quantidade); KG -> uma peça (a quantidade é peso).
 * Metros lineares = comprimento x nº de peças.
 */
export function metragem(item) {
  const m = medidaCm(item)
  const un = String(item.unidade || '').trim().toUpperCase(), q = Number(item.quantidade)
  const r2 = (v) => Math.round(v * 100) / 100
  const area = m ? (m.co / 100) * (m.la / 100) : null
  if (q > 0 && (un === 'M2' || (area && Math.abs(q - area) / area <= 0.05))) return { m2: r2(q), ml: m ? r2(m.co / 100) : null }
  if (!m) return { m2: null, ml: null }
  const pecas = un === 'UN' && Number.isInteger(q) && q > 0 && q <= 50 ? q : 1
  return { m2: r2(area * pecas), ml: r2((m.co / 100) * pecas) }
}

export async function exportarExcel(itens, nomeInventario, alteracoes = []) {
  const dup = possiveisDuplicadas(itens)
  const orig = valoresOriginais(alteracoes)
  const porItem = new Map()
  for (const h of [...alteracoes].sort((x, y) => x.id - y.id)) if (h.tipo === 'EDICAO') porItem.set(h.item_id, [...(porItem.get(h.item_id) || []), h.detalhe])
  const situacao = (i) => (i.origem === 'RADAR' || !i.oracle_id ? 'Nova (lançada no Radar)' : porItem.has(i.id) ? 'Alterada' : 'Original')
  const ant = (i, campo, atual) => { const o = orig.get(i.id); return o && campo in o ? o[campo] : atual }
  const titulos = ['Situação do registro', 'Categoria', 'Material', 'Descrição', 'Complemento', 'Identificador', 'Lote/registro', 'Cliente', 'Nome do cliente', 'Pedido',
    'Comprimento (m)', 'Largura (m)', 'Quantidade', 'Unidade', 'Metragem total (m²)', 'Metros lineares (m)', 'Gramatura (g/m²)', 'CFM', 'Configurador', 'Caract. gramatura', 'Caract. CFM', 'Identificador atual (CD_CARAC)', 'Endereço', 'C1', 'C2', 'C3',
    'Possível duplicada (grupo)', 'Sem lote/identificador', 'Origem', 'Cadastrar no CIGAM', 'Observação',
    'ANTES: Material', 'ANTES: Endereço', 'ANTES: Lote', 'ANTES: Cliente', 'ANTES: Pedido', 'ANTES: Comprimento', 'ANTES: Largura', 'ANTES: Gramatura', 'ANTES: CFM', 'Obs. alterada', 'Alterações (todas)']
  const n = (v) => (v == null || v === '' ? null : Number(v))
  const linhas = itens.map((i) => {
    const mt = metragem(i), o = orig.get(i.id) || {}
    return [situacao(i), i.desc_categoria || i.categoria, i.cd_material, i.descricao, i.complemento, i.identificador, i.lote,
      i.cliente_codigo, i.cliente_nome, i.pedido, n(i.comprimento), n(i.largura), n(i.quantidade), i.unidade, mt.m2, mt.ml, gramatura(i), cfm(i), i.configurador, caracGramatura(i), caracCfm(i), i.cd_carac, i.endereco,
      sit(i.c?.[1]), sit(i.c?.[2]), sit(i.c?.[3]), dup.get(i.id) || null, semInformacao(i) ? 'Sim' : '', i.origem, i.cadastrar_cigam ? 'Sim' : '', i.observacao,
      ant(i, 'material', [i.cd_material, i.descricao].filter(Boolean).join(' ')), ant(i, 'endereco', i.endereco), ant(i, 'lote', i.lote), ant(i, 'cliente', i.cliente_codigo), ant(i, 'pedido', i.pedido),
      ant(i, 'comprimento', n(i.comprimento)), ant(i, 'largura', n(i.largura)), ant(i, 'gramatura', gramatura(i)), ant(i, 'cfm', cfm(i)), o.obs ? 'Sim' : '', (porItem.get(i.id) || []).join(' | ')]
  })
  const XLSX = await import('xlsx')
  const aba = XLSX.utils.aoa_to_sheet([titulos, ...linhas])
  aba['!cols'] = titulos.map((t) => ({ wch: Math.max(10, Math.min(40, t.length + 2)) }))
  aba['!autofilter'] = { ref: XLSX.utils.encode_range({ r: 0, c: 0 }, { r: linhas.length, c: titulos.length - 1 }) }
  const livro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(livro, aba, 'Inventário')
  const ids = new Set(itens.map((i) => i.id)), chave = new Map(itens.map((i) => [i.id, i]))
  const hist = [...alteracoes].filter((h) => ids.has(h.item_id)).sort((x, y) => x.id - y.id)
    .map((h) => { const i = chave.get(h.item_id); return [new Date(h.registrado_em).toLocaleString('pt-BR'), h.tipo, i.cd_material, i.descricao, i.lote, i.endereco, h.detalhe, h.registrado_por_nome] })
  const aba2 = XLSX.utils.aoa_to_sheet([['Quando', 'Tipo', 'Material', 'Descrição', 'Lote atual', 'Endereço atual', 'O que mudou (antes → depois)', 'Quem'], ...hist])
  aba2['!cols'] = [18, 10, 12, 30, 12, 14, 80, 16].map((wch) => ({ wch }))
  XLSX.utils.book_append_sheet(livro, aba2, 'Alterações')
  const dia = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(livro, `Inventario_${String(nomeInventario || '').replace(/[^\w-]+/g, '_').slice(0, 70)}_${dia}.xlsx`)
}

// ---------------------------------------------------------------- relatório por endereço e andar (28/12/2026)
// Esperado = onde a peça estava na carga (endereço ANTES da 1ª alteração); encontrado = onde está agora, conferida.
// Endereço antigo da planilha: "5,6M/SERRA/CENTRO/7º" -> prateleira "5,6M SERRA", andar 7, posição CENTRO (tem vírgula: não separa).
const ANTIGO = /^\s*5[,.]6\w*\s*\//i
const POSICAO = { SER: 'SERRA', CETRO: 'CENTRO', TORRES: 'TO' }
function localAntigo(e) {
  const p = String(e).toUpperCase().split('/').map((x) => POSICAO[x.trim()] || x.trim()).filter(Boolean)
  const andar = (String(e).match(/(\d+)\s*[º°o]?\s*$/i) || [])[1] || ''
  const lado = p.find((x) => x === 'SERRA' || x === 'MAR') || '?'
  const pos = p.find((x) => ['AS', 'CENTRO', 'TO'].includes(x)) || '?'
  return { prat: `5,6M ${lado}`, andar, vao: `5,6M/${lado}/${pos}/${andar}º` }
}
const vaoDe = (e) => (ANTIGO.test(String(e || '')) ? localAntigo(e).vao : String(e || '').split(/[,;]/)[0].trim().toUpperCase())
const local = (e) => {
  if (ANTIGO.test(String(e || ''))) return localAntigo(e)
  const v = vaoDe(e)
  if (!v) return { prat: 'SEM ENDEREÇO', andar: '', vao: '' }
  return { prat: prateleiraDe(v) || v, andar: andarDe(v) || '', vao: v }
}
const nao_achada = (i) => Object.keys(i.c || {}).length > 0 && !conferida(i)

/** Resultado da peça: Conferida no lugar / Conferida em outro endereço / Não achada / Falta conferir / Nova (Radar). */
function resultado(i, esperado) {
  const nova = i.origem === 'RADAR' || !i.oracle_id
  if (nova) return conferida(i) ? 'Nova (cadastrada no Radar)' : 'Nova, falta conferir'
  if (conferida(i)) return vaoDe(esperado) === vaoDe(i.endereco) ? 'Conferida no lugar' : 'Conferida em outro endereço'
  if (nao_achada(i)) return 'Não achada'
  return 'Falta conferir'
}

export async function exportarPorEndereco(itens, nomeInventario, alteracoes = []) {
  const dup = possiveisDuplicadas(itens)
  const orig = valoresOriginais(alteracoes)
  const linhasDet = []
  const novoTot = () => ({ esperadas: 0, noLugar: 0, saiu: 0, chegou: 0, novas: 0, naoAchadas: 0, faltam: 0, dup: 0, m2Esp: 0, m2Enc: 0 })
  const porVao = new Map(), porAndar = new Map()
  const soma = (mapa, chave, loc, f) => { if (!mapa.has(chave)) mapa.set(chave, { loc, t: novoTot() }); f(mapa.get(chave).t) }
  const em = (loc, f) => { soma(porVao, loc.vao || loc.prat, loc, f); soma(porAndar, loc.prat + '|' + loc.andar, loc, f) }

  for (const i of itens) {
    const o = orig.get(i.id) || {}
    const espTxt = 'endereco' in o ? o.endereco : i.endereco
    const nova = i.origem === 'RADAR' || !i.oracle_id
    const res = resultado(i, espTxt)
    const m2 = metragem(i).m2 || 0
    const lEsp = local(espTxt), lAtu = local(i.endereco)
    if (!nova) em(lEsp, (t) => {
      t.esperadas++; t.m2Esp += m2
      if (res === 'Conferida no lugar') t.noLugar++
      else if (res === 'Conferida em outro endereço') t.saiu++
      else if (res === 'Não achada') t.naoAchadas++
      else t.faltam++
    })
    if (res === 'Conferida no lugar') em(lAtu, (t) => { t.m2Enc += m2 })
    if (res === 'Conferida em outro endereço') em(lAtu, (t) => { t.chegou++; t.m2Enc += m2 })
    if (nova) em(lAtu, (t) => { t.novas++; if (conferida(i)) t.m2Enc += m2 })
    if (dup.has(i.id)) em(lAtu, (t) => { t.dup++ })
    linhasDet.push([lAtu.prat, lAtu.andar, lAtu.vao, res, espTxt || '', i.endereco || '', i.desc_categoria || i.categoria, i.cd_material, i.descricao, i.complemento, i.identificador, i.lote,
      i.cliente_nome, metragem(i).m2, gramatura(i), cfm(i), sit(i.c?.[1]), sit(i.c?.[2]), sit(i.c?.[3]), dup.get(i.id) || null, semInformacao(i) ? 'Sim' : '', i.observacao])
  }
  linhasDet.sort((a, b) => chaveEndereco(a[5] || a[0]).localeCompare(chaveEndereco(b[5] || b[0])) || String(a[8]).localeCompare(String(b[8]), 'pt-BR'))

  const r2 = (v) => Math.round(v * 100) / 100
  const colsTot = ['Esperadas (carga)', 'Conferidas no lugar', 'Saíram (achadas em outro endereço)', 'Chegaram de outro endereço', 'Novas (cadastradas no Radar)',
    'Encontradas aqui (total)', 'Não achadas', 'Faltam conferir', 'Possíveis duplicadas', 'm² esperado', 'm² encontrado', '% conferido']
  const valTot = (t) => [t.esperadas, t.noLugar, t.saiu, t.chegou, t.novas, t.noLugar + t.chegou + t.novas, t.naoAchadas, t.faltam, t.dup, r2(t.m2Esp), r2(t.m2Enc),
    t.esperadas ? Math.round(((t.noLugar + t.saiu + t.naoAchadas) / t.esperadas) * 100) / 100 : null]
  const ordenar = (m) => [...m.values()].sort((a, b) => chaveEndereco(a.loc.vao || a.loc.prat).localeCompare(chaveEndereco(b.loc.vao || b.loc.prat)))
  const andares = [...porAndar.values()].sort((a, b) => a.loc.prat.localeCompare(b.loc.prat, 'pt-BR', { numeric: true }) || String(a.loc.andar).localeCompare(String(b.loc.andar), 'pt-BR', { numeric: true }))
  const geral = novoTot()
  for (const { t } of andares) for (const k of Object.keys(geral)) geral[k] += t[k]

  const XLSX = await import('xlsx')
  const livro = XLSX.utils.book_new()
  const aba = (nome, titulos, linhas, larg) => {
    const a = XLSX.utils.aoa_to_sheet([titulos, ...linhas])
    a['!cols'] = titulos.map((t, k) => ({ wch: larg?.[k] || Math.max(10, Math.min(36, t.length + 2)) }))
    a['!autofilter'] = { ref: XLSX.utils.encode_range({ r: 0, c: 0 }, { r: linhas.length, c: titulos.length - 1 }) }
    a['!freeze'] = { xSplit: 0, ySplit: 1 }
    XLSX.utils.book_append_sheet(livro, a, nome)
  }
  aba('Resumo por andar', ['Prateleira / local', 'Andar', ...colsTot],
    [...andares.map(({ loc, t }) => [loc.prat, loc.andar || '(sem andar)', ...valTot(t)]), ['TOTAL', '', ...valTot(geral)]])
  aba('Por endereço', ['Prateleira / local', 'Andar', 'Endereço (1º vão)', ...colsTot],
    ordenar(porVao).map(({ loc, t }) => [loc.prat, loc.andar || '(sem andar)', loc.vao || '(sem endereço)', ...valTot(t)]))
  aba('Detalhe', ['Prateleira / local', 'Andar', 'Endereço (1º vão)', 'Resultado', 'Endereço esperado (carga)', 'Endereço encontrado (atual)', 'Categoria', 'Material', 'Descrição', 'Complemento',
    'Identificador', 'Lote/registro', 'Cliente', 'Metragem (m²)', 'Gramatura', 'CFM', 'C1', 'C2', 'C3', 'Possível duplicada (grupo)', 'Sem lote/identificador', 'Observação'], linhasDet)
  const dupLinhas = linhasDet.filter((l) => l[19]).sort((a, b) => a[19] - b[19])
  aba('Possíveis duplicadas', ['Prateleira / local', 'Andar', 'Endereço (1º vão)', 'Resultado', 'Endereço esperado (carga)', 'Endereço encontrado (atual)', 'Categoria', 'Material', 'Descrição', 'Complemento',
    'Identificador', 'Lote/registro', 'Cliente', 'Metragem (m²)', 'Gramatura', 'CFM', 'C1', 'C2', 'C3', 'Grupo', 'Sem lote/identificador', 'Observação'], dupLinhas)
  const dia = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(livro, `Inventario_por_endereco_${String(nomeInventario || '').replace(/[^\w-]+/g, '_').slice(0, 50)}_${dia}.xlsx`)
}
