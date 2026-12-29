import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ClipboardCheck, Download, History, Pencil, Plus, Scale, Search, Tag, Trash2, Undo2, X } from 'lucide-react'
import '../inspecao/inspecao.css'
import '../maquinas/maquinas.css'
import '../equipamentos/equipamentos.css'
import './inventario.css'
import { alteracoesInventario, cadastrar, carregar, contar, desfazer, editar, historico, inventarios, materiais, pesar, removerPesagem } from './api'
import { exportarExcel, exportarPorEndereco, possiveisDuplicadas, semInformacao } from './relatorio'
import { calcular, lerLayout, RegexNotaFora, resumir } from './endereco'
import { andar, bateCampo, bateMedida, chaveEndereco, codigoCliente, divergente, emUnidade, medidaTexto, medidasCarac, nomeCliente, norm, nota, num, prateleira, situacao, trecho } from './busca'

const SITUACOES = [
  ['FALTA', 'Falta conferir'],
  ['ACHOU', 'Conferidas'],
  ['NAO_ACHOU', 'Não achadas'],
  ['DIVERGENTE', 'Divergentes C1 × C2'],
  ['POS', 'Chegaram após abertura'],
  ['RADAR', 'Cadastradas no Radar'],
  ['DUPLICADA', 'Possíveis duplicadas'],
]

