import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ClipboardCheck, History, Pencil, Plus, Search, Tag, Undo2, X } from 'lucide-react'
import '../inspecao/inspecao.css'
import '../maquinas/maquinas.css'
import '../equipamentos/equipamentos.css'
import './inventario.css'
import { cadastrar, carregar, contar, desfazer, editar, historico, inventarios, materiais } from './api'
import { calcular, lerLayout, RegexNotaFora, resumir } from './endereco'
import { andar, bateCampo, bateMedida, chaveEndereco, divergente, medidaTexto, medidasCarac, norm, nota, num, prateleira, situacao, trecho } from './busca'

const SITUACOES = [
  ['FALTA', 'Falta conferir'],
  ['ACHOU', 'Conferidas'],
  ['NAO_ACHOU', 'NÃ£o achadas'],
  ['DIVERGENTE', 'Divergentes C1 Ã— C2'],
  ['POS', 'Chegaram apÃ³s abertura'],
  ['RADAR', 'Cadastradas no Radar'],
]

/** Estoque -> InventÃ¡rio: conferÃªncia rÃ¡pida. O conferente grita um nÃºmero; acha a peÃ§a e dÃ¡ Conferido / NÃ£o achou. */
export default function PaginaInventario({ usuarioNome, podeContar }) {
  const [listaInv, setListaInv] = useState(null)
  const [invId, setInvId] = useState(() => Number(localStorage.getItem('inv.atual')) || null)
  const [itens, setItens] = useState(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [busca, setBusca] = useState('')
  const [nr, setNr] = useState(() => Number(localStorage.getItem('inv.nr')) || 1)
  const [contadoPor, setContadoPor] = useState(() => localStorage.getItem('inv.por') || usuarioNome || '')
  const [categoria, setCategoria] = useState('')
  const [prat, setPrat] = useState('')
  const [andarF, setAndarF] = useState('')
  const [sit, setSit] = useState('')
  const [janela, setJanela] = useState(null)       // {t:'editar'|'medir'|'novo'|'hist', item}
  const [ocupado, setOcupado] = useState(0)
  const [verFiltros, setVerFiltros] = useState(false)
  const campo = useRef(null)

  useEffect(() => { localStorage.setItem('inv.nr', String(nr)) }, [nr])
  useEffect(() => { localStorage.setItem('inv.por', contadoPor) }, [contadoPor])

  useEffect(() => {
    inventarios().then((l) => {
      setListaInv(l)
      const abertos = l.filter((i) => i.situacao === 'ABERTO')
      setInvId((atual) => (l.some((i) => i.id === atual) ? atual : (abertos[0] || l[0])?.id || null))
    }).catch((e) => setErro(e.message))
  }, [])

  const recarregar = useCallback(async () => {
    if (!invId) return
    try { setItens(await carregar(invId)); setErro('') } catch (e) { setErro(e.message) }
  }, [invId])
  useEffect(() => { if (invId) { localStorage.setItem('inv.atual', String(invId)); Promise.resolve().then(() => { setItens(null); return recarregar() }) } }, [invId, recarregar])

  const inv = listaInv?.find((i) => i.id === invId)
  const layout = useMemo(() => lerLayout(inv?.layout_endereco), [inv])
  const aberto = inv?.situacao === 'ABERTO'

  const categorias = useMemo(() => {
    const m = new Map()
    for (const i of itens || []) m.set(i.categoria, { k: i.categoria, nome: i.desc_categoria || i.categoria, n: (m.get(i.categoria)?.n || 0) + 1 })
    return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [itens])
  const prateleiras = useMemo(() => {
    const m = new Map()
    for (const i of itens || []) { const p = prateleira(i.endereco) || 'SEM ENDEREÃ‡O'; m.set(p, (m.get(p) || 0) + 1) }
    return [...m.entries()].sort((a, b) => chaveEndereco(a[0]).localeCompare(chaveEndereco(b[0])))
  }, [itens])
  // andares da prateleira escolhida (ex. tudo da P3 andar 1)
  const andares = useMemo(() => {
    const m = new Map()
    for (const i of itens || []) { if (prat && (prateleira(i.endereco) || 'SEM ENDEREÃ‡O') !== prat) continue; const a = andar(i.endereco); if (a) m.set(a, (m.get(a) || 0) + 1) }
    return [...m.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))
  }, [itens, prat])

  const filtroSit = useCallback((i) => {
    switch (sit) {
      case 'FALTA': case 'ACHOU': case 'NAO_ACHOU': return situacao(i, nr) === sit
      case 'DIVERGENTE': return divergente(i)
      case 'POS': return i.origem === 'POS_ABERTURA'
      case 'RADAR': return i.origem === 'RADAR'
      default: return true
    }
  }, [sit, nr])

  const visiveis = useMemo(() => {
    if (!itens) return []
    return itens
      .filter((i) => (!categoria || i.categoria === categoria) && (!prat || (prateleira(i.endereco) || 'SEM ENDEREÃ‡O') === prat) && (!andarF || andar(i.endereco) === andarF) && filtroSit(i))
      .map((i) => ({ i, n: nota(i, busca) }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || chaveEndereco(a.i.endereco).localeCompare(chaveEndereco(b.i.endereco)) || a.i.descricao.localeCompare(b.i.descricao, 'pt-BR'))
      .map((x) => x.i)
  }, [itens, categoria, prat, andarF, filtroSit, busca])

  const contagem = useMemo(() => {
    const base = (itens || []).filter((i) => !categoria || i.categoria === categoria)
    const feitos = base.filter((i) => i.c[nr]).length
    return { total: base.length, feitos, falta: base.length - feitos }
  }, [itens, categoria, nr])

  async function acao(item, fn, msg) {
    setOcupado(item?.id || -1)
    try { await fn(); await recarregar(); setAviso(msg); setErro('') } catch (e) { setErro(e.message) } finally { setOcupado(0) }
  }
  const conferir = (i, achou) => acao(i, () => contar({ item_id: i.id, nr, achou, contado_por: contadoPor }),
    `${achou ? 'Conferida' : 'NÃ£o achada'} (C${nr}): ${i.descricao}${i.lote ? ' Â· lote ' + i.lote : ''}`)
  const limpar = () => { setBusca(''); campo.current?.focus() }

  if (erro && !listaInv) return <div className="painel iq-raiz mq-raiz eq-raiz"><div className="iq-alerta" role="alert">{erro}</div></div>

  return (
    <div className="painel iq-raiz mq-raiz eq-raiz inv-raiz">
      <div className="iq-secao-topo eq-topo">
        <span className="iq-secao-icone"><ClipboardCheck size={20} /></span>
        <div><h3>InventÃ¡rio Â· ConferÃªncia rÃ¡pida</h3>
          <p>{inv ? `${inv.descricao}${inv.foto_em ? ' Â· foto do saldo em ' + new Date(inv.foto_em).toLocaleString('pt-BR') : ''}` : 'Carregando...'}</p></div>
        {podeContar && aberto && <button type="button" className="iq-btn prim" onClick={() => setJanela({ t: 'novo' })}><Plus size={17} /> Cadastrar peÃ§a</button>}
      </div>

      <div className="inv-config">
        {listaInv?.length > 1 && <select className="iq-select" aria-label="InventÃ¡rio" value={invId || ''} onChange={(e) => setInvId(Number(e.target.value))}>
          {listaInv.map((i) => <option key={i.id} value={i.id}>{i.descricao}{i.situacao !== 'ABERTO' ? ' (encerrado)' : ''}</option>)}
        </select>}
        <div className="iq-chips" role="tablist" aria-label="Contagem">
          {[1, 2, 3].map((n) => <button key={n} type="button" role="tab" aria-selected={nr === n} className={`iq-chip ${nr === n ? 'ativo' : ''}`} onClick={() => setNr(n)}>{n === 3 ? 'C3 (reconf.)' : `Contagem ${n}`}</button>)}
        </div>
        <label className="inv-por"><span>Contado por</span><input className="iq-select" value={contadoPor} onChange={(e) => setContadoPor(e.target.value)} /></label>
      </div>

      <label className="iq-busca inv-busca"><Search size={22} aria-hidden="true" />
        <input ref={campo} type="text" autoFocus autoComplete="off" className="iq-busca-campo" aria-label="NÃºmero gritado" inputMode="text" enterKeyHint="search"
          placeholder="Material, pedido, lote, cÃ³d. cliente, medida ou endereÃ§o" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {busca && <button type="button" className="iq-icone" aria-label="Limpar" onClick={limpar}><X size={20} /></button>}
      </label>

      <button type="button" className={`iq-btn sec peq inv-bt-filtros ${categoria || prat || andarF || sit ? 'com' : ''}`} onClick={() => setVerFiltros(!verFiltros)}>
        Filtros{[categoria, prat, andarF, sit].filter(Boolean).length ? ` (${[categoria, prat, andarF, sit].filter(Boolean).length})` : ''}</button>
      <div className={`iq-filtros inv-filtros ${verFiltros ? 'aberto' : ''}`}>
        <select className="iq-select" aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categorias.map((c) => <option key={c.k} value={c.k}>{c.nome} ({c.n})</option>)}
        </select>
        <select className="iq-select" aria-label="EndereÃ§o" value={prat} onChange={(e) => { setPrat(e.target.value); setAndarF('') }}>
          <option value="">Todos os endereÃ§os</option>
          {prateleiras.map(([p, n]) => <option key={p} value={p}>{p} ({n})</option>)}
        </select>
        <select className="iq-select" aria-label="Andar" value={andarF} onChange={(e) => setAndarF(e.target.value)}>
          <option value="">Todos os andares</option>
          {andares.map(([a, n]) => <option key={a} value={a}>Andar {a} ({n})</option>)}
        </select>
        <div className="iq-chips">
          {SITUACOES.map(([k, nome]) => <button type="button" key={k} aria-pressed={sit === k} className={`iq-chip ${sit === k ? 'ativo' : ''}`} onClick={() => setSit(sit === k ? '' : k)}>{nome}</button>)}
        </div>
      </div>

      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      {aviso && <div className="iq-ok mq-aviso" role="status" onClick={() => setAviso('')}>{aviso}</div>}

      {!itens ? <p className="mq-dica">Carregando...</p> : !visiveis.length ? (
        <div className="iq-vazio"><ClipboardCheck size={34} />
          <p>{busca ? `Nada encontrado para "${busca}".` : 'Nenhuma peÃ§a neste filtro.'}</p>
          {busca && podeContar && aberto && <button type="button" className="iq-btn prim" onClick={() => setJanela({ t: 'novo', texto: busca })}><Plus size={17} /> Cadastrar peÃ§a nÃ£o encontrada</button>}
        </div>
      ) : (
        <div className="inv-lista">
          {visiveis.slice(0, 200).map((i) => {
            const c = i.c[nr], st = situacao(i, nr)
            return (
              <article key={i.id} className={`inv-item ${st.toLowerCase()} ${divergente(i) ? 'diverg' : ''}`}>
                <div className="inv-item-texto">
                  <strong><Trecho v={i.descricao} b={busca} />{!i.identificador && i.complemento && <small className="inv-compl"> Â· <Trecho v={i.complemento} b={busca} /></small>}</strong>
                  <span>{juntar([i.cd_material && <CampoG key="m" rot="Mat." v={i.cd_material} b={busca} />, i.identificador && <CampoG key="i" rot="Ident." v={i.identificador} b={busca} />, i.lote && <CampoG key="l" rot="Lote" v={i.lote} b={busca} />])}</span>
                  {(i.cliente_codigo || i.cliente_nome || i.pedido) && <span>{juntar([i.cliente_codigo && <CampoG key="c" rot="Cliente" v={i.cliente_codigo} b={busca} />, i.cliente_nome && <Trecho key="n" v={i.cliente_nome} b={busca} />, i.pedido && <CampoG key="p" rot="Pedido" v={i.pedido} b={busca} />])}</span>}
                  <span className="inv-medida"><Medida i={i} b={busca} /></span>
                  <span className="inv-end"><Trecho v={i.endereco ? resumir(i.endereco) : 'Sem endereÃ§o'} b={busca} /> Â· {i.desc_categoria}{i.origem === 'POS_ABERTURA' ? ' Â· apÃ³s abertura' : i.origem === 'RADAR' ? ' Â· cadastrada no Radar' : ''}</span>
                  <span className="inv-cs">{[1, 2, 3].map((n) => i.c[n] && <b key={n} className={i.c[n].achou ? 'ok' : 'nao'}>C{n} {i.c[n].achou ? 'âœ“' : 'âœ—'}{i.c[n].achou && i.c[n].quantidade != null && i.tipo_contagem !== 'PESO' ? ' ' + Number(i.c[n].quantidade).toLocaleString('pt-BR') : ''}</b>)}</span>
                </div>
                {podeContar && aberto && <div className="inv-acoes">
                  {c ? <button type="button" className="iq-btn sec peq" disabled={!!ocupado} onClick={() => acao(i, () => desfazer(i.id, nr), `C${nr} desfeita: ${i.descricao}`)}><Undo2 size={15} /> Desfazer C{nr}</button>
                    : <>
                      <button type="button" className="iq-btn prim inv-ok" disabled={!!ocupado} onClick={() => conferir(i, true)}><Check size={18} /> Conferido</button>
                      <button type="button" className="iq-btn sec peq" disabled={!!ocupado} onClick={() => setJanela({ t: 'medir', item: i })}>Medir</button>
                      <button type="button" className="iq-btn sec peq" disabled={!!ocupado} onClick={() => conferir(i, false)}><X size={15} /> NÃ£o achou</button>
                    </>}
                  {!i.identificador && <button type="button" className={`iq-btn sec peq ${i.cd_material ? '' : 'inv-semmat'}`} onClick={() => setJanela({ t: 'material', item: i })}><Tag size={15} /> {i.cd_material ? 'Trocar material' : 'Definir material'}</button>}
                  <button type="button" className="iq-icone" aria-label="Editar" title="Editar endereÃ§o e dados" onClick={() => setJanela({ t: 'editar', item: i })}><Pencil size={17} /></button>
                  <button type="button" className="iq-icone" aria-label="HistÃ³rico" title="HistÃ³rico" onClick={() => setJanela({ t: 'hist', item: i })}><History size={17} /></button>
                </div>}
              </article>
            )
          })}
        </div>
      )}
      {itens && <p className="iq-rodape-lista">Mostrando {Math.min(visiveis.length, 200)} de {visiveis.length} Â· C{nr}: {contagem.feitos} conferidas, {contagem.falta} faltam{categoria ? ' nesta categoria' : ''}</p>}

      {janela?.t === 'medir' && <JanelaMedir item={janela.item} nr={nr} fechar={() => setJanela(null)}
        salvar={(m) => acao(janela.item, () => contar({ item_id: janela.item.id, nr, achou: true, contado_por: contadoPor, ...m }), `Conferida com medida (C${nr}): ${janela.item.descricao}`).then(() => setJanela(null))} />}
      {janela?.t === 'editar' && <JanelaEditar item={janela.item} layout={layout} nr={nr} podeConferir={!janela.item.c[nr]} fechar={() => setJanela(null)}
        salvar={(p, conf) => acao(janela.item, async () => {
          if (Object.keys(p).length) await editar(janela.item.id, p)
          if (conf) await contar({ item_id: janela.item.id, nr, achou: true, contado_por: contadoPor })
        }, `${conf ? `Conferida (C${nr}) e dados salvos` : 'Dados atualizados'}: ${janela.item.descricao}${p.endereco !== undefined ? ' Â· endereÃ§o ' + (p.endereco || 'vazio') : ''}`).then(() => setJanela(null))} />}
      {janela?.t === 'material' && <JanelaMaterial item={janela.item} fechar={() => setJanela(null)}
        salvar={(p) => acao(janela.item, () => editar(janela.item.id, p), `Material definido: ${janela.item.descricao}`).then(() => setJanela(null))} />}
      {janela?.t === 'hist' && <JanelaHistorico item={janela.item} fechar={() => setJanela(null)} />}
      {janela?.t === 'novo' && <JanelaCadastro texto={janela.texto} layout={layout} categorias={categorias} categoria={categoria} fechar={() => setJanela(null)}
        salvar={(p) => acao(null, () => cadastrar({ inventario_id: invId, ...p }), 'PeÃ§a cadastrada no inventÃ¡rio (marcada "cadastrar no CIGAM").').then(() => { setJanela(null); limpar() })} />}
    </div>
  )
}

function Janela({ titulo, sub, fechar, children }) {
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} className="eq-janela" aria-label={titulo} onCancel={(e) => { e.preventDefault(); fechar() }}>
      <div className="eq-janela-topo">
        <div><strong>{titulo}</strong>{sub && <span>{sub}</span>}</div>
        <button type="button" className="iq-icone" aria-label="Fechar" onClick={fechar}><X size={20} /></button>
      </div>
      {children}
    </dialog>
  )
}

