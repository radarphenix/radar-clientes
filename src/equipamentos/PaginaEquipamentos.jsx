import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardList, MapPin, Plus, Search, User, Wrench } from 'lucide-react'
import '../inspecao/inspecao.css'
import '../maquinas/maquinas.css'
import './equipamentos.css'
import { carregar, problemaDrive } from './api'
import { nota } from './parecidos'
import { Foto, InformarLocal } from './Partes'
import { baixada, identificacao, fabricanteModelo, quando } from './textos'
import Locais from './Locais.jsx'
import Relatorios from './Relatorios.jsx'
import FormularioEquipamento from './FormularioEquipamento.jsx'
import FichaUnidade from './FichaUnidade.jsx'
import { definirGuardaSaida } from '../saidaProtegida'

const codigo = (t) => String(t || '').replace(/\s/g, '').toUpperCase()

const PENDENCIAS = [
  ['manutencao', 'Em manutenção', (u) => u.estado === 'MANUTENCAO'],
  ['foto', 'Sem foto', (u) => u.semFoto && !baixada(u)],
  ['inativo', 'Com usuário desativado', (u) => u.pessoaInativa],
  ['baixadas', 'Baixadas', baixada],
]

/** Patrimônio -> Equipamentos. Tela aberta (no histórico do navegador): null = pesquisa | {t:'nova', eq?} | {t:'ficha'|'editar', id} | {t:'relatorios'|'locais'}. */
export default function PaginaEquipamentos({ usuarioId, usuarioNome, podeInformar, podeEditar, podeAjustar, irParaLista = 0 }) {
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [drive, setDrive] = useState('')
  const [busca, setBusca] = useState('')
  const [onde, setOnde] = useState('')
  const [pendenciaEscolhida, setPendencia] = useState('')
  const [informando, setInformando] = useState(null)
  const [tela, setTela] = useState(() => history.state?.equipamentoTela ?? null)

  const recarregar = useCallback(async () => {
    try { const d = await carregar(); setDados(d); setErro(''); return d } catch (e) { setErro(e.message); return null }
  }, [])
  useEffect(() => { Promise.resolve().then(recarregar) }, [recarregar])
  useEffect(() => { if (podeAjustar) problemaDrive().then(setDrive).catch(() => {}) }, [podeAjustar])

  // Voltar do Radar, do navegador e o gesto do celular andam no histórico; com alteração sem salvar, pergunta.
  const alterado = useRef(false)
  const telaRef = useRef(tela)
  useEffect(() => { telaRef.current = tela; window.scrollTo({ top: 0 }) }, [tela])
  const aoAlterar = useCallback((v) => { alterado.current = v }, [])
  const podeSair = () => !alterado.current || window.confirm('Há alterações sem salvar. Sair mesmo assim?')
  useEffect(() => {
    const aoVoltar = () => {
      if (!podeSair()) { history.pushState({ ...history.state, equipamentoTela: telaRef.current }, ''); return }
      alterado.current = false
      setInformando(null)
      setTela(history.state?.equipamentoTela ?? null)
    }
    const aoFechar = (e) => { if (alterado.current) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('popstate', aoVoltar); window.addEventListener('beforeunload', aoFechar)
    return () => { window.removeEventListener('popstate', aoVoltar); window.removeEventListener('beforeunload', aoFechar) }
  }, [])
  const emTela = !!tela
  useEffect(() => (emTela ? definirGuardaSaida(() => { if (!podeSair()) return false; alterado.current = false; return true }) : undefined), [emTela])
  const cliqueVisto = useRef(irParaLista)
  useEffect(() => {   // clique no menu com uma ficha aberta: volta para a pesquisa
    if (irParaLista === cliqueVisto.current) return
    cliqueVisto.current = irParaLista
    if (!telaRef.current || !podeSair()) return
    alterado.current = false
    history.replaceState({ ...history.state, equipamentoTela: null }, '')
    Promise.resolve().then(() => setTela(null))
  }, [irParaLista])
  const abrir = (t) => { setAviso(''); history.pushState({ ...history.state, equipamentoTela: t }, ''); setTela(t) }
  const trocar = (t) => { history.replaceState({ ...history.state, equipamentoTela: t }, ''); setTela(t) }

  const pendencias = useMemo(() => PENDENCIAS.map(([k, n, f]) => [k, n, dados?.unidades.filter(f).length || 0]).filter((p) => p[2]), [dados])
  // resolvida a última pendência, o filtro se desliga sozinho em vez de deixar a lista vazia
  const pendencia = pendencias.some((p) => p[0] === pendenciaEscolhida) ? pendenciaEscolhida : ''
  const visiveis = useMemo(() => {
    if (!dados) return []
    const t = busca.trim(), c = codigo(t), filtro = PENDENCIAS.find((p) => p[0] === pendencia)?.[2]
    return dados.unidades
      .filter((u) => (!onde || u.chaveOnde === onde) && (filtro ? filtro(u) : !baixada(u)))
      .map((u) => ({ u, n: !t ? 1 : codigo(u.numero_serie).includes(c) || codigo(u.plaqueta).includes(c) ? 2 : nota(t, u.equipamento) }))
      .filter((x) => x.n >= 0.5)
      .sort((a, b) => b.n - a.n || a.u.equipamento.descricao.localeCompare(b.u.equipamento.descricao, 'pt-BR') || identificacao(a.u).localeCompare(identificacao(b.u), 'pt-BR', { numeric: true }))
      .map((x) => x.u)
  }, [dados, busca, onde, pendencia])
  const lugares = useMemo(() => {
    const m = new Map()
    for (const u of dados?.unidades || []) {
      if (baixada(u)) continue
      const k = u.chaveOnde
      if (!m.has(k)) m.set(k, { k, nome: u.onde, pessoa: !!u.pessoa_id, n: 0 })
      m.get(k).n++
    }
    return [...m.values()].sort((a, b) => a.pessoa - b.pessoa || a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [dados])

  const janela = informando && dados && <InformarLocal unidade={informando} dados={dados} usuarioId={usuarioId} fechar={() => setInformando(null)}
    pronto={async (msg) => { setInformando(null); setAviso(msg); await recarregar() }} />
  const faixas = <>
    {erro && <div className="iq-alerta" role="alert">{erro}</div>}
    {aviso && <div className="iq-ok mq-aviso" role="status" onClick={() => setAviso('')}>{aviso}</div>}
  </>

  if (tela && !dados) return <div className="painel iq-raiz mq-raiz eq-raiz">{faixas}{!erro && <p className="mq-dica">Carregando...</p>}</div>
  const unidade = tela?.id ? dados.unidades.find((u) => u.id === tela.id) : null
  if (tela?.t === 'relatorios') return <Relatorios dados={dados} lugares={lugares} usuario={usuarioNome} />
  if (tela?.t === 'locais' && podeAjustar) return <Locais dados={dados} recarregar={recarregar} />
  if (podeEditar && (tela?.t === 'nova' || (tela?.t === 'editar' && unidade && !baixada(unidade)))) {
    return <FormularioEquipamento key={`${tela.t}-${tela.id || tela.eq || ''}`} dados={dados} unidade={unidade} usuarioId={usuarioId} aoAlterar={aoAlterar}
      equipamentoInicial={tela.eq ? dados.equipamentos.find((e) => e.id === tela.eq) : null}
      fechar={() => history.back()}
      salvou={async (id, msg) => {
        const d = await recarregar()
        if (!id) return d
        setAviso(msg)
        if (tela.t === 'editar') history.back(); else trocar({ t: 'ficha', id })
        return d
      }} />
  }
  if ((tela?.t === 'ficha' || tela?.t === 'editar') && unidade) {
    return <>
      {(erro || aviso) && <div className="iq-raiz mq-raiz">{faixas}</div>}
      <FichaUnidade key={unidade.id} unidade={unidade} podeInformar={podeInformar} podeEditar={podeEditar} podeAjustar={podeAjustar}
        informar={setInformando} editar={() => abrir({ t: 'editar', id: unidade.id })} outra={() => abrir({ t: 'nova', eq: unidade.equipamento_id })}
        recarregar={recarregar} />
      <div className="iq-raiz mq-raiz eq-raiz">{janela}</div>
    </>
  }

  const total = dados?.unidades.filter((u) => baixada(u) === (pendencia === 'baixadas')).length
  return (
    <div className="painel iq-raiz mq-raiz eq-raiz">
      <div className="iq-secao-topo eq-topo">
        <span className="iq-secao-icone"><Wrench size={20} /></span>
        <div><h3>Equipamentos</h3><p>Máquinas da Phenix: onde estão e quem informou.</p></div>
        {podeAjustar && <button type="button" className="iq-btn sec" disabled={!dados} onClick={() => abrir({ t: 'locais' })}><MapPin size={17} /> Locais</button>}
        <button type="button" className="iq-btn sec" disabled={!dados} onClick={() => abrir({ t: 'relatorios' })}><ClipboardList size={17} /> Relatórios</button>
        {podeEditar && <button type="button" className="iq-btn prim" disabled={!dados} onClick={() => abrir({ t: 'nova' })}><Plus size={17} /> Nova</button>}
      </div>
      {faixas}
      {drive && <div className="iq-alerta">As fotos não estão subindo: {drive}</div>}
      <div className="iq-filtros">
        <label className="iq-busca"><Search size={18} aria-hidden="true" />
          <input type="search" className="iq-busca-campo" aria-label="Pesquisar" placeholder="Nome, fabricante, modelo, série ou plaqueta" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
        <select className="iq-select eq-filtro-onde" aria-label="Onde está" value={onde} onChange={(e) => setOnde(e.target.value)}>
          <option value="">Todos os locais</option>
          {lugares.map((l) => <option key={l.k} value={l.k}>{l.nome} ({l.n})</option>)}
        </select>
        {!!pendencias.length && <div className="iq-chips">
          {pendencias.map(([k, n, q]) => <button type="button" key={k} aria-pressed={pendencia === k} className={`iq-chip ${pendencia === k ? 'ativo' : ''}`} onClick={() => setPendencia(pendencia === k ? '' : k)}>{n} <span>{q}</span></button>)}
        </div>}
      </div>
      {!dados ? !erro && <p className="mq-dica">Carregando...</p> : !visiveis.length ? (
        <div className="iq-vazio"><Wrench size={34} /><p>{dados.unidades.length ? 'Nenhuma máquina encontrada.' : 'Nenhuma máquina cadastrada ainda.'}</p></div>
      ) : (
        <div className="iq-cartoes">
          {visiveis.map((u) => (
            <article className="iq-cartao mq-cartao eq-cartao" key={u.id}>
              <button type="button" className="eq-cartao-abrir" onClick={() => abrir({ t: 'ficha', id: u.id })}>
                <Foto id={u.capa} />
                <span className="eq-cartao-texto">
                  <strong>{u.equipamento.descricao}</strong>
                  <span>{[fabricanteModelo(u.equipamento), identificacao(u)].filter(Boolean).join(' · ')}</span>
                  <b className={u.pessoaInativa ? 'pendente' : ''}>{u.local_id ? <MapPin size={14} /> : <User size={14} />} {u.onde}{u.pessoaInativa ? ' (desativado)' : ''}</b>
                  <small>Informado por {u.informado_por_nome}, {quando(u.local_em)}</small>
                  {u.estado === 'MANUTENCAO' && <span className="mq-selo semvenda">Em manutenção</span>}
                </span>
              </button>
              {podeInformar && !baixada(u) && <button type="button" className="iq-btn sec peq eq-informar" onClick={() => setInformando(u)}><MapPin size={15} /> Informar local</button>}
            </article>
          ))}
        </div>
      )}
      {dados && <p className="iq-rodape-lista">{visiveis.length} de {total} máquina(s)</p>}
      {janela}
    </div>
  )
}
