import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Camera, Image as Imagem, MapPin, User, X } from 'lucide-react'
import { urlFoto, informarLocal } from './api'
import { identificacao } from './textos'

export function Foto({ id, alt = '', ler = urlFoto }) {
  const [lida, setLida] = useState({ id: null, url: '' })
  const ref = useRef(null)
  useEffect(() => {   // só baixa quando aparece na tela
    if (!id) return
    let vivo = true
    const obs = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return
      obs.disconnect()
      ler(id).then((url) => vivo && setLida({ id, url })).catch(() => {})
    }, { rootMargin: '200px' })
    obs.observe(ref.current)
    return () => { vivo = false; obs.disconnect() }
  }, [id, ler])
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

/** Câmera dentro do Radar (getUserMedia). O atributo "capture" do input é só dica e vários
 *  navegadores (Samsung Internet, alguns Android, computador) o ignoram e abrem a galeria. */
function CameraDireta({ tirada, fechar }) {
  const video = useRef(null)
  const [erro, setErro] = useState('')
  useEffect(() => {
    let fluxo = null
    let vivo = true
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false })
      .then((f) => {
        if (!vivo) { f.getTracks().forEach((t) => t.stop()); return }
        fluxo = f
        video.current.srcObject = f
      })
      .catch((e) => setErro(e?.name === 'NotAllowedError' ? 'bloqueada' : 'Não foi possível abrir a câmera neste aparelho. Use o botão Galeria.'))
    return () => { vivo = false; fluxo?.getTracks().forEach((t) => t.stop()) }
  }, [])
  const capturar = () => {
    const v = video.current
    if (!v?.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d').drawImage(v, 0, 0)
    c.toBlob((b) => { if (b) tirada(new File([b], `foto-${Date.now()}.jpg`, { type: 'image/jpeg' })) }, 'image/jpeg', 0.9)
  }
  return createPortal(
    <div className="eq-camera" role="dialog" aria-modal="true" aria-label="Câmera">
      {erro === 'bloqueada' ? (
        <div className="eq-camera-erro">
          <div>
            <strong>A câmera está bloqueada para o Radar.</strong>
            <ol>
              <li>No celular: <b>Configurações</b> → <b>Aplicativos</b> → <b>Chrome</b> ou <b>Samsung Internet</b> (o navegador que instalou o Radar) → <b>Permissões</b> → <b>Câmera</b> → <b>Permitir</b>.</li>
              <li>No navegador: <b>Chrome</b>: ⋮ → Configurações → Configurações do site → Câmera. <b>Samsung Internet</b>: ☰ → Configurações → Sites e downloads → Permissões do site → Câmera. Libere <b>radarphenix.pages.dev</b>.</li>
              <li>Feche o Radar por completo, abra de novo e, na pergunta da câmera, toque em <b>Permitir</b>.</li>
            </ol>
            <p>Enquanto isso, use o botão <b>Galeria</b>.</p>
          </div>
        </div>
      ) : erro ? <p className="eq-camera-erro">{erro}</p> : <video ref={video} autoPlay playsInline muted />}
      <div className="eq-camera-botoes">
        {!erro && <button type="button" className="iq-btn prim grande" onClick={capturar}><Camera size={20} /> Capturar</button>}
        <button type="button" className="iq-btn grande" onClick={fechar}><X size={20} /> Fechar</button>
      </div>
    </div>,
    document.body,
  )
}

/** Fotos escolhidas que ainda vão subir ao salvar. */
export function EscolherFotos({ fotos, mudar, disabled }) {
  const [camera, setCamera] = useState(false)
  const reserva = useRef(null)
  const chave = () => Math.random().toString(36).slice(2)
  const incluir = (e) => {
    const novas = [...e.target.files].map((arquivo) => ({ chave: chave(), arquivo }))
    e.target.value = ''
    mudar([...fotos, ...novas])
  }
  const abrirCamera = () => {
    if (navigator.mediaDevices?.getUserMedia && window.isSecureContext) setCamera(true)
    else reserva.current.click()   // sem getUserMedia: tenta o input com capture
  }
  return (
    <div className="eq-escolher">
      <button type="button" className="iq-btn sec" disabled={disabled} onClick={abrirCamera}><Camera size={17} /> Tirar foto</button>
      <input ref={reserva} type="file" accept="image/*" capture="environment" hidden onChange={incluir} />
      {camera && <CameraDireta fechar={() => setCamera(false)} tirada={(arquivo) => { mudar([...fotos, { chave: chave(), arquivo }]); setCamera(false) }} />}
      <label className={`iq-btn sec eq-botao-foto ${disabled ? 'parado' : ''}`}>
        <Imagem size={17} /> Galeria
        <input type="file" accept="image/*" multiple disabled={disabled} onChange={incluir} />
      </label>
      {fotos.map((f) => (
        <div className="eq-foto-nova" key={f.chave}>
          <FotoLocal arquivo={f.arquivo} />
          <button type="button" className="iq-icone perigo" disabled={disabled} aria-label="Tirar foto da lista" onClick={() => mudar(fotos.filter((x) => x !== f))}><X size={16} /></button>
        </div>
      ))}
    </div>
  )
}

/** Onde está (um toque) e quem informou. valor = { local_id, pessoa_id, informado_por, observacao } */
export function EscolherOnde({ valor, mudar, locais, pessoas, titulo = 'Onde está *' }) {
  const [filtro, setFiltro] = useState('')
  const visiveis = pessoas.filter((p) => p.nome.toLowerCase().includes(filtro.trim().toLowerCase()))
  return (
    <div className="eq-onde">
      <span className="mq-rotulo">{titulo}</span>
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
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close() }, [])
  async function gravar(destino) {
    setErro(''); setSalvando(true)
    try {
      await informarLocal(unidade.id, destino)
      pronto('Local atualizado.')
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
      <div className="eq-janela-rodape">
        <button type="button" className="iq-btn prim" disabled={salvando || (!onde.local_id && !onde.pessoa_id)} onClick={() => gravar(onde)}>{salvando ? 'Salvando...' : 'Confirmar'}</button>
      </div>
    </dialog>
  )
}