const Campo = ({ rotulo, largo, ...p }) => <label className={`mq-campo ${largo ? 'medio' : ''}`}><span>{rotulo}</span><input className="iq-select" {...p} /></label>

function JanelaMedir({ item, nr, fechar, salvar }) {
  const peso = item.tipo_contagem === 'PESO'
  const [comp, setComp] = useState(item.comprimento ?? '')
  const [larg, setLarg] = useState(item.largura ?? '')
  const [qtd, setQtd] = useState('')
  const [obs, setObs] = useState('')
  return (
    <Janela titulo={`Conferir com medida (C${nr})`} sub={`${item.descricao} Â· ${medidaTexto(item)}`} fechar={fechar}>
      <form onSubmit={(e) => { e.preventDefault(); salvar(peso ? { quantidade: qtd, observacao: obs } : { comprimento: comp, largura: larg, observacao: obs }) }}>
        <fieldset className="mq-grade">
          {peso ? <Campo rotulo="Peso contado (kg)" inputMode="decimal" autoFocus value={qtd} onChange={(e) => setQtd(e.target.value)} />
            : <><Campo rotulo="Comprimento (m)" inputMode="decimal" autoFocus value={comp} onChange={(e) => setComp(e.target.value)} />
              <Campo rotulo="Largura (m)" inputMode="decimal" value={larg} onChange={(e) => setLarg(e.target.value)} /></>}
          <Campo rotulo="ObservaÃ§Ã£o" largo value={obs} onChange={(e) => setObs(e.target.value)} />
        </fieldset>
        <div className="eq-janela-rodape"><button type="submit" className="iq-btn prim">Confirmar</button></div>
      </form>
    </Janela>
  )
}