/** Estoque -> Inventário: conferência rápida. O conferente grita um número; acha a peça e dá Conferido / Não achou. */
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
    for (const i of itens || []) m.set(i.categoria, { k: i.categoria, nome: i.desc_categoria || i.categoria, peso: i.tipo_contagem === 'PESO', n: (m.get(i.categoria)?.n || 0) + 1 })
    return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }, [itens])
  const prateleiras = useMemo(() => {
    const m = new Map()
    for (const i of itens || []) { const p = prateleira(i.endereco) || 'SEM ENDEREÇO'; m.set(p, (m.get(p) || 0) + 1) }
    return [...m.entries()].sort((a, b) => chaveEndereco(a[0]).localeCompare(chaveEndereco(b[0])))
  }, [itens])
  // andares da prateleira escolhida (ex. tudo da P3 andar 1)
  const andares = useMemo(() => {
    const m = new Map()
    for (const i of itens || []) { if (prat && (prateleira(i.endereco) || 'SEM ENDEREÇO') !== prat) continue; const a = andar(i.endereco); if (a) m.set(a, (m.get(a) || 0) + 1) }
    return [...m.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))
  }, [itens, prat])

  // sem lote/identificador, não conferida e com a mesma medida de outra lançada: peça dobrada pode ter sido lançada duas vezes
  const duplicadas = useMemo(() => possiveisDuplicadas(itens || []), [itens])

  const filtroSit = useCallback((i) => {
    switch (sit) {
      case 'FALTA': case 'ACHOU': case 'NAO_ACHOU': return situacao(i, nr) === sit
      case 'DIVERGENTE': return divergente(i)
      case 'POS': return i.origem === 'POS_ABERTURA'
      case 'RADAR': return i.origem === 'RADAR'
      case 'DUPLICADA': return duplicadas.has(i.id)
      default: return true
    }
  }, [sit, nr, duplicadas])

  // Exportação separada (28/12/2026): o que falta conferir (sem C1, em ordem de percurso) e as possíveis duplicadas (por grupo).
  const porEndereco = (a, b) => chaveEndereco(a.endereco).localeCompare(chaveEndereco(b.endereco)) || a.descricao.localeCompare(b.descricao, 'pt-BR')
  const naoContadas = useMemo(() => (itens || []).filter((i) => !i.c[1]).sort(porEndereco), [itens])
  const listaDup = useMemo(() => (itens || []).filter((i) => duplicadas.has(i.id)).sort((a, b) => duplicadas.get(a.id) - duplicadas.get(b.id) || porEndereco(a, b)), [itens, duplicadas])
  const exportar = (lista, sufixo) => alteracoesInventario(inv.id)
    .then((h) => exportarExcel(lista, [inv?.descricao, sufixo].filter(Boolean).join('_'), h)).catch((e) => setErro(e.message))
  const visiveis = useMemo(() => {
    if (!itens) return []
    return itens
      .filter((i) => (!categoria || i.categoria === categoria) && (!prat || (prateleira(i.endereco) || 'SEM ENDEREÇO') === prat) && (!andarF || andar(i.endereco) === andarF) && filtroSit(i))
      .map((i) => ({ i, n: nota(i, busca) }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || (sit === 'DUPLICADA' ? duplicadas.get(a.i.id) - duplicadas.get(b.i.id) : 0) || chaveEndereco(a.i.endereco).localeCompare(chaveEndereco(b.i.endereco)) || a.i.descricao.localeCompare(b.i.descricao, 'pt-BR'))
      .map((x) => x.i)
  }, [itens, categoria, prat, andarF, filtroSit, busca, sit, duplicadas])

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
    `${achou ? 'Conferida' : 'Não achada'} (C${nr}): ${i.descricao}${i.lote ? ' · lote ' + i.lote : ''}`)
  const limpar = () => { setBusca(''); campo.current?.focus() }

  if (erro && !listaInv) return <div className="painel iq-raiz mq-raiz eq-raiz"><div className="iq-alerta" role="alert">{erro}</div></div>

  return (
    <div className="painel iq-raiz mq-raiz eq-raiz inv-raiz">
      <div className="iq-secao-topo eq-topo">
        <span className="iq-secao-icone"><ClipboardCheck size={20} /></span>
        <div><h3>Inventário · Conferência rápida</h3>
          <p>{inv ? `${inv.descricao}${inv.foto_em ? ' · foto do saldo em ' + new Date(inv.foto_em).toLocaleString('pt-BR') : ''}` : 'Carregando...'}</p></div>
        {podeContar && aberto && <button type="button" className="iq-btn prim" onClick={() => setJanela({ t: 'novo' })}><Plus size={17} /> Cadastrar peça</button>}
      </div>

      <div className="inv-config">
        {listaInv?.length > 1 && <select className="iq-select" aria-label="Inventário" value={invId || ''} onChange={(e) => setInvId(Number(e.target.value))}>
          {listaInv.map((i) => <option key={i.id} value={i.id}>{i.descricao}{i.situacao !== 'ABERTO' ? ' (encerrado)' : ''}</option>)}
        </select>}
        <div className="iq-chips" role="tablist" aria-label="Contagem">
          {[1, 2, 3].map((n) => <button key={n} type="button" role="tab" aria-selected={nr === n} className={`iq-chip ${nr === n ? 'ativo' : ''}`} onClick={() => setNr(n)}>{n === 3 ? 'C3 (reconf.)' : `Contagem ${n}`}</button>)}
        </div>
        <label className="inv-por"><span>Contado por</span><input className="iq-select" value={contadoPor} onChange={(e) => setContadoPor(e.target.value)} /></label>
      </div>

      <label className="iq-busca inv-busca"><Search size={22} aria-hidden="true" />
        <input ref={campo} type="text" autoFocus autoComplete="off" className="iq-busca-campo" aria-label="Número gritado" inputMode="text" enterKeyHint="search"
          placeholder="Material, pedido, lote, cód. cliente, medida ou endereço" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {busca && <button type="button" className="iq-icone" aria-label="Limpar" onClick={limpar}><X size={20} /></button>}
      </label>

      <button type="button" className={`iq-btn sec peq inv-bt-filtros ${categoria || prat || andarF || sit ? 'com' : ''}`} onClick={() => setVerFiltros(!verFiltros)}>
        Filtros{[categoria, prat, andarF, sit].filter(Boolean).length ? ` (${[categoria, prat, andarF, sit].filter(Boolean).length})` : ''}</button>
      <div className={`iq-filtros inv-filtros ${verFiltros ? 'aberto' : ''}`}>
        <select className="iq-select" aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categorias.map((c) => <option key={c.k} value={c.k}>{c.nome} ({c.n})</option>)}
        </select>
        <select className="iq-select" aria-label="Endereço" value={prat} onChange={(e) => { setPrat(e.target.value); setAndarF('') }}>
          <option value="">Todos os endereços</option>
          {prateleiras.map(([p, n]) => <option key={p} value={p}>{p} ({n})</option>)}
        </select>
        <select className="iq-select" aria-label="Andar" value={andarF} onChange={(e) => setAndarF(e.target.value)}>
          <option value="">Todos os andares</option>
          {andares.map(([a, n]) => <option key={a} value={a}>Andar {a} ({n})</option>)}
        </select>
        <div className="iq-chips">
          {SITUACOES.map(([k, nome]) => <button type="button" key={k} aria-pressed={sit === k} className={`iq-chip ${sit === k ? 'ativo' : ''}`} onClick={() => setSit(sit === k ? '' : k)}>{nome}{k === 'DUPLICADA' && duplicadas.size ? ` (${duplicadas.size})` : ''}</button>)}
        </div>
      </div>
      {/* sempre à vista (29/12/2026): no fim dos filtros o usuário não achava o relatório */}
      <div className="inv-exportar" role="group" aria-label="Baixar Excel">
        <button type="button" className="iq-btn sec peq" disabled={!itens?.length} onClick={() => alteracoesInventario(inv.id)
          .then((h) => exportarPorEndereco(itens, inv?.descricao, h)).catch((e) => setErro(e.message))}>
          <Download size={16} /> Relatório por endereço (Excel colorido)</button>
        <button type="button" className="iq-btn sec peq" disabled={!visiveis.length} onClick={() => exportar(visiveis, '')}>
          <Download size={16} /> Exportar Excel ({visiveis.length})</button>
        <button type="button" className="iq-btn sec peq" disabled={!naoContadas.length} onClick={() => exportar(naoContadas, 'nao_contadas')}>
          <Download size={16} /> Não contadas ({naoContadas.length})</button>
        <button type="button" className="iq-btn sec peq" disabled={!listaDup.length} onClick={() => exportar(listaDup, 'possiveis_duplicadas')}>
          <Download size={16} /> Possíveis duplicadas ({listaDup.length})</button>
      </div>

      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      {aviso && <div className="iq-ok mq-aviso" role="status" onClick={() => setAviso('')}>{aviso}</div>}

      {!itens ? <p className="mq-dica">Carregando...</p> : !visiveis.length ? (
        <div className="iq-vazio"><ClipboardCheck size={34} />
          <p>{busca ? `Nada encontrado para "${busca}".` : 'Nenhuma peça neste filtro.'}</p>
          {busca && podeContar && aberto && <button type="button" className="iq-btn prim" onClick={() => setJanela({ t: 'novo', texto: busca })}><Plus size={17} /> Cadastrar peça não encontrada</button>}
        </div>
      ) : (
        <div className="inv-lista">
          {visiveis.slice(0, 200).map((i) => {
            const c = i.c[nr], st = situacao(i, nr)
            return (
              <article key={i.id} className={`inv-item ${st.toLowerCase()} ${divergente(i) ? 'diverg' : ''}`}>
                <div className="inv-item-texto">
                  <strong><Trecho v={i.descricao} b={busca} />{!i.identificador && i.complemento && <small className="inv-compl"> · <Trecho v={i.complemento} b={busca} /></small>}</strong>
                  <span>{juntar([i.cd_material && <CampoG key="m" rot="Mat." v={i.cd_material} b={busca} />, i.identificador && <CampoG key="i" rot="Ident." v={i.identificador} b={busca} />, i.lote && <CampoG key="l" rot="Lote" v={i.lote} b={busca} />])}</span>
                  {(i.cliente_codigo || i.cliente_nome || i.pedido) && <span>{juntar([codigoCliente(i) && <CampoG key="c" rot="Cliente" v={codigoCliente(i)} b={busca} />, nomeCliente(i) && <Trecho key="n" v={nomeCliente(i)} b={busca} />, i.pedido && <CampoG key="p" rot="Pedido" v={i.pedido} b={busca} />])}</span>}
                  <span className="inv-medida"><Medida i={i} b={busca} /></span>
                  <span className="inv-end"><Trecho v={i.endereco ? resumir(i.endereco) : 'Sem endereço'} b={busca} /> · {i.desc_categoria}{i.origem === 'POS_ABERTURA' ? ' · após abertura' : i.origem === 'RADAR' ? ' · cadastrada no Radar' : ''}{duplicadas.has(i.id) ? ` · ${semInformacao(i) && !i.c[nr] ? 'sem lote, igual a outra lançada' : 'medida igual'} (grupo ${duplicadas.get(i.id)})` : ''}</span>
                  <span className="inv-cs">{[1, 2, 3].map((n) => i.c[n] && <b key={n} className={i.c[n].achou ? 'ok' : 'nao'}>C{n} {i.c[n].achou ? '✓' : '✗'}{i.c[n].achou && i.c[n].quantidade != null ? ' ' + Number(i.c[n].quantidade).toLocaleString('pt-BR') + (i.tipo_contagem === 'PESO' ? ' kg' : '') : ''}{i.pes[n]?.length > 1 ? ` (${i.pes[n].length} pesos)` : ''}</b>)}</span>
                </div>
                {podeContar && aberto && <div className="inv-acoes">
                  {i.tipo_contagem === 'PESO' && <button type="button" className={`iq-btn ${c ? 'sec peq' : 'prim inv-ok'}`} disabled={!!ocupado} onClick={() => setJanela({ t: 'pesar', item: i })}><Scale size={c ? 15 : 18} /> {c ? 'Pesos' : 'Pesar'}</button>}
                  {c ? <button type="button" className="iq-btn sec peq" disabled={!!ocupado} onClick={() => acao(i, () => desfazer(i.id, nr), `C${nr} desfeita: ${i.descricao}`)}><Undo2 size={15} /> Desfazer C{nr}</button>
                    : <>
                      {i.tipo_contagem === 'PESO' ? i.quantidade != null && <button type="button" className="iq-btn sec peq" disabled={!!ocupado} onClick={() => conferir(i, true)}><Check size={15} /> Igual à planilha</button> : <>
                        <button type="button" className="iq-btn prim inv-ok" disabled={!!ocupado} onClick={() => conferir(i, true)}><Check size={18} /> Conferido</button>
                        <button type="button" className="iq-btn sec peq" disabled={!!ocupado} onClick={() => setJanela({ t: 'medir', item: i })}>Medir</button></>}
                      <button type="button" className="iq-btn sec peq" disabled={!!ocupado} onClick={() => conferir(i, false)}><X size={15} /> Não achou</button>
                    </>}
                  {!i.identificador && <button type="button" className={`iq-btn sec peq ${i.cd_material ? '' : 'inv-semmat'}`} onClick={() => setJanela({ t: 'material', item: i })}><Tag size={15} /> {i.cd_material ? 'Trocar material' : 'Definir material'}</button>}
                  <button type="button" className="iq-icone" aria-label="Editar" title="Editar endereço e dados" onClick={() => setJanela({ t: 'editar', item: i })}><Pencil size={17} /></button>
                  <button type="button" className="iq-icone" aria-label="Histórico" title="Histórico" onClick={() => setJanela({ t: 'hist', item: i })}><History size={17} /></button>
                </div>}
              </article>
            )
          })}
        </div>
      )}
      {itens && <p className="iq-rodape-lista">Mostrando {Math.min(visiveis.length, 200)} de {visiveis.length} · C{nr}: {contagem.feitos} conferidas, {contagem.falta} faltam{categoria ? ' nesta categoria' : ''}</p>}

      {janela?.t === 'pesar' && <JanelaPesar item={itens?.find((i) => i.id === janela.item.id) || janela.item} nr={nr} fechar={() => setJanela(null)} recarregar={recarregar}
        incluir={(p) => pesar({ item_id: janela.item.id, nr, contado_por: contadoPor, ...p })} />}
      {janela?.t === 'medir' && <JanelaMedir item={janela.item} nr={nr} fechar={() => setJanela(null)}
        salvar={(m) => acao(janela.item, () => contar({ item_id: janela.item.id, nr, achou: true, contado_por: contadoPor, ...m }), `Conferida com medida (C${nr}): ${janela.item.descricao}`).then(() => setJanela(null))} />}
      {janela?.t === 'editar' && <JanelaEditar item={janela.item} layout={layout} nr={nr} podeConferir={!janela.item.c[nr]} fechar={() => setJanela(null)}
        salvar={(p, conf) => acao(janela.item, async () => {
          if (Object.keys(p).length) await editar(janela.item.id, p)
          if (conf) await contar({ item_id: janela.item.id, nr, achou: true, contado_por: contadoPor })
        }, `${conf ? `Conferida (C${nr}) e dados salvos` : 'Dados atualizados'}: ${janela.item.descricao}${p.endereco !== undefined ? ' · endereço ' + (p.endereco || 'vazio') : ''}`).then(() => setJanela(null))} />}
      {janela?.t === 'material' && <JanelaMaterial item={janela.item} fechar={() => setJanela(null)}
        salvar={(p) => acao(janela.item, () => editar(janela.item.id, p), `Material definido: ${janela.item.descricao}`).then(() => setJanela(null))} />}
      {janela?.t === 'hist' && <JanelaHistorico item={janela.item} fechar={() => setJanela(null)} />}
      {janela?.t === 'novo' && <JanelaCadastro texto={janela.texto} layout={layout} categorias={categorias} categoria={categoria} fechar={() => setJanela(null)}
        salvarPeso={async ({ peso, ...p }) => {   // erro volta para a janela, sem perder o que foi digitado
          const id = await cadastrar({ inventario_id: invId, ...p })
          let falha = ''
          if (peso) try { await pesar({ item_id: id, nr, peso, contado_por: contadoPor }) } catch (e) { falha = e.message }
          await recarregar(); limpar()
          setAviso(`Cadastrado: ${p.descricao}.`); setErro(falha)
          setJanela({ t: 'pesar', item: { id, descricao: p.descricao, tipo_contagem: 'PESO' } })
        }}
        salvar={(p) => acao(null, async () => {
          const id = await cadastrar({ inventario_id: invId, ...p })
          await contar({ item_id: id, nr, achou: true, contado_por: contadoPor })   // peça cadastrada já nasce conferida (pedido 28/12/2026)
        }, `Peça cadastrada e conferida (C${nr}), marcada "cadastrar no CIGAM".`).then(() => { setJanela(null); limpar() })} />}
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
  const [comp, setComp] = useState(item.comprimento ?? '')
  const [larg, setLarg] = useState(item.largura ?? '')
  const [obs, setObs] = useState('')
  return (
    <Janela titulo={`Conferir com medida (C${nr})`} sub={`${item.descricao} · ${medidaTexto(item)}`} fechar={fechar}>
      <form onSubmit={(e) => { e.preventDefault(); salvar({ comprimento: comp, largura: larg, observacao: obs }) }}>
        <fieldset className="mq-grade">
          <Campo rotulo="Comprimento (m)" inputMode="decimal" autoFocus value={comp} onChange={(e) => setComp(e.target.value)} />
          <Campo rotulo="Largura (m)" inputMode="decimal" value={larg} onChange={(e) => setLarg(e.target.value)} />
          <Campo rotulo="Observação" largo value={obs} onChange={(e) => setObs(e.target.value)} />
        </fieldset>
        <div className="eq-janela-rodape"><button type="submit" className="iq-btn prim">Confirmar</button></div>
      </form>
    </Janela>
  )
}

