import { useEffect, useRef, useState } from 'react'
import { Archive, MapPin, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { baixar, historico, removerFoto, urlFoto } from './api'
import { Foto } from './Partes'
import { baixada, identificacao, fabricanteModelo, quando } from './textos'

const data = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR') : '')
const TITULO = {
  CADASTRO: (m) => <>Cadastrada em <b>{m.para}</b></>,
  MUDANCA: (m) => <>{m.de} → <b>{m.para}</b></>,
  CONFIRMACAO: (m) => <>Confirmada em <b>{m.para}</b></>,
  ALTERACAO: (m) => m.detalhe,
  BAIXA: (m) => <><b>Baixa</b>: {m.detalhe}</>,
  REATIVACAO: (m) => <><b>Reativada</b>: {m.detalhe}</>,
}

function JanelaBaixa({ unidade, fechar, pronto }) {
  const reativar = baixada(unidade)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close() }, [])
  async function gravar(e) {
    e.preventDefault(); setErro(''); setSalvando(true)
    try { await baixar(unidade.id, !reativar, motivo); await pronto() } catch (x) { setErro(x.message); setSalvando(false) }
  }
  return (
    <dialog ref={ref} className="eq-janela" aria-label={reativar ? 'Reativar máquina' : 'Dar baixa'} onCancel={(e) => { e.preventDefault(); if (!salvando) fechar() }}>
      <div className="eq-janela-topo">
        <div><strong>{reativar ? 'Reativar' : 'Dar baixa'}: {unidade.equipamento.descricao}</strong><span>{identificacao(unidade)}</span></div>
        <button type="button" className="iq-icone" aria-label="Fechar" disabled={salvando} onClick={fechar}><X size={20} /></button>
      </div>
      {!reativar && <p className="mq-dica">A máquina sai da pesquisa e não pode mais ser alterada. O histórico fica guardado.</p>}
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      <form onSubmit={gravar}>
        <label className="mq-campo"><span>Motivo *</span><textarea rows={3} maxLength={500} placeholder={reativar ? '' : 'Ex.: vendida, sucata, perdida'} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
        <div className="eq-janela-rodape eq-rodape-baixa"><button type="submit" className={`iq-btn ${reativar ? 'prim' : 'perigo'}`} disabled={salvando || motivo.trim().length < 3}>{salvando ? 'Salvando...' : reativar ? 'Reativar' : 'Dar baixa'}</button></div>
      </form>
    </dialog>
  )
}

function FotoAmpliada({ foto, podeRemover, fechar, remover }) {
  const [url, setUrl] = useState('')
  const [erro, setErro] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    d.showModal()
    urlFoto(foto.id).then(setUrl).catch((e) => setErro(e.message))
    return () => d.close()
  }, [foto.id])
  return (
    <dialog ref={ref} className="eq-janela eq-ampliada" aria-label="Foto" onCancel={(e) => { e.preventDefault(); fechar() }}>
      <div className="eq-janela-topo">
        <div><strong>Foto da máquina</strong><span>{[foto.criado_por_nome, quando(foto.criado_em)].filter(Boolean).join(' · ')}</span></div>
        {podeRemover && <button type="button" className="iq-icone perigo" aria-label="Remover foto" onClick={remover}><Trash2 size={18} /></button>}
        <button type="button" className="iq-icone" aria-label="Fechar" onClick={fechar}><X size={20} /></button>
      </div>
      {url ? <img src={url} alt="Foto da máquina" /> : <p className="mq-dica">{erro || 'Carregando a foto...'}</p>}
    </dialog>
  )
}