const EDITAVEIS = [['endereco', 'EndereÃ§o: 1Âº vÃ£o (ex. P1-A-1)'], ['lote', 'Lote'], ['cliente_codigo', 'CÃ³digo do cliente'], ['cliente_nome', 'Nome do cliente'],
  ['pedido', 'Pedido / sÃ©rie'], ['comprimento', 'Comprimento (m)'], ['largura', 'Largura (m)'], ['observacao', 'ObservaÃ§Ã£o']]

function JanelaEditar({ item, layout, nr, podeConferir, fechar, salvar }) {
  const [v, setV] = useState(() => Object.fromEntries(EDITAVEIS.map(([k]) => [k, item[k] == null ? '' : String(item[k]).replace('.', k === 'comprimento' || k === 'largura' ? ',' : '.')])))
  const mudou = EDITAVEIS.filter(([k]) => String(v[k]) !== (item[k] == null ? '' : String(item[k]).replace('.', k === 'comprimento' || k === 'largura' ? ',' : '.')))
  const end = mudou.some(([k]) => k === 'endereco') ? montarEndereco(v, layout) : null
  return (
    <Janela titulo="Editar peÃ§a" sub={`${item.descricao}${item.cd_material ? ' Â· Mat. ' + item.cd_material : ''}${item.identificador ? ' Â· Ident. ' + item.identificador : ''}`} fechar={fechar}>
      <form onSubmit={(e) => {
        e.preventDefault()
        const conf = e.nativeEvent.submitter?.name === 'conferir'
        if (!mudou.length && !conf) return fechar()
        if (end?.bloqueio) return
        salvar({ ...Object.fromEntries(mudou.map(([k]) => [k, v[k]])), ...(end ? end.payload : {}) }, conf)
      }}>
        <fieldset className="mq-grade">
          {EDITAVEIS.map(([k, r]) => <Campo key={k} rotulo={r} largo={k === 'observacao' || k === 'cliente_nome'} autoFocus={k === 'endereco'}
            inputMode={k === 'comprimento' || k === 'largura' ? 'decimal' : undefined} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />)}
          {end && <PreviaEndereco end={end} />}
        </fieldset>
        <p className="mq-dica">{item.identificador ? 'Material e identificador do CIGAM nÃ£o mudam. Se for outro material, cadastre a peÃ§a e marque esta como nÃ£o achada.' : 'Material: use â€œDefinir materialâ€ na peÃ§a.'}</p>
        <div className="eq-janela-rodape">
          {podeConferir && <button type="submit" name="conferir" className="iq-btn prim" disabled={!!end?.bloqueio}><Check size={17} /> Salvar e conferir (C{nr})</button>}
          <button type="submit" className={`iq-btn ${podeConferir ? 'sec' : 'prim'}`} disabled={!mudou.length || !!end?.bloqueio}>Salvar</button>
        </div>
      </form>
    </Janela>
  )
}