// aceita 276,6 / 276.6 / 1.146,91
const lerPeso = (t) => Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t)

// Vários pesos no mesmo material (29/12/2026): cada peso é gravado na hora e o total da contagem é a soma. Enter lança e volta ao campo.
function JanelaPesar({ item, nr, fechar, recarregar, incluir }) {
  const [peso, setPeso] = useState('')
  const [obs, setObs] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const campo = useRef(null)
  useEffect(() => { campo.current?.focus() }, [])   // depois do showModal, que põe o foco no Fechar (Enter fechava a janela)
  const lista = item.pes?.[nr] || []
  const total = lista.reduce((t, p) => t + Number(p.peso), 0)
  const valor = lerPeso(peso)
  const valido = peso.trim() !== '' && valor > 0
  const kg = (v) => `${Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 })} kg`
  async function rodar(fn, depois) {
    setOcupado(true)
    try { await fn(); depois?.(); setErro(''); await recarregar() } catch (e) { setErro(e.message) } finally { setOcupado(false); campo.current?.focus() }
  }
  return (
    <Janela titulo={`Pesar (C${nr})`} sub={`${item.descricao} · ${medidaTexto(item)}`} fechar={fechar}>
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      <form className="inv-pesar" onSubmit={(e) => { e.preventDefault(); if (valido && !ocupado) rodar(() => incluir({ peso: valor, observacao: obs }), () => { setPeso(''); setObs('') }) }}>
        <fieldset className="mq-grade">
          <label className="mq-campo"><span>Peso (kg)</span><input ref={campo} className="iq-select" inputMode="decimal" autoFocus autoComplete="off" value={peso} onChange={(e) => setPeso(e.target.value)} /></label>
          <Campo rotulo="Observação" placeholder="fardo 1, em uso" maxLength={200} value={obs} onChange={(e) => setObs(e.target.value)} />
        </fieldset>
        <div className="eq-janela-rodape"><button type="submit" className="iq-btn prim" disabled={!valido || ocupado}><Plus size={17} /> Lançar peso</button></div>
      </form>
      {lista.length > 0 && <ul className="inv-pesos">{lista.map((p, k) => <li key={p.id}><span>{k + 1}. <b>{kg(p.peso)}</b>{p.observacao ? ` · ${p.observacao}` : ''}</span>
        <button type="button" className="iq-icone" aria-label={`Remover ${kg(p.peso)}`} title="Remover" disabled={ocupado} onClick={() => rodar(() => removerPesagem(p.id))}><Trash2 size={16} /></button></li>)}</ul>}
      <p className="inv-pesos-total" role="status">{lista.length ? <>Total: <b>{kg(total)}</b> em {lista.length} {lista.length === 1 ? 'peso' : 'pesos'}{item.quantidade != null ? ` · planilha ${kg(item.quantidade)} · diferença ${kg(total - item.quantidade)}` : ''}</> : 'Nenhum peso lançado nesta contagem.'}</p>
      {!lista.length && item.c?.[nr] && <p className="mq-dica">Já há contagem sem pesagem nesta C{nr}: o primeiro peso lançado a substitui.</p>}
    </Janela>
  )
}

