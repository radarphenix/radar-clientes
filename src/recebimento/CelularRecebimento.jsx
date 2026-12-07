import { useEffect, useRef, useState } from 'react'
import '../inspecao/inspecao.css'
import { supabaseUrl, supabaseAnonKey } from '../supabaseClient'
import { reduzirFoto } from '../inspecao/api'

// Página do celular do MWRecebimentoTelas (desktop no GO-Global): o QR Code da janela "Do celular"
// abre /recebimento/celular?t=<código>. A foto vai para a função receb-tela-celular e o desktop
// busca a cada 3 segundos. Sem login: o código da janela aberta no desktop autoriza.
const FUNCAO = `${supabaseUrl}/functions/v1/receb-tela-celular`

async function respostaJson(r) {
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Erro ${r.status}`)
  return j
}

export default function CelularRecebimento() {
  const token = new URLSearchParams(location.search).get('t') || ''
  const [info, setInfo] = useState(null)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(0)
  const [enviadas, setEnviadas] = useState([])
  const [concluido, setConcluido] = useState(false)
  const entrada = useRef(null)
  const camera = useRef(null)

  useEffect(() => {
    fetch(`${FUNCAO}?t=${token}`, { headers: { apikey: supabaseAnonKey } }).then(respostaJson).then(setInfo).catch((e) => setErro(e.message))
  }, [token])

  async function enviar(arquivos) {
    setErro('')
    const lista = [...arquivos]
    setEnviando((n) => n + lista.length)
    for (const f of lista) {
      try {
        const { blob } = await reduzirFoto(f)
        const form = new FormData()
        form.append('nome', f.name || 'foto.jpg')
        form.append('arquivo', blob, 'foto.jpg')
        await respostaJson(await fetch(`${FUNCAO}?t=${token}`, { method: 'POST', headers: { apikey: supabaseAnonKey }, body: form }))
        setEnviadas((e) => [...e, URL.createObjectURL(blob)])
      } catch (e) { setErro(e.message) }
      setEnviando((n) => n - 1)
    }
  }

  if (concluido) {
    return <div className="iq-raiz pagina-celular"><div className="iq-cel"><div className="iq-ok grande">Envio concluído - pode fechar esta página.</div></div></div>
  }
  return (
    <div className="iq-raiz pagina-celular"><div className="iq-cel">
      <img src="https://phenixonline.com.br/wp-content/uploads/2021/05/Logo-azul.png" alt="Phenix" style={{ height: 32, alignSelf: 'flex-start' }} />
      {info ? (
        <div className="iq-card" style={{ gap: 4 }}>
          <b>Fotos da conferência</b>
          <span className="iq-dica">{info.destino || 'Recebimento de telas'}</span>
        </div>
      ) : !erro && <div className="iq-vazio">Abrindo...</div>}
      {erro && <div className="iq-alerta">{erro}</div>}
      {info && (
        <>
          {/* câmera em botão próprio: com "multiple" o Android/iPhone abre só a galeria */}
          <button className="iq-btn prim grande" disabled={enviando > 0} onClick={() => camera.current.click()}>
            {enviando > 0 ? `Enviando ${enviando}...` : '📷 Tirar foto'}
          </button>
          <button className="iq-btn grande" disabled={enviando > 0} onClick={() => entrada.current.click()}>🖼️ Escolher da galeria</button>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { enviar(e.target.files); e.target.value = '' }} />
          <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={(e) => { enviar(e.target.files); e.target.value = '' }} />
          {enviadas.length > 0 && (
            <>
              <div className="iq-ok">{enviadas.length} foto(s) enviada(s). Aparecem no computador em poucos segundos.</div>
              <div className="miniaturas">{enviadas.map((u) => <img key={u} src={u} alt="" />)}</div>
            </>
          )}
          <button className="iq-btn grande" disabled={enviando > 0} onClick={() => { setConcluido(true); window.close() }}>Concluir</button>
        </>
      )}
    </div></div>
  )
}