// EndereÃ§o novo pela regra do Recebimento/Corte (endereco.js). EndereÃ§o antigo (planilha) sÃ³ muda quando editado.
function montarEndereco(v, layout) {
  const largura = String(v.largura || '').trim() === '' ? null : Number(String(v.largura).replace(',', '.'))
  if (!String(v.endereco || '').trim()) return { lista: [], avisos: [], payload: { endereco: '' } }
  const c = calcular(v.endereco, Number.isFinite(largura) ? largura : null, layout)
  let obs = String(v.observacao || '').replace(RegexNotaFora, '').trim()
  if (c.nota) obs = `${c.nota} ${obs}`.trim()
  const bloqueio = c.erro || (c.generico && !obs ? 'EndereÃ§o genÃ©rico: escreva na observaÃ§Ã£o onde a peÃ§a foi deixada.' : null)
  return { ...c, bloqueio, payload: { endereco: c.lista.join(', '), observacao: obs } }
}

function PreviaEndereco({ end }) {
  return (
    <div className="mq-campo medio inv-cheio inv-previa" role="status">
      {end.lista.length > 0 && !end.erro && <span>Vai gravar: <b>{end.lista.join(', ')}</b>{end.lista.length > 1 ? ` (${end.lista.length} vÃ£os)` : ''}</span>}
      {end.avisos.map((a) => <small key={a} className="inv-aviso">{a}</small>)}
      {end.bloqueio && <small className="inv-erro">{end.bloqueio}</small>}
    </div>
  )
}

