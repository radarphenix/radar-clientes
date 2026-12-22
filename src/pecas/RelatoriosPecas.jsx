import { useEffect, useMemo, useState } from 'react'
import { FileSpreadsheet, FileText } from 'lucide-react'
import { movimentosDoPeriodo } from './api'
import { RELATORIOS, montar } from './dadosPecas'
import { diaLocal, baixarExcel, baixarPdf } from '../equipamentos/dadosRelatorios'

const NA_TELA = 200

export default function RelatoriosPecas({ dados, lugares, usuario }) {
  const [tipo, setTipo] = useState('local')
  const [onde, setOnde] = useState('')
  const [de, setDe] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 30); return diaLocal(d) })
  const [ate, setAte] = useState(() => diaLocal(new Date()))
  const [lidos, setLidos] = useState({ chave: '', lista: [] })
  const [erro, setErro] = useState('')
  const [gerando, setGerando] = useState(false)
  const r = RELATORIOS[tipo]

  const periodoOk = !!de && !!ate && de <= ate
  const chave = `${de}|${ate}`
  useEffect(() => {
    if (!r.periodo || !periodoOk) return
    let vivo = true
    movimentosDoPeriodo(de, ate).then((lista) => { if (vivo) { setLidos({ chave, lista }); setErro('') } }).catch((e) => vivo && setErro(e.message))
    return () => { vivo = false }
  }, [r.periodo, periodoOk, de, ate, chave])

  const carregando = r.periodo && periodoOk && lidos.chave !== chave && !erro
  const tabela = useMemo(() => {
    if (r.periodo) {
      if (!periodoOk || lidos.chave !== chave) return montar(tipo, [])
      const porId = new Map(dados.pecas.map((p) => [p.id, p]))
      return montar(tipo, lidos.lista.filter((m) => porId.has(m.peca_id)).map((m) => ({ ...m, peca: porId.get(m.peca_id) })))
    }
    return montar(tipo, r.linhas(dados.pecas, { onde }))
  }, [r, tipo, dados, onde, lidos, chave, periodoOk])

  const br = (d) => d.split('-').reverse().join('/')
  const filtro = r.periodo ? `De ${br(de)} a ${br(ate)}` : r.filtroOnde && onde ? lugares.find((l) => l.k === onde)?.nome : ''
  async function gerar(fn) {
    setErro(''); setGerando(true)
    try { await fn() } catch (e) { setErro(`Não foi possível gerar o arquivo: ${e.message}`) }
    setGerando(false)
  }
  const parado = gerando || carregando || !tabela.linhas.length

  return (
    <div className="painel iq-raiz mq-raiz eq-raiz">
      <div className="mq-form-topo"><h2>Relatórios de peças</h2></div>
      <div className="eq-rel-filtros">
        <label className="mq-campo"><span>Relatório</span>
          <select className="iq-select" value={tipo} onChange={(e) => { setTipo(e.target.value); setErro('') }}>{Object.entries(RELATORIOS).map(([k, x]) => <option key={k} value={k}>{x.nome}</option>)}</select></label>
        {r.filtroOnde && <label className="mq-campo"><span>Onde está</span>
          <select className="iq-select" value={onde} onChange={(e) => setOnde(e.target.value)}><option value="">Todos</option>{lugares.map((l) => <option key={l.k} value={l.k}>{l.nome}</option>)}</select></label>}
        {r.periodo && <>
          <label className="mq-campo"><span>De</span><input type="date" value={de} max={ate} onChange={(e) => setDe(e.target.value)} /></label>
          <label className="mq-campo"><span>Até</span><input type="date" value={ate} min={de} onChange={(e) => setAte(e.target.value)} /></label>
        </>}
        <div className="eq-acoes">
          <button type="button" className="iq-btn sec" disabled={parado} onClick={() => gerar(() => baixarExcel(r.nome, tabela, 'Peças'))}><FileSpreadsheet size={17} /> Excel</button>
          <button type="button" className="iq-btn sec" disabled={parado} onClick={() => gerar(() => baixarPdf(r.nome, filtro, tabela, usuario, 'Peças'))}><FileText size={17} /> PDF</button>
        </div>
      </div>
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      {r.periodo && !periodoOk && <p className="mq-dica">Informe as duas datas, com a primeira antes da segunda.</p>}
      {carregando ? <p className="mq-dica">Carregando...</p> : !tabela.linhas.length ? <div className="iq-vazio"><p>Nada a mostrar neste relatório.</p></div> : (
        <div className="mq-tabela-rolagem">
          <table className="mq-tabela">
            <thead><tr>{tabela.titulos.map((t) => <th key={t}>{t}</th>)}</tr></thead>
            <tbody>{tabela.linhas.slice(0, NA_TELA).map((l, i) => <tr key={i}>{l.map((v, j) => <td key={j} data-rotulo={tabela.titulos[j]}>{v}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      <p className="iq-rodape-lista">{tabela.linhas.length} linha(s){tabela.linhas.length > NA_TELA ? `; a tela mostra as primeiras ${NA_TELA}, o Excel e o PDF trazem todas` : ''}</p>
    </div>
  )
}