export default function FichaUnidade({ unidade: u, podeInformar, podeEditar, podeAjustar, informar, editar, outra, recarregar }) {
  const e = u.equipamento
  const [movimentos, setMovimentos] = useState(null)
  const [erro, setErro] = useState('')
  const [ampliada, setAmpliada] = useState(null)
  const [baixando, setBaixando] = useState(false)
  const fora = baixada(u)
  useEffect(() => {   // u muda a cada releitura da lista: o histórico acompanha
    let vivo = true
    historico(u.id).then((m) => vivo && setMovimentos(m)).catch((x) => vivo && setErro(x.message))
    return () => { vivo = false }
  }, [u])

  async function remover() {
    if (!window.confirm('Remover esta foto da ficha?')) return
    try { await removerFoto(ampliada.id); setAmpliada(null); await recarregar() } catch (x) { setAmpliada(null); setErro(x.message) }
  }
  const campos = [['Número de série', u.numero_serie], ['Plaqueta', u.plaqueta], ['Fabricante', e.fabricante], ['Modelo', e.modelo],
    ['Data da compra', data(u.data_compra)], ['Nota fiscal', u.nota_fiscal], ['Garantia até', data(u.garantia_ate)], ['Observações', u.observacoes]].filter((c) => c[1])
  const fotos = [...u.fotos, ...e.fotos]

  return (
    <div className="painel iq-raiz mq-raiz eq-raiz">
      <div className="mq-form-topo">
        <h2>{e.descricao}</h2>
        {u.estado === 'MANUTENCAO' && <span className="mq-selo semvenda">Em manutenção</span>}
        {fora && <span className="mq-selo recusado">Baixada</span>}
        <span className="mq-meta">{[fabricanteModelo(e), identificacao(u)].filter(Boolean).join(' · ')}</span>
      </div>
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}

      {fora && <div className="iq-alerta eq-baixada">Baixada em {quando(u.baixa_em)} por {u.baixa_por_nome}. Motivo: {u.baixa_motivo}</div>}
      <div className={`eq-agora ${u.pessoaInativa ? 'pendente' : ''}`}>
        <MapPin size={26} aria-hidden="true" />
        <div>{fora && <span>Último local</span>}<strong>{u.onde}</strong><span>Informado por {u.informado_por_nome} em {quando(u.local_em)}</span>
          {u.pessoaInativa && <span>Este usuário foi desativado. Informe onde a máquina está.</span>}</div>
        {podeInformar && !fora && <button type="button" className="iq-btn prim" onClick={() => informar(u)}>Informar local</button>}
      </div>
      {(podeEditar || podeAjustar) && <div className="eq-acoes">
        {podeEditar && !fora && <button type="button" className="iq-btn sec" onClick={editar}><Pencil size={16} /> Editar</button>}
        {podeEditar && <button type="button" className="iq-btn sec" onClick={outra}><Plus size={16} /> Outra série desta máquina</button>}
        {podeAjustar && <button type="button" className={`iq-btn ${fora ? 'sec' : 'perigo'}`} onClick={() => setBaixando(true)}>{fora ? <RotateCcw size={16} /> : <Archive size={16} />} {fora ? 'Reativar' : 'Dar baixa'}</button>}
      </div>}

      <h3 className="mq-titulo-secao">Fotos</h3>
      {!fotos.length && <p className="mq-dica">Sem foto.{podeEditar && !fora ? ' Para incluir, toque em Editar.' : ''}</p>}
      <div className="eq-galeria">
        {fotos.map((f) => <button type="button" key={f.id} aria-label="Ampliar foto" onClick={() => setAmpliada(f)}><Foto id={f.id} /></button>)}
      </div>

      <h3 className="mq-titulo-secao">Dados</h3>
      <dl className="eq-dados">{campos.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>

      <h3 className="mq-titulo-secao">Histórico</h3>
      {!movimentos ? <p className="mq-dica">Carregando...</p> : (
        <ol className="eq-historico">
          {movimentos.map((m) => (
            <li key={m.id} className={m.tipo.toLowerCase()}>
              <div>{TITULO[m.tipo]?.(m)}</div>
              <span>{quando(m.registrado_em)} · {m.informado_por_nome ? `informado por ${m.informado_por_nome}` : `por ${m.registrado_por_nome}`}
                {m.informado_por_nome && m.informado_por !== m.registrado_por ? `, registrado por ${m.registrado_por_nome}` : ''}</span>
              {m.observacao && <em>{m.observacao}</em>}
            </li>
          ))}
        </ol>
      )}
      {baixando && <JanelaBaixa unidade={u} fechar={() => setBaixando(false)} pronto={async () => { await recarregar(); setBaixando(false) }} />}
      {ampliada && <FotoAmpliada foto={ampliada} podeRemover={podeAjustar} fechar={() => setAmpliada(null)} remover={remover} />}
    </div>
  )
}