function JanelaHistorico({ item, fechar }) {
  const [linhas, setLinhas] = useState(null)
  useEffect(() => { historico(item.id).then(setLinhas).catch((e) => setLinhas([{ id: 0, detalhe: e.message }])) }, [item.id])
  return (
    <Janela titulo="HistÃ³rico" sub={item.descricao} fechar={fechar}>
      {!linhas ? <p className="mq-dica">Carregando...</p> : !linhas.length ? <p className="mq-dica">Sem alteraÃ§Ãµes no Radar.</p> : (
        <ul className="inv-hist">{linhas.map((l) => <li key={l.id}><b>{l.tipo}</b> {l.detalhe}<small>{l.registrado_por_nome} Â· {l.registrado_em && new Date(l.registrado_em).toLocaleString('pt-BR')}</small></li>)}</ul>
      )}
    </Janela>
  )
}

function JanelaCadastro({ texto, layout, categorias, categoria, fechar, salvar }) {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')
  const [mat, setMat] = useState(null)
  const [cat, setCat] = useState(categoria || '')
  const ehMedida = /^\d+([.,]\d+)?$/.test(String(texto || '').trim())
  const [v, setV] = useState({ lote: ehMedida ? '' : texto || '', cliente_codigo: '', cliente_nome: '', pedido: '', comprimento: '', largura: '', endereco: '', observacao: '' })
  useEffect(() => { materiais().then(setLista).catch((e) => setErro(e.message)) }, [])
  const end = String(v.endereco || '').trim() ? montarEndereco(v, layout) : null
  const pronto = mat && cat && !end?.bloqueio
  return (
    <Janela titulo="Cadastrar peÃ§a nÃ£o encontrada" sub="Fica sÃ³ no inventÃ¡rio, marcada â€œcadastrar no CIGAMâ€." fechar={fechar}>
      {erro && <div className="iq-alerta">{erro}</div>}
      <form onSubmit={(e) => { e.preventDefault(); if (pronto) salvar({ ...v, ...(end ? end.payload : {}), cd_material: mat.cd_material, categoria: cat }) }}>
        <fieldset className="mq-grade">
          <EscolherMaterial lista={lista} mat={mat} setMat={setMat} />
          <label className="mq-campo medio"><span>Categoria *</span>
            <select className="iq-select" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">Escolha</option>
              {categorias.map((c) => <option key={c.k} value={c.k}>{c.nome}</option>)}
            </select></label>
          {[['lote', 'Lote'], ['cliente_codigo', 'CÃ³digo do cliente'], ['cliente_nome', 'Nome do cliente'], ['pedido', 'Pedido / sÃ©rie'],
            ['comprimento', 'Comprimento (m)'], ['largura', 'Largura (m)'], ['endereco', 'EndereÃ§o: 1Âº vÃ£o (ex. P1-A-1)'], ['observacao', 'ObservaÃ§Ã£o']].map(([k, r]) =>
            <Campo key={k} rotulo={r} largo={k === 'observacao' || k === 'cliente_nome'} inputMode={k === 'comprimento' || k === 'largura' ? 'decimal' : undefined}
              value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />)}
          {end && <PreviaEndereco end={end} />}
        </fieldset>
        <div className="eq-janela-rodape"><button type="submit" className="iq-btn prim" disabled={!pronto}>Cadastrar</button></div>
      </form>
    </Janela>
  )
}

