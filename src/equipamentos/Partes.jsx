import { useEffect, useRef, useState } from 'react'
import { Camera, Image as Imagem, MapPin, User, X } from 'lucide-react'
import { urlFoto, TIPOS_FOTO, enviarFotos, informarLocal } from './api'
import { identificacao } from './textos'

export function Foto({ id, alt = '' }) {
  const [lida, setLida] = useState({ id: null, url: '' })
  const ref = useRef(null)
  useEffect(() => {   // só baixa quando aparece na tela
    if (!id) return
    let vivo = true
    const obs = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return
      obs.disconnect()
      urlFoto(id).then((url) => vivo && setLida({ id, url })).catch(() => {})
    }, { rootMargin: '200px' })
    obs.observe(ref.current)
    return () => { vivo = false; obs.disconnect() }
  }, [id])
  return <span className="eq-foto" ref={ref}>{id && lida.id === id ? <img src={lida.url} alt={alt} /> : <Imagem size={22} aria-hidden="true" />}</span>
}

function FotoLocal({ arquivo }) {
  const ref = useRef(null)
  useEffect(() => {
    const url = URL.createObjectURL(arquivo)
    ref.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [arquivo])
  return <span className="eq-foto"><img ref={ref} alt="" /></span>
}

/** Fotos escolhidas que ainda vão subir ao salvar. */
export function EscolherFotos({ fotos, mudar, tipoPadrao = 'GERAL', disabled }) {
  return (
    <div className="eq-escolher">
      <label className={`iq-btn sec eq-botao-foto ${disabled ? 'parado' : ''}`}>
        <Camera size={17} /> Foto
        <input type="file" accept="image/*" multiple disabled={disabled} onChange={(e) => {
          const novas = [...e.target.files].map((arquivo) => ({ chave: Math.random().toString(36).slice(2), arquivo, tipo: tipoPadrao }))
          e.target.value = ''
          mudar([...fotos, ...novas])
        }} />
      </label>
      {fotos.map((f) => (
        <div className="eq-foto-nova" key={f.chave}>
          <FotoLocal arquivo={f.arquivo} />
          <select className="iq-select" aria-label="Tipo da foto" disabled={disabled} value={f.tipo} onChange={(e) => mudar(fotos.map((x) => (x === f ? { ...f, tipo: e.target.value } : x)))}>
            {TIPOS_FOTO.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          <button type="button" className="iq-icone perigo" disabled={disabled} aria-label="Tirar foto da lista" onClick={() => mudar(fotos.filter((x) => x !== f))}><X size={16} /></button>
        </div>
      ))}
    </div>
  )
}

/** Onde está (um toque) e quem informou. valor = { local_id, pessoa_id, informado_por, observacao } */
export function EscolherOnde({ valor, mudar, locais, pessoas }) {
  const [filtro, setFiltro] = useState('')
  const visiveis = pessoas.filter((p) => p.nome.toLowerCase().includes(filtro.trim().toLowerCase()))
  return (
    <div className="eq-onde">
      <span className="mq-rotulo">Onde está *</span>
      <div className="eq-opcoes">
        {locais.map((l) => (
          <button type="button" key={l.id} aria-pressed={valor.local_id === l.id} className={`eq-opcao ${valor.local_id === l.id ? 'ativo' : ''}`}
            onClick={() => mudar({ ...valor, local_id: l.id, pessoa_id: null })}><MapPin size={16} /> {l.nome}</button>
        ))}
      </div>
      <span className="mq-rotulo">ou com quem está</span>
      {pessoas.length > 8 && <input type="search" aria-label="Filtrar pessoas" placeholder="Filtrar pelo nome" value={filtro} onChange={(e) => setFiltro(e.target.value)} />}
      <div className="eq-opcoes eq-pessoas">
        {visiveis.map((p) => (
          <button type="button" key={p.user_id} aria-pressed={valor.pessoa_id === p.user_id} className={`eq-opcao ${valor.pessoa_id === p.user_id ? 'ativo' : ''}`}
            onClick={() => mudar({ ...valor, pessoa_id: p.user_id, local_id: null })}><User size={16} /> {p.nome}</button>
        ))}
      </div>
      <div className="mq-grade">
        <label className="mq-campo medio"><span>Quem informou *</span>
          <select className="iq-select" value={valor.informado_por} onChange={(e) => mudar({ ...valor, informado_por: e.target.value })}>
            {pessoas.map((p) => <option key={p.user_id} value={p.user_id}>{p.nome}</option>)}
          </select>
        </label>
        <label className="mq-campo medio"><span>Observação</span><input maxLength={500} value={valor.observacao || ''} onChange={(e) => mudar({ ...valor, observacao: e.target.value })} /></label>
      </div>
    </div>
  )
}

export function InformarLocal({ unidade, dados, usuarioId, fechar, pronto }) {
  const [onde, setOnde] = useState({ local_id: null, pessoa_id: null, informado_por: usuarioId, observacao: '' })
  const [fotos, setFotos] = useState([])
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close() }, [])
  async function gravar(destino) {
    setErro(''); setSalvando(true)
    try {
      const movimentoId = await informarLocal(unidade.id, destino)
      const falhas = await enviarFotos(fotos, { equipamentoId: unidade.equipamento_id, unidadeId: unidade.id, movimentoId })
      pronto(falhas.length ? `Local salvo, mas ${falhas.length} foto(s) não subiram: ${falhas[0].erro}` : 'Local atualizado.')
    } catch (e) { setErro(e.message); setSalvando(false) }
  }
  return (
    <dialog ref={ref} className="eq-janela" aria-label="Informar local" onCancel={(e) => { e.preventDefault(); if (!salvando) fechar() }}>
      <div className="eq-janela-topo">
        <div><strong>{unidade.equipamento.descricao}</strong><span>{identificacao(unidade)}</span><span>Agora: <b>{unidade.onde}</b></span></div>
        <button type="button" className="iq-icone" aria-label="Fechar" disabled={salvando} onClick={fechar}><X size={20} /></button>
      </div>
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      {!unidade.pessoaInativa && <button type="button" className="iq-btn sec eq-continua" disabled={salvando}
        onClick={() => gravar({ ...onde, local_id: unidade.local_id, pessoa_id: unidade.pessoa_id })}>Continua {unidade.local_id ? 'em' : 'com'} {unidade.onde}</button>}
      <EscolherOnde valor={onde} mudar={setOnde} locais={dados.locais} pessoas={dados.pessoas} />
      <EscolherFotos fotos={fotos} mudar={setFotos} disabled={salvando} />
      <div className="eq-janela-rodape">
        <button type="button" className="iq-btn prim" disabled={salvando || (!onde.local_id && !onde.pessoa_id)} onClick={() => gravar(onde)}>{salvando ? 'Salvando...' : 'Confirmar'}</button>
      </div>
    </dialog>
  )
}