const EDITAVEIS = [['endereco', 'Endereço: 1º vão (ex. P1-A-1) ou local livre (ex. TELAS EM PROCESSO)'], ['lote', 'Lote'], ['cliente_codigo', 'Código do cliente'], ['cliente_nome', 'Nome do cliente'],
  ['pedido', 'Pedido / série'], ['comprimento', 'Comprimento (m)'], ['largura', 'Largura (m)'], ['gramatura', 'Gramatura (g/m²)'], ['cfm', 'CFM'],
  ['observacao', 'Observação']]
// campos numéricos com vírgula na tela
const DECIMAIS = new Set(['comprimento', 'largura', 'gramatura', 'cfm'])

function JanelaEditar({ item, layout, nr, podeConferir, fechar, salvar }) {
  const [v, setV] = useState(() => Object.fromEntries(EDITAVEIS.map(([k]) => [k, item[k] == null ? '' : String(item[k]).replace('.', DECIMAIS.has(k) ? ',' : '.')])))
  const mudou = EDITAVEIS.filter(([k]) => String(v[k]) !== (item[k] == null ? '' : String(item[k]).replace('.', DECIMAIS.has(k) ? ',' : '.')))
  const end = mudou.some(([k]) => k === 'endereco') ? montarEndereco(v, layout) : null
  return (
    <Janela titulo="Editar peça" sub={`${item.descricao}${item.cd_material ? ' · Mat. ' + item.cd_material : ''}${item.identificador ? ' · Ident. ' + item.identificador : ''}`} fechar={fechar}>
      <form onSubmit={(e) => {
        e.preventDefault()
        const conf = e.nativeEvent.submitter?.name === 'conferir'
        if (!mudou.length && !conf) return fechar()
        if (end?.bloqueio) return
        salvar({ ...Object.fromEntries(mudou.map(([k]) => [k, v[k]])), ...(end ? end.payload : {}) }, conf)
      }}>
        <fieldset className="mq-grade">
          {EDITAVEIS.filter(([k]) => item.tipo_contagem !== 'PESO' || !DECIMAIS.has(k)).map(([k, r]) => <Campo key={k} rotulo={r} largo={k === 'observacao' || k === 'cliente_nome'} autoFocus={k === 'endereco'}
            inputMode={DECIMAIS.has(k) ? 'decimal' : undefined} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />)}
          {end && <PreviaEndereco end={end} />}
        </fieldset>
        <p className="mq-dica">{item.identificador ? 'Material e identificador do CIGAM não mudam. Se for outro material, cadastre a peça e marque esta como não achada.' : 'Material: use “Definir material” na peça.'}</p>
        <div className="eq-janela-rodape">
          {podeConferir && <button type="submit" name="conferir" className="iq-btn prim" disabled={!!end?.bloqueio}><Check size={17} /> Salvar e conferir (C{nr})</button>}
          <button type="submit" className={`iq-btn ${podeConferir ? 'sec' : 'prim'}`} disabled={!mudou.length || !!end?.bloqueio}>Salvar</button>
        </div>
      </form>
    </Janela>
  )
}