// Grifa o que a busca pegou (pedido do usuÃ¡rio 23/12/2026: "o filtro pegou lote, grifar ele").
const juntar = (partes) => partes.filter(Boolean).flatMap((p, k) => (k ? [' Â· ', p] : [p]))

function CampoG({ rot, v, b }) {
  return <>{rot} {bateCampo(v, b) ? <mark className="inv-grifo">{v}</mark> : v}</>
}

function Trecho({ v, b }) {
  const r = trecho(v, b)
  if (!r) return <>{v}</>
  const s = String(v)
  return <>{s.slice(0, r[0])}<mark className="inv-grifo">{s.slice(r[0], r[1])}</mark>{s.slice(r[1])}</>
}

function Medida({ i, b }) {
  const g = (v) => (bateMedida(v, b) ? <mark className="inv-grifo">{num(v)}</mark> : num(v))
  const mc = i.tipo_contagem !== 'PESO' && (i.comprimento == null || i.largura == null) ? medidasCarac(i) : []
  if (mc.length) return <>{juntar(mc.map((x, k) => <span key={k}>{g(x.CO)} Ã— {g(x.LA)}</span>))}{i.quantidade != null ? ` = ${num(i.quantidade)} mÂ²` : ''}</>
  if (i.tipo_contagem === 'PESO' || i.comprimento == null || i.largura == null) return <>{medidaTexto(i)}</>
  return <>{g(i.comprimento)} Ã— {g(i.largura)}{i.quantidade != null ? ` = ${num(i.quantidade)} mÂ²` : ''}</>
}

