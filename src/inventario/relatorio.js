// Inventário: relatório para exportar (Excel) e peças possivelmente duplicadas.
// Pedido 28/12/2026: gramatura ("1400 gr") e CFM ("261,1 cfm") anotados na observação viram colunas;
// peça dobrada pode ter sido lançada de novo: sem lote/identificador, não conferida e com a mesma medida de outra = "possível duplicada".
import { andar as andarDe, chaveEndereco, medidasCarac, nomeCliente, prateleira as prateleiraDe } from './busca'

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
    'ANTES: Material', 'ANTES: Endereço', 'ANTES: Lote', 'ANTES: Cliente', 'ANTES: Pedido', 'ANTES: Comprimento', 'ANTES: Largura', 'ANTES: Gramatura', 'ANTES: CFM', 'Obs. alterada', 'Alterações (todas)',
    'Cliente no cadastro', 'Cidade', 'UF', 'Representante (cód.)',
    'Contado C1', 'Pesos C1', 'Contado C2', 'Pesos C2', 'Contado C3', 'Pesos C3']
  const n = (v) => (v == null || v === '' ? null : Number(v))
  const linhas = itens.map((i) => {
    const mt = metragem(i), o = orig.get(i.id) || {}
    return [situacao(i), i.desc_categoria || i.categoria, i.cd_material, i.descricao, i.complemento, i.identificador, i.lote,
      i.cliente_codigo, nomeCliente(i), i.pedido, n(i.comprimento), n(i.largura), n(i.quantidade), i.unidade, mt.m2, mt.ml, gramatura(i), cfm(i), i.configurador, caracGramatura(i), caracCfm(i), i.cd_carac, i.endereco,
      sit(i.c?.[1]), sit(i.c?.[2]), sit(i.c?.[3]), dup.get(i.id) || null, semInformacao(i) ? 'Sim' : '', i.origem, i.cadastrar_cigam ? 'Sim' : '', i.observacao,
      ant(i, 'material', [i.cd_material, i.descricao].filter(Boolean).join(' ')), ant(i, 'endereco', i.endereco), ant(i, 'lote', i.lote), ant(i, 'cliente', i.cliente_codigo), ant(i, 'pedido', i.pedido),
      ant(i, 'comprimento', n(i.comprimento)), ant(i, 'largura', n(i.largura)), ant(i, 'gramatura', gramatura(i)), ant(i, 'cfm', cfm(i)), o.obs ? 'Sim' : '', (porItem.get(i.id) || []).join(' | '),
      i.cli?.cliente || (i.cliente_codigo ? 'código não está no cadastro do Radar' : ''), i.cli?.cidade, i.cli?.uf, i.cli?.codigo_representante,
      ...[1, 2, 3].flatMap((k) => [i.c?.[k]?.achou ? n(i.c[k].quantidade) : null, (i.pes?.[k] || []).map((p) => Number(p.peso).toLocaleString('pt-BR', { maximumFractionDigits: 3 })).join(' + ')])]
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
  const lado = p.find((x) => x === 'SERRA' || x === 'MAR') || 'sem lado'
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
const naoAchada = (i) => Object.keys(i.c || {}).length > 0 && !conferida(i)
const ehNova = (i) => i.origem === 'RADAR' || !i.oracle_id
/** Uma situação só por peça (pela última leitura): Conferida / Não achada / Falta conferir; "Nova" quando cadastrada no Radar. */
function situacaoPeca(i) {
  if (conferida(i)) return ehNova(i) ? 'Nova (Radar)' : 'Conferida'
  return naoAchada(i) ? 'Não achada' : 'Falta conferir'
}
const COR = { 'Conferida': 'FFC6EFCE', 'Nova (Radar)': 'FFBDD7EE', 'Falta conferir': 'FFFFEB9C', 'Não achada': 'FFFFC7CE' }

/**
 * Relatório por endereço (v2, 28/12/2026 - o 1º ficou confuso): tudo pelo endereço ATUAL da peça.
 * Resumo (prateleira x andar, com subtotal), Por endereço (lista de percurso com faixa por prateleira/andar),
 * Faltam conferir e Possíveis duplicadas (por grupo). O endereço da carga só aparece como informação quando mudou.
 */
export async function exportarPorEndereco(itens, nomeInventario, alteracoes = []) {
  const dup = possiveisDuplicadas(itens)
  const orig = valoresOriginais(alteracoes)
  const peca = itens.map((i) => {
    const l = local(i.endereco), o = orig.get(i.id) || {}
    const antes = 'endereco' in o && vaoDe(o.endereco) !== vaoDe(i.endereco) ? (o.endereco || 'sem endereço') : ''
    const m = medidaCm(i), mt = metragem(i)
    return { i, l, sit: situacaoPeca(i), antes, dup: dup.get(i.id) || null, m2: mt.m2,
      medida: m ? `${(m.co / 100).toLocaleString('pt-BR')} x ${(m.la / 100).toLocaleString('pt-BR')}` : '' }
  })
  const nomePrat = (l) => (l.prat.startsWith('5,6M') ? `${l.prat} (endereço antigo)` : l.prat)
  const grupo = (l) => (/^P\d+$/.test(l.prat) ? 0 : l.prat.startsWith('5,6M') ? 1 : l.prat === 'SEM ENDEREÇO' ? 3 : 2)
  const ordem = (a, b) => grupo(a.l) - grupo(b.l) || a.l.prat.localeCompare(b.l.prat, 'pt-BR', { numeric: true })
    || String(a.l.andar).localeCompare(String(b.l.andar), 'pt-BR', { numeric: true }) || chaveEndereco(a.l.vao).localeCompare(chaveEndereco(b.l.vao)) || String(a.i.descricao).localeCompare(String(b.i.descricao), 'pt-BR')
  peca.sort(ordem)

  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook()
  const fino = { style: 'thin', color: { argb: 'FFBFBFBF' } }
  const borda = { top: fino, bottom: fino, left: fino, right: fino }
  const pinta = (row, argb, bold) => row.eachCell({ includeEmpty: true }, (c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } }; if (bold) c.font = { bold: true, color: { argb: argb === 'FF1F4E78' ? 'FFFFFFFF' : 'FF000000' } }; c.border = borda })
  const titulo = (ws, texto, ncol) => {
    ws.mergeCells(1, 1, 1, ncol); const c = ws.getCell(1, 1); c.value = texto; c.font = { bold: true, size: 14 }
    ws.mergeCells(2, 1, 2, ncol); ws.getCell(2, 1).value = `Gerado em ${new Date().toLocaleString('pt-BR')} · ${itens.length} peças`
    ws.getCell(2, 1).font = { italic: true, color: { argb: 'FF666666' } }
  }
  const cabecalho = (ws, cols) => { const r = ws.addRow(cols.map((c) => c[0])); pinta(r, 'FF1F4E78', true); ws.views = [{ state: 'frozen', ySplit: 3 }]; cols.forEach((c, k) => { ws.getColumn(k + 1).width = c[1] }) }

  // ---- Resumo
  const ws = wb.addWorksheet('Resumo')
  const colR = [['Prateleira / local', 24], ['Andar', 8], ['Peças', 9], ['Conferidas', 11], ['Faltam conferir', 14], ['Não achadas', 12], ['Novas (Radar)', 13], ['Possíveis duplicadas', 18], ['m²', 11], ['% pronto', 10]]
  titulo(ws, `Inventário por endereço · ${nomeInventario || ''}`, colR.length); cabecalho(ws, colR)
  const conta = (lista) => {
    const n = (s) => lista.filter((x) => x.sit === s).length
    const conf = n('Conferida') + n('Nova (Radar)'), nao = n('Não achada')
    return [lista.length, conf, n('Falta conferir'), nao, n('Nova (Radar)'), lista.filter((x) => x.dup).length,
      Math.round(lista.reduce((t, x) => t + (x.m2 || 0), 0) * 100) / 100, lista.length ? (conf + nao) / lista.length : 0]
  }
  const linhaResumo = (rot, andar, lista, cor) => {
    const r = ws.addRow([rot, andar, ...conta(lista)]); r.getCell(10).numFmt = '0%'; r.getCell(9).numFmt = '#,##0.00'
    if (cor) pinta(r, cor, true); else r.eachCell({ includeEmpty: true }, (c) => { c.border = borda })
    const falta = r.getCell(5); if (!cor && falta.value > 0) falta.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COR['Falta conferir'] } }
    const nao = r.getCell(6); if (!cor && nao.value > 0) nao.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COR['Não achada'] } }
  }
  const prats = [...new Set(peca.map((x) => x.l.prat))]
  for (const p of prats) {
    const daP = peca.filter((x) => x.l.prat === p)
    const andares = [...new Set(daP.map((x) => x.l.andar))]
    const rot = nomePrat(daP[0].l)
    if (andares.length > 1 || andares[0]) for (const a of andares) linhaResumo(rot, a || '-', daP.filter((x) => x.l.andar === a))
    linhaResumo(`Total ${rot}`, '', daP, 'FFD9E1F2')
  }
  linhaResumo('TOTAL GERAL', '', peca, 'FFA9C4EB')
  ws.addRow([])
  ws.addRow(['Legenda: Conferidas = achadas (inclui as novas cadastradas no Radar). % pronto = conferidas + não achadas sobre o total.'])
  ws.addRow(['"Endereço antigo" = peça ainda com o local da planilha (5,6M/SERRA...): ainda não passou para P1..P5.'])

  // ---- lista com faixa por prateleira/andar
  const colL = [['Endereço', 26], ['Situação', 15], ['Material', 12], ['Descrição', 38], ['Complemento', 22], ['Lote / registro', 16], ['Cód. cliente', 11], ['Cliente', 34], ['Cidade / UF', 22], ['Medida (m)', 14], ['m²', 10],
    ['Gramatura', 10], ['CFM', 8], ['Possível duplicada', 16], ['Estava em (carga)', 24], ['Observação', 40]]
  const lista = (nome, linhas, faixa) => {
    const w = wb.addWorksheet(nome); titulo(w, `${nome} · ${nomeInventario || ''} (${linhas.length} peças)`, colL.length); cabecalho(w, colL)
    let atual = null
    for (const x of linhas) {
      const f = faixa(x)
      if (f !== atual) { atual = f; const r = w.addRow([f]); w.mergeCells(r.number, 1, r.number, colL.length); pinta(r, 'FFD9E1F2', true) }
      const i = x.i
      const r = w.addRow([i.endereco || 'sem endereço', x.sit, i.cd_material, i.descricao, i.complemento, i.lote, i.cliente_codigo, nomeCliente(i), [i.cli?.cidade, i.cli?.uf].filter(Boolean).join(' / '), x.medida, x.m2, gramatura(i), cfm(i),
        x.dup ? `grupo ${x.dup}` : '', x.antes, i.observacao])
      r.eachCell({ includeEmpty: true }, (c) => { c.border = borda; c.alignment = { vertical: 'top', wrapText: c.col === 4 || c.col === 8 || c.col === 16 } })
      r.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COR[x.sit] } }
      if (x.dup) r.getCell(14).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8CBAD' } }
      r.getCell(11).numFmt = '#,##0.00'
    }
  }
  const faixaEnd = (x) => `${nomePrat(x.l)}${x.l.andar ? ` · andar ${x.l.andar}` : ''}`
  lista('Por endereço', peca, faixaEnd)
  lista('Faltam conferir', peca.filter((x) => x.sit === 'Falta conferir'), faixaEnd)
  const dups = peca.filter((x) => x.dup).sort((a, b) => a.dup - b.dup || ordem(a, b))
  lista('Possíveis duplicadas', dups, (x) => `Grupo ${x.dup} · medida ${x.medida} m · ${dups.filter((y) => y.dup === x.dup).length} peças`)

  const buf = await wb.xlsx.writeBuffer()
  const dia = new Date().toISOString().slice(0, 10)
  const nome = `Inventario_por_endereco_${String(nomeInventario || '').replace(/[^\w-]+/g, '_').slice(0, 50)}_${dia}.xlsx`
  if (typeof document === 'undefined') return { nome, buf }   // teste fora do navegador
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