// Endereço novo pela regra do Recebimento/Corte (endereco.js). Endereço antigo (planilha) só muda quando editado.
function montarEndereco(v, layout) {
  const largura = String(v.largura || '').trim() === '' ? null : Number(String(v.largura).replace(',', '.'))
  if (!String(v.endereco || '').trim()) return { lista: [], avisos: [], payload: { endereco: '' } }
  const c = calcular(v.endereco, Number.isFinite(largura) ? largura : null, layout)
  let obs = String(v.observacao || '').replace(RegexNotaFora, '').trim()
  if (c.nota) obs = `${c.nota} ${obs}`.trim()
  const bloqueio = c.erro || (c.generico && !obs ? 'Endereço genérico: escreva na observação onde a peça foi deixada.' : null)
  return { ...c, bloqueio, payload: { endereco: c.lista.join(', '), observacao: obs } }
}

function PreviaEndereco({ end }) {
  return (
    <div className="mq-campo medio inv-cheio inv-previa" role="status">
      {end.lista.length > 0 && !end.erro && <span>Vai gravar: <b>{end.lista.join(', ')}</b>{end.lista.length > 1 ? ` (${end.lista.length} vãos)` : ''}</span>}
      {end.avisos.map((a) => <small key={a} className="inv-aviso">{a}</small>)}
      {end.bloqueio && <small className="inv-erro">{end.bloqueio}</small>}
    </div>
  )
}