// Material do CIGAM pelo cÃ³digo ou nome (cadastro e "Definir material").
function EscolherMaterial({ lista, mat, setMat }) {
  const [busca, setBusca] = useState('')
  const achados = useMemo(() => {
    const t = norm(busca)
    if (!lista || t.length < 2) return []
    return lista.filter((m) => norm(m.cd_material).startsWith(t) || norm(m.descricao).includes(t)).slice(0, 30)
  }, [lista, busca])
  return mat ? <div className="mq-campo medio inv-cheio"><span>Material do CIGAM *</span>
    <div className="inv-mat-escolhido"><b>{mat.cd_material}</b> {mat.descricao}<button type="button" className="iq-icone" aria-label="Trocar material" onClick={() => setMat(null)}><X size={16} /></button></div></div>
    : <label className="mq-campo medio inv-cheio"><span>Material do CIGAM * (cÃ³digo ou nome)</span>
      <input className="iq-select" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={lista ? 'Digite 2 ou mais letras' : 'Carregando lista...'} />
      {!!achados.length && <ul className="inv-mat-lista">{achados.map((m) => <li key={m.cd_material}><button type="button" onClick={() => setMat(m)}><b>{m.cd_material}</b> {m.descricao}{m.unidade ? ` (${m.unidade})` : ''}</button></li>)}</ul>}
    </label>
}

