// Relatórios de Equipamentos: contas puras (testadas em tests/equipamentos-relatorios.test.js) e saída em Excel e PDF.
import { quando, fabricanteModelo } from './textos.js'

const DIA = 86400000
const dataBr = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '')
const estado = (u) => ({ EM_USO: 'Em uso', MANUTENCAO: 'Em manutenção', BAIXADO: 'Baixada' })[u.estado]
export const diaLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const inicioDoDia = (t) => new Date(`${diaLocal(new Date(t))}T00:00:00`).getTime()
const diasDesde = (quandoFoi, agora) => Math.round((inicioDoDia(agora) - inicioDoDia(quandoFoi)) / DIA)

// [título, valor, largura no PDF em cm]
const MAQUINA = [['Máquina', (u) => u.equipamento.descricao, 5.6], ['Fabricante / modelo', (u) => fabricanteModelo(u.equipamento), 4.2],
  ['Nº de série', (u) => u.numero_serie, 3.6], ['Plaqueta', (u) => u.plaqueta, 2.6]]
const ONDE = ['Onde está', (u) => u.onde + (u.pessoaInativa ? ' (desativado)' : ''), 3.8]
const INFORMADO = [['Informado por', (u) => u.informado_por_nome, 3.4], ['Em', (u) => quando(u.local_em), 3.2]]
const TITULO_MOV = { CADASTRO: 'Cadastro', MUDANCA: 'Mudança', CONFIRMACAO: 'Confirmação', ALTERACAO: 'Alteração', BAIXA: 'Baixa', REATIVACAO: 'Reativação' }

const porNome = (a, b) => a.equipamento.descricao.localeCompare(b.equipamento.descricao, 'pt-BR')
  || String(a.numero_serie || a.plaqueta).localeCompare(String(b.numero_serie || b.plaqueta), 'pt-BR', { numeric: true })
const ativa = (u) => u.estado !== 'BAIXADO'

export const RELATORIOS = {
  local: { nome: 'Por local ou pessoa', filtroOnde: true, colunas: [ONDE, ...MAQUINA, ['Estado', estado, 2.6], ...INFORMADO],
    linhas: (us, { onde }) => us.filter((u) => ativa(u) && (!onde || u.chaveOnde === onde)).sort((a, b) => a.onde.localeCompare(b.onde, 'pt-BR') || porNome(a, b)) },
  confirmar: { nome: 'Sem confirmação do local', dias: 'Há mais de (dias)', padrao: 90, colunas: [...MAQUINA, ONDE, ...INFORMADO, ['Dias', (u, agora) => diasDesde(u.local_em, agora), 1.4]],
    linhas: (us, { dias, agora }) => us.filter((u) => ativa(u) && diasDesde(u.local_em, agora) > dias).sort((a, b) => new Date(a.local_em) - new Date(b.local_em)) },
  garantia: { nome: 'Garantia a vencer', dias: 'Nos próximos (dias)', padrao: 60, colunas: [...MAQUINA, ONDE, ['Compra', (u) => dataBr(u.data_compra), 2.3], ['Nota fiscal', (u) => u.nota_fiscal, 2.4], ['Garantia até', (u) => dataBr(u.garantia_ate), 2.3]],
    linhas: (us, { dias, agora }) => {
      const hoje = diaLocal(new Date(agora)), fim = new Date(inicioDoDia(agora)); fim.setDate(fim.getDate() + dias)
      return us.filter((u) => ativa(u) && u.garantia_ate >= hoje && u.garantia_ate <= diaLocal(fim)).sort((a, b) => a.garantia_ate.localeCompare(b.garantia_ate) || porNome(a, b))
    } },
  foto: { nome: 'Sem foto', colunas: [...MAQUINA, ONDE, ...INFORMADO], linhas: (us) => us.filter((u) => ativa(u) && u.semFoto).sort(porNome) },
  baixadas: { nome: 'Baixadas', colunas: [...MAQUINA, ['Motivo', (u) => u.baixa_motivo, 6], ['Baixada por', (u) => u.baixa_por_nome, 3], ['Em', (u) => quando(u.baixa_em), 3]],
    linhas: (us) => us.filter((u) => !ativa(u)).sort((a, b) => new Date(b.baixa_em) - new Date(a.baixa_em)) },
  movimentos: { nome: 'Movimentações', periodo: true, colunas: [['Data', (m) => quando(m.registrado_em), 3.1], ...MAQUINA.slice(0, 1).map(([t, f]) => [t, (m) => f(m.unidade), 4.4]),
    ['Série / plaqueta', (m) => m.unidade.numero_serie || m.unidade.plaqueta, 3], ['Tipo', (m) => TITULO_MOV[m.tipo] || m.tipo, 2.3], ['De', (m) => m.de, 2.9], ['Para', (m) => m.para, 2.9],
    ['Informado por', (m) => m.informado_por_nome, 2.7], ['Registrado por', (m) => m.registrado_por_nome, 2.7], ['Detalhe', (m) => [m.detalhe, m.observacao].filter(Boolean).join(' · '), 3.6]] },
}

