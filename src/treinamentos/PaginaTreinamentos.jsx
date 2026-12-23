// Treinamentos: manuais (PDF), fotos e vídeos guardados no Google Drive do Radar ("Treinamentos Radar").
// Tudo passa pela função treinamentos-arquivos (permissão 'treinamentos', padrão só admin); nada é público.
// Contrato em ../../TREINAMENTOS.md.
import { useEffect, useState } from 'react'
import { FileText, Image, PlayCircle, X } from 'lucide-react'
import { supabase, supabaseUrl, supabaseAnonKey } from '../supabaseClient'
import './treinamentos.css'

const FUNCAO = `${supabaseUrl}/functions/v1/treinamentos-arquivos`
const GRUPOS = [
  { nome: 'Documentos', icone: FileText },
  { nome: 'Fotos', icone: Image },
  { nome: 'Videos', titulo: 'Vídeos', icone: PlayCircle },
]

async function cabecalhos() {
  const { data: { session } } = await supabase.auth.getSession()
  return { Authorization: `Bearer ${session?.access_token}`, apikey: supabaseAnonKey }
}

const cache = new Map()
async function urlDe(id) {
  if (!cache.has(id)) {
    cache.set(id, (async () => {
      const r = await fetch(`${FUNCAO}?arquivo=${encodeURIComponent(id)}`, { headers: await cabecalhos() })
      if (!r.ok) { cache.delete(id); throw new Error('Não foi possível abrir o arquivo.') }
      return URL.createObjectURL(await r.blob())
    })())
  }
  return cache.get(id)
}

const tamanho = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
const semExtensao = (n) => n.replace(/\.[^.]+$/, '')

function Miniatura({ arquivo, abrir }) {
  const [src, setSrc] = useState(null)
  useEffect(() => { let vivo = true; urlDe(arquivo.id).then((u) => vivo && setSrc(u)).catch(() => {}); return () => { vivo = false } }, [arquivo.id])
  return (
    <button type="button" className="trein-mini" onClick={() => abrir(arquivo)} title={arquivo.nome}>
      {src ? <img src={src} alt={arquivo.nome} loading="lazy" /> : <span className="trein-mini-vazia" />}
      <span>{semExtensao(arquivo.nome)}</span>
    </button>
  )
}

function Visualizador({ arquivo, fechar }) {
  const [src, setSrc] = useState(null), [erro, setErro] = useState('')
  useEffect(() => { urlDe(arquivo.id).then(setSrc).catch((e) => setErro(e.message)) }, [arquivo.id])
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && fechar()
    window.addEventListener('keydown', tecla); return () => window.removeEventListener('keydown', tecla)
  }, [fechar])
  return (
    <div className="trein-modal" role="dialog" aria-label={arquivo.nome} onClick={fechar}>
      <div className="trein-modal-caixa" onClick={(e) => e.stopPropagation()}>
        <div className="trein-modal-topo">
          <strong>{semExtensao(arquivo.nome)}</strong>
          <button type="button" onClick={fechar} aria-label="Fechar"><X size={22} /></button>
        </div>
        {erro && <p className="trein-erro">{erro}</p>}
        {!src && !erro && <p className="trein-carregando">Carregando...</p>}
        {src && arquivo.tipo.startsWith('image/') && <img src={src} alt={arquivo.nome} />}
        {src && arquivo.tipo.startsWith('video/') && <video src={src} controls autoPlay playsInline />}
        {src && arquivo.tipo === 'application/pdf' && <iframe src={src} title={arquivo.nome} />}
        {src && <a className="trein-baixar" href={src} download={arquivo.nome}>Baixar</a>}
      </div>
    </div>
  )
}

export default function PaginaTreinamentos() {
  const [lista, setLista] = useState(null), [erro, setErro] = useState('')
  const [atual, setAtual] = useState(null), [grupo, setGrupo] = useState('Documentos'), [aberto, setAberto] = useState(null)

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${FUNCAO}?lista=1`, { headers: await cabecalhos() })
        const j = await r.json()
        if (!r.ok) throw new Error(j.error || 'Falha ao carregar os treinamentos.')
        setLista(j.treinamentos)
        if (j.treinamentos.length === 1) setAtual(j.treinamentos[0])
      } catch (e) { setErro(e.message) }
    })()
  }, [])

  if (erro) return <div className="trein"><p className="trein-erro">{erro}</p></div>
  if (!lista) return <div className="carregando-tela">Carregando Treinamentos...</div>

  return (
    <div className="trein">
      <h2>Treinamentos</h2>
      {lista.length === 0 && <p>Nenhum treinamento cadastrado ainda.</p>}
      {lista.length > 1 && (
        <div className="trein-lista">
          {lista.map((t) => (
            <button key={t.id} type="button" className={atual?.id === t.id ? 'ativo' : ''} onClick={() => setAtual(t)}>
              {t.nome} <small>{t.arquivos.length} arquivos</small>
            </button>
          ))}
        </div>
      )}
      {atual && (
        <section>
          <h3>{atual.nome}</h3>
          <div className="trein-abas" role="tablist">
            {GRUPOS.map(({ nome, titulo, icone: Icone }) => (
              <button key={nome} type="button" role="tab" aria-selected={grupo === nome} className={grupo === nome ? 'ativo' : ''} onClick={() => setGrupo(nome)}>
                <Icone size={18} /> {titulo || nome} ({atual.arquivos.filter((a) => a.grupo === nome).length})
              </button>
            ))}
          </div>
          {grupo === 'Fotos' ? (
            <div className="trein-galeria">
              {atual.arquivos.filter((a) => a.grupo === 'Fotos').map((a) => <Miniatura key={a.id} arquivo={a} abrir={setAberto} />)}
            </div>
          ) : (
            <ul className="trein-arquivos">
              {atual.arquivos.filter((a) => a.grupo === grupo).map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => setAberto(a)}>
                    {grupo === 'Videos' ? <PlayCircle size={20} /> : <FileText size={20} />}
                    <span>{semExtensao(a.nome)}</span>
                    <small>{tamanho(a.tamanho)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {aberto && <Visualizador arquivo={aberto} fechar={() => setAberto(null)} />}
    </div>
  )
}