function JanelaHistorico({ item, fechar }) {
  const [linhas, setLinhas] = useState(null)
  useEffect(() => { historico(item.id).then(setLinhas).catch((e) => setLinhas([{ id: 0, detalhe: e.message }])) }, [item.id])
  return (
    <Janela titulo="Histórico" sub={item.descricao} fechar={fechar}>
      {!linhas ? <p className="mq-dica">Carregando...</p> : !linhas.length ? <p className="mq-dica">Sem alterações no Radar.</p> : (
        <ul className="inv-hist">{linhas.map((l) => <li key={l.id}><b>{l.tipo}</b> {l.detalhe}<small>{l.registrado_por_nome} · {l.registrado_em && new Date(l.registrado_em).toLocaleString('pt-BR')}</small></li>)}</ul>
      )}
    </Janela>
  )
}

function JanelaCadastro({ texto, layout, categorias, categoria, fechar, salvar, salvarPeso }) {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')
  const [mat, setMat] = useState(null)
  const [cat, setCat] = useState(categoria || '')
  const ehMedida = /^\d+([.,]\d+)?$/.test(String(texto || '').trim())
  const [v, setV] = useState({ lote: ehMedida ? '' : texto || '', cliente_codigo: '', cliente_nome: '', pedido: '', comprimento: '', largura: '', gramatura: '', cfm: '', endereco: '', observacao: '' })
  useEffect(() => { materiais().then(setLista).catch((e) => setErro(e.message)) }, [])
  const end = String(v.endereco || '').trim() ? montarEndereco(v, layout) : null
  // fio, mola, fibra, cola: só nome, peso e observação (sem endereço, medidas nem código do CIGAM: usuário, 29/12/2026)
  const ehPeso = !!categorias.find((c) => c.k === cat)?.peso
  const [nome, setNome] = useState(ehMedida ? '' : texto || '')
  const [peso, setPeso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const kg = lerPeso(peso)
  const pronto = ehPeso ? nome.trim() && (!peso.trim() || kg > 0) && !ocupado : mat && cat && !end?.bloqueio
  async function enviar(e) {
    e.preventDefault()
    if (!pronto) return
    if (!ehPeso) return salvar({ ...v, ...(end ? end.payload : {}), cd_material: mat.cd_material, categoria: cat })
    setOcupado(true)
    try { await salvarPeso({ categoria: cat, descricao: nome.trim(), observacao: v.observacao, peso: peso.trim() ? kg : null }) }
    catch (x) { setErro(x.message); setOcupado(false) }
  }
  return (
    <Janela titulo={ehPeso ? 'Cadastrar material por peso' : 'Cadastrar peça não encontrada'} sub={ehPeso ? 'Só nome e peso. Não precisa de código do CIGAM.' : 'Fica só no inventário, marcada “cadastrar no CIGAM”.'} fechar={fechar}>
      {erro && <div className="iq-alerta">{erro}</div>}
      <form onSubmit={enviar}>
        <fieldset className="mq-grade">
          <label className="mq-campo medio"><span>Categoria *</span>
            <select className="iq-select" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">Escolha</option>
              {categorias.map((c) => <option key={c.k} value={c.k}>{c.nome}</option>)}
            </select></label>
          {ehPeso && <Campo rotulo="Nome do material *" largo placeholder="ex. FIO MONOSUISSE 20-70 H 0,70" maxLength={200} value={nome} onChange={(e) => setNome(e.target.value)} />}
          {ehPeso && <Campo rotulo="Peso (kg)" inputMode="decimal" autoComplete="off" value={peso} onChange={(e) => setPeso(e.target.value)} />}
          {ehPeso && <Campo rotulo="Observação" largo value={v.observacao} onChange={(e) => setV({ ...v, observacao: e.target.value })} />}
          {cat && !ehPeso && <EscolherMaterial lista={lista} mat={mat} setMat={setMat} />}
          {cat && !ehPeso && [['lote', 'Lote'], ['cliente_codigo', 'Código do cliente'], ['cliente_nome', 'Nome do cliente'], ['pedido', 'Pedido / série'],
            ['comprimento', 'Comprimento (m)'], ['largura', 'Largura (m)'], ['gramatura', 'Gramatura (g/m²)'], ['cfm', 'CFM'],
            ['endereco', 'Endereço: 1º vão (ex. P1-A-1) ou local livre (ex. TELAS EM PROCESSO)'], ['observacao', 'Observação']].map(([k, r]) =>
            <Campo key={k} rotulo={r} largo={k === 'observacao' || k === 'cliente_nome'} inputMode={DECIMAIS.has(k) ? 'decimal' : undefined}
              value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />)}
          {!ehPeso && end && <PreviaEndereco end={end} />}
        </fieldset>
        {!cat && <p className="mq-dica">Escolha a categoria para ver os campos.</p>}
        <div className="eq-janela-rodape"><button type="submit" className="iq-btn prim" disabled={!pronto}>{ehPeso && kg > 0 ? 'Cadastrar e lançar peso' : 'Cadastrar'}</button></div>
      </form>
    </Janela>
  )
}

// Grifa o que a busca pegou (pedido do usuário 23/12/2026: "o filtro pegou lote, grifar ele").
const juntar = (partes) => partes.filter(Boolean).flatMap((p, k) => (k ? [' · ', p] : [p]))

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
  if (mc.length) return <>{juntar(mc.map((x, k) => <span key={k}>{g(x.CO)} × {g(x.LA)}</span>))}{i.quantidade != null ? ` = ${num(i.quantidade)} m²` : ''}</>
  if (i.tipo_contagem === 'PESO' || i.comprimento == null || i.largura == null) return <>{medidaTexto(i)}</>
  if (emUnidade(i)) return <>{g(i.comprimento)} × {g(i.largura)} · 1 un</>
  return <>{g(i.comprimento)} × {g(i.largura)}{i.quantidade != null ? ` = ${num(i.quantidade)} m²` : ''}</>
}