/** Tabela pronta (títulos e textos) a partir das linhas do relatório. */
export function montar(tipo, linhas, agora = Date.now()) {
  const c = RELATORIOS[tipo].colunas
  return { titulos: c.map((x) => x[0]), larguras: c.map((x) => x[2]), linhas: linhas.map((l) => c.map((x) => x[1](l, agora) ?? '')) }
}

const arquivo = (nome, ext, modulo) => `${modulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')}-${nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${diaLocal(new Date())}.${ext}`

export async function baixarExcel(nome, tabela, modulo = 'Equipamentos') {
  const XLSX = await import('xlsx')
  const aba = XLSX.utils.aoa_to_sheet([tabela.titulos, ...tabela.linhas])
  aba['!cols'] = tabela.titulos.map((t, i) => ({ wch: Math.min(60, Math.max(t.length, ...tabela.linhas.map((l) => String(l[i]).length)) + 2) }))
  aba['!autofilter'] = { ref: XLSX.utils.encode_range({ r: 0, c: 0 }, { r: tabela.linhas.length, c: tabela.titulos.length - 1 }) }
  const livro = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(livro, aba, nome.slice(0, 31))
  XLSX.writeFile(livro, arquivo(nome, 'xlsx', modulo))
}

async function logo() {
  const blob = await (await fetch('/inspecao/logo_phenix.png')).blob()
  const url = await new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(blob) })
  const img = new Image(); img.src = url; await img.decode()
  return { url, proporcao: img.naturalHeight / img.naturalWidth }
}

export async function baixarPdf(nome, filtro, tabela, usuario, modulo = 'Equipamentos') {
  const { jsPDF } = await import('jspdf')
  const marca = await logo().catch(() => null)
  const pdf = new jsPDF({ unit: 'cm', format: 'a4', orientation: 'landscape' })
  const ESQ = 1, LARG = 27.7, FIM = 19.4, soma = tabela.larguras.reduce((a, b) => a + b, 0)
  const larg = tabela.larguras.map((l) => (l * LARG) / soma)
  const limpo = (v) => String(v).replaceAll('→', 'para').replace(/[^\u0020-\u00ff\n]/g, '')   // a fonte do PDF só tem latim
  let y
  const topo = () => {
    if (marca) pdf.addImage(marca.url, 'PNG', ESQ, 0.8, 1.2 / marca.proporcao, 1.2)
    pdf.setTextColor(15, 23, 42).setFont('helvetica', 'bold').setFontSize(14).text(limpo(`${modulo} - ${nome}`), ESQ + LARG, 1.3, { align: 'right' })
    pdf.setFont('helvetica', 'normal').setFontSize(9).text(limpo([filtro, `${tabela.linhas.length} linha(s)`].filter(Boolean).join(' - ')), ESQ + LARG, 1.9, { align: 'right' })
    y = 2.5
    pdf.setFillColor(0, 74, 173).rect(ESQ, y, LARG, 0.7, 'F').setTextColor(255, 255, 255).setFont('helvetica', 'bold').setFontSize(8)
    let x = ESQ
    tabela.titulos.forEach((t, i) => { pdf.text(limpo(t), x + 0.12, y + 0.46); x += larg[i] })
    y += 0.7
    pdf.setTextColor(31, 47, 70).setFont('helvetica', 'normal').setDrawColor(200, 212, 228).setLineWidth(0.015)
  }
  topo()
  for (const l of tabela.linhas) {
    const textos = l.map((v, i) => pdf.splitTextToSize(limpo(v), larg[i] - 0.24))
    const alt = Math.max(...textos.map((t) => t.length)) * 0.36 + 0.26
    if (y + alt > FIM) { pdf.addPage(); topo() }
    let x = ESQ
    textos.forEach((t, i) => { pdf.text(t, x + 0.12, y + 0.4); x += larg[i] })
    y += alt
    pdf.line(ESQ, y, ESQ + LARG, y)
  }
  const n = pdf.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i).setFontSize(8).setTextColor(100, 116, 139).text(limpo(`Emitido em ${quando(new Date())} por ${usuario}`), ESQ, 20.2)
    pdf.text(`Página ${i} de ${n}`, ESQ + LARG, 20.2, { align: 'right' })
  }
  pdf.save(arquivo(nome, 'pdf', modulo))
}
