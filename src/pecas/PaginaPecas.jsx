import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, ClipboardList, Package, Plus, Search } from 'lucide-react'
import '../inspecao/inspecao.css'
import '../maquinas/maquinas.css'
import '../equipamentos/equipamentos.css'
import './pecas.css'
import { carregar, urlFoto } from './api'
import { nota } from '../equipamentos/parecidos'
import { Foto } from '../equipamentos/Partes'
import { qtd } from './dadosPecas'
import FormularioPeca from './FormularioPeca.jsx'
import FichaPeca from './FichaPeca.jsx'
import Movimentar from './Movimentar.jsx'
import RelatoriosPecas from './RelatoriosPecas.jsx'
import { definirGuardaSaida } from '../saidaProtegida'

const codigo = (t) => String(t || '').replace(/\s/g, '').toUpperCase()
const PENDENCIAS = [
  ['minimo', 'Abaixo do mínimo', (p) => p.abaixo],
  ['zerada', 'Sem quantidade', (p) => p.ativo && !p.total],
  ['foto', 'Sem foto', (p) => p.ativo && p.semFoto],
  ['inativo', 'Com usuário desativado', (p) => p.ativo && p.pessoaInativa],
  ['inativas', 'Inativas', (p) => !p.ativo],
]

/** Patrimônio -> Peças. Tela aberta (no histórico do navegador): null = pesquisa | {t:'nova'} | {t:'ficha'|'editar', id} | {t:'relatorios'}. */
export default function PaginaPecas({ usuarioId, usuarioNome, podeMovimentar, podeEditar, podeAjustar, irParaLista = 0 }) {
  const permissoes = useMemo(() => ({ podeMovimentar, podeEditar, podeAjustar }), [podeMovimentar, podeEditar, podeAjustar])
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [busca, setBusca] = useState('')
  const [onde, setOnde] = useState('')
  const [pendenciaEscolhida, setPendencia] = useState('')
  const [movendo, setMovendo] = useState(null)   // { id, tipo, origem }
  const [tela, setTela] = useState(() => history.state?.pecaTela ?? null)

  const recarregar = useCallback(async () => {
    try { const d = await carregar(); setDados(d); setErro(''); return d } catch (e) { setErro(e.message); return null }
  }, [])
  useEffect(() => { Promise.resolve().then(recarregar) }, [recarregar])

  const alterado = useRef(false)
  const telaRef = useRef(tela)
  useEffect(() => { telaRef.current = tela; window.scrollTo({ top: 0 }) }, [tela])
  const aoAlterar = useCallback((v) => { alterado.current = v }, [])
  const podeSair = () => !alterado.current || window.confirm('Há alterações sem salvar. Sair mesmo assim?')
  useEffect(() => {
    const aoVoltar = () => {
      if (!podeSair()) { history.pushState({ ...history.state, pecaTela: telaRef.current }, ''); return }
      alterado.current = false
      setMovendo(null)
      setTela(history.state?.pecaTela ?? null)
    }
    const aoFechar = (e) => { if (alterado.current) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('popstate', aoVoltar); window.addEventListener('beforeunload', aoFechar)
    return () => { window.removeEventListener('popstate', aoVoltar); window.removeEventListener('beforeunload', aoFechar) }
  }, [])
  const emTela = !!tela
  useEffect(() => (emTela ? definirGuardaSaida(() => { if (!podeSair()) return false; alterado.current = false; return true }) : undefined), [emTela])
  const cliqueVisto = useRef(irParaLista)
  useEffect(() => {
    if (irParaLista === cliqueVisto.current) return
    cliqueVisto.current = irParaLista
    if (!telaRef.current || !podeSair()) return
    alterado.current = false
    history.replaceState({ ...history.state, pecaTela: null }, '')
    Promise.resolve().then(() => setTela(null))
  }, [irParaLista])
  const abrir = (t) => { setAviso(''); history.pushState({ ...history.state, pecaTela: t }, ''); setTela(t) }
  const trocar = (t) => { history.replaceState({ ...history.state, pecaTela: t }, ''); setTela(t) }
  const movimentar = (p, tipo, origem) => setMovendo({ id: p.id, tipo, origem })

  const pendencias = useMemo(() => PENDENCIAS.map(([k, n, f]) => [k, n, dados?.pecas.filter(f).length || 0]).filter((p) => p[2]), [dados])
  const pendencia = pendencias.some((p) => p[0] === pendenciaEscolhida) ? pendenciaEscolhida : ''
  const visiveis = useMemo(() => {
    if (!dados) return []
    const t = busca.trim(), c = codigo(t), filtro = PENDENCIAS.find((p) => p[0] === pendencia)?.[2]
    return dados.pecas
      .filter((p) => (!onde || p.saldos.some((s) => s.chave === onde)) && (filtro ? filtro(p) : p.ativo))
      .map((p) => ({ p, n: !t ? 1 : codigo(p.codigo).includes(c) || codigo(p.referencia).includes(c) || (c.length >= 3 && p.series.some((s) => codigo(s.numero_serie).includes(c))) ? 2 : nota(t, { ...p, modelo: p.referencia }) }))
      .filter((x) => x.n >= 0.5)
      .sort((a, b) => b.n - a.n || a.p.descricao.localeCompare(b.p.descricao, 'pt-BR'))
      .map((x) => x.p)
  }, [dados, busca, onde, pendencia])
  const lugares = useMemo(() => {
    const m = new Map()
    for (const p of dados?.pecas || []) {
      if (!p.ativo) continue
      for (const s of p.saldos) {
        if (!m.has(s.chave)) m.set(s.chave, { k: s.chave, nome: s.onde, pessoa: !!s.pessoa_id, n: 0 })
        m.get(s.chave).n++
      }
    }
    return [...m.values()].sort((a, b) => a.pessoa - b.pessoa || a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [dados])

  const pecaMovendo = movendo && dados?.pecas.find((p) => p.id === movendo.id)
  const janela = pecaMovendo && <Movimentar key={`${movendo.id}-${movendo.tipo}-${movendo.origem || ''}`} peca={pecaMovendo} tipo={movendo.tipo} origem={movendo.origem}
    dados={dados} usuarioId={usuarioId} permissoes={permissoes} fechar={() => setMovendo(null)}
    pronto={async (msg) => { setMovendo(null); setAviso(msg); await recarregar() }} />
  const faixas = <>
    {erro && <div className="iq-alerta" role="alert">{erro}</div>}
    {aviso && <div className="iq-ok mq-aviso" role="status" onClick={() => setAviso('')}>{aviso}</div>}
  </>

  if (tela && !dados) return <div className="painel iq-raiz mq-raiz eq-raiz">{faixas}{!erro && <p className="mq-dica">Carregando...</p>}</div>
  const peca = tela?.id ? dados.pecas.find((p) => p.id === tela.id) : null
  if (tela?.t === 'relatorios') return <RelatoriosPecas dados={dados} lugares={lugares} usuario={usuarioNome} />
  if (podeEditar && (tela?.t === 'nova' || (tela?.t === 'editar' && peca?.ativo))) {
    return <FormularioPeca key={`${tela.t}-${tela.id || ''}`} dados={dados} peca={peca} usuarioId={usuarioId} aoAlterar={aoAlterar}
      fechar={() => history.back()} abrirFicha={(id) => trocar({ t: 'ficha', id })}
      salvou={async (id, msg) => { await recarregar(); setAviso(msg); if (tela.t === 'editar') history.back(); else trocar({ t: 'ficha', id }) }} />
  }
  if ((tela?.t === 'ficha' || tela?.t === 'editar') && peca) {
    return <>
      {(erro || aviso) && <div className="iq-raiz mq-raiz">{faixas}</div>}
      <FichaPeca key={peca.id} peca={peca} permissoes={permissoes} movimentar={movimentar} editar={() => abrir({ t: 'editar', id: peca.id })} recarregar={recarregar} />
      <div className="iq-raiz mq-raiz eq-raiz">{janela}</div>
    </>
  }

  const total = dados?.pecas.filter((p) => p.ativo === (pendencia !== 'inativas')).length
  return (
    <div className="painel iq-raiz mq-raiz eq-raiz">
      <div className="iq-secao-topo eq-topo">
        <span className="iq-secao-icone"><Package size={20} /></span>
        <div><h3>Peças</h3><p>Peças da Phenix: quantas há, onde estão e quem informou.</p></div>
        <button type="button" className="iq-btn sec" disabled={!dados} onClick={() => abrir({ t: 'relatorios' })}><ClipboardList size={17} /> Relatórios</button>
        {podeEditar && <button type="button" className="iq-btn prim" disabled={!dados} onClick={() => abrir({ t: 'nova' })}><Plus size={17} /> Nova</button>}
      </div>
      {faixas}
      <div className="iq-filtros">
        <label className="iq-busca"><Search size={18} aria-hidden="true" />
          <input type="search" className="iq-busca-campo" aria-label="Pesquisar" placeholder="Nome, código, fabricante, referência ou série" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
        <select className="iq-select eq-filtro-onde" aria-label="Onde está" value={onde} onChange={(e) => setOnde(e.target.value)}>
          <option value="">Todos os locais</option>
          {lugares.map((l) => <option key={l.k} value={l.k}>{l.nome} ({l.n})</option>)}
        </select>
        {!!pendencias.length && <div className="iq-chips">
          {pendencias.map(([k, n, q]) => <button type="button" key={k} aria-pressed={pendencia === k} className={`iq-chip ${pendencia === k ? 'ativo' : ''}`} onClick={() => setPendencia(pendencia === k ? '' : k)}>{n} <span>{q}</span></button>)}
        </div>}
      </div>
      {!dados ? !erro && <p className="mq-dica">Carregando...</p> : !visiveis.length ? (
        <div className="iq-vazio"><Package size={34} /><p>{dados.pecas.length ? 'Nenhuma peça encontrada.' : 'Nenhuma peça cadastrada ainda.'}</p></div>
      ) : (
        <div className="iq-cartoes">
          {visiveis.map((p) => {
            const naLista = onde ? p.saldos.filter((s) => s.chave === onde) : p.saldos
            return (
              <article className="iq-cartao mq-cartao eq-cartao" key={p.id}>
                <button type="button" className="eq-cartao-abrir" onClick={() => abrir({ t: 'ficha', id: p.id })}>
                  <Foto id={p.capa} ler={urlFoto} />
                  <span className="eq-cartao-texto">
                    <strong>{p.descricao}</strong>
                    <span>{[p.codigo, p.fabricante, p.referencia].filter(Boolean).join(' · ')}</span>
                    <b className={p.abaixo ? 'pendente' : ''}>{qtd(p.total, p.unidade)}{p.estoque_minimo ? ` (mínimo ${p.estoque_minimo})` : ''}</b>
                    {!!naLista.length && <small>{naLista.slice(0, 3).map((s) => `${s.onde}: ${s.quantidade}`).join(' · ')}{naLista.length > 3 ? ` · mais ${naLista.length - 3}` : ''}</small>}
                    {p.abaixo && <span className="mq-selo semvenda">Abaixo do mínimo</span>}
                  </span>
                </button>
                {p.ativo && (podeMovimentar && p.total > 0 ? <button type="button" className="iq-btn sec peq eq-informar" onClick={() => movimentar(p, 'TRANSFERENCIA', onde || undefined)}><ArrowLeftRight size={15} /> Movimentar</button>
                  : podeEditar && <button type="button" className="iq-btn sec peq eq-informar" onClick={() => movimentar(p, 'ENTRADA')}><Plus size={15} /> Entrada</button>)}
              </article>
            )
          })}
        </div>
      )}
      {dados && <p className="iq-rodape-lista">{visiveis.length} de {total} peça(s)</p>}
      {janela}
    </div>
  )
}