// Nome padrÃ£o em peÃ§a sem material (planilhas antigas): pedido do usuÃ¡rio 23/12/2026.
function JanelaMaterial({ item, fechar, salvar }) {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')
  const [mat, setMat] = useState(null)
  useEffect(() => { materiais().then(setLista).catch((e) => setErro(e.message)) }, [])
  return (
    <Janela titulo={item.cd_material ? 'Trocar material' : 'Definir material'} sub={`${item.cd_material ? item.cd_material + ' ' : ''}${item.descricao}${item.complemento ? ' Â· ' + item.complemento : ''} Â· ${medidaTexto(item)}`} fechar={fechar}>
      {erro && <div className="iq-alerta">{erro}</div>}
      <form onSubmit={(e) => { e.preventDefault(); if (mat && mat.cd_material !== item.cd_material) salvar({ cd_material: mat.cd_material }); else if (mat) fechar() }}>
        <fieldset className="mq-grade"><EscolherMaterial lista={lista} mat={mat} setMat={setMat} /></fieldset>
        <p className="mq-dica">{item.cd_material ? 'A troca fica no histÃ³rico; o nome da planilha continua no complemento.' : `A peÃ§a passa a ter o nome padrÃ£o do CIGAM. O nome atual (${item.descricao}) fica no complemento e no histÃ³rico.`}</p>
        <div className="eq-janela-rodape"><button type="submit" className="iq-btn prim" disabled={!mat}>Salvar material</button></div>
      </form>
    </Janela>
  )
}