// Material do CIGAM pelo código ou nome (cadastro e "Definir material").
function EscolherMaterial({ lista, mat, setMat }) {
  const [busca, setBusca] = useState('')
  const achados = useMemo(() => {
    const t = norm(busca)
    if (!lista || t.length < 2) return []
    return lista.filter((m) => norm(m.cd_material).startsWith(t) || norm(m.descricao).includes(t)).slice(0, 30)
  }, [lista, busca])
  return mat ? <div className="mq-campo medio inv-cheio"><span>Material do CIGAM *</span>
    <div className="inv-mat-escolhido"><b>{mat.cd_material}</b> {mat.descricao}<button type="button" className="iq-icone" aria-label="Trocar material" onClick={() => setMat(null)}><X size={16} /></button></div></div>
    : <label className="mq-campo medio inv-cheio"><span>Material do CIGAM * (código ou nome)</span>
      <input className="iq-select" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={lista ? 'Digite 2 ou mais letras' : 'Carregando lista...'} />
      {!!achados.length && <ul className="inv-mat-lista">{achados.map((m) => <li key={m.cd_material}><button type="button" onClick={() => setMat(m)}><b>{m.cd_material}</b> {m.descricao}{m.unidade ? ` (${m.unidade})` : ''}</button></li>)}</ul>}
    </label>
}

// Nome padrão em peça sem material (planilhas antigas): pedido do usuário 23/12/2026.
function JanelaMaterial({ item, fechar, salvar }) {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')
  const [mat, setMat] = useState(null)
  useEffect(() => { materiais().then(setLista).catch((e) => setErro(e.message)) }, [])
  return (
    <Janela titulo={item.cd_material ? 'Trocar material' : 'Definir material'} sub={`${item.cd_material ? item.cd_material + ' ' : ''}${item.descricao}${item.complemento ? ' · ' + item.complemento : ''} · ${medidaTexto(item)}`} fechar={fechar}>
      {erro && <div className="iq-alerta">{erro}</div>}
      <form onSubmit={(e) => { e.preventDefault(); if (mat && mat.cd_material !== item.cd_material) salvar({ cd_material: mat.cd_material }); else if (mat) fechar() }}>
        <fieldset className="mq-grade"><EscolherMaterial lista={lista} mat={mat} setMat={setMat} /></fieldset>
        <p className="mq-dica">{item.cd_material ? 'A troca fica no histórico; o nome da planilha continua no complemento.' : `A peça passa a ter o nome padrão do CIGAM. O nome atual (${item.descricao}) fica no complemento e no histórico.`}</p>
        <div className="eq-janela-rodape"><button type="submit" className="iq-btn prim" disabled={!mat}>Salvar material</button></div>
      </form>
    </Janela>
  )
}
