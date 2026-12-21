import { useEffect, useRef, useState } from 'react'
import { MapPin, Pencil, Plus, Trash2, X } from 'lucide-react'
import { historico, enviarFotos, removerFoto, urlFoto, nomeTipoFoto } from './api'
import { EscolherFotos, Foto } from './Partes'
import { identificacao, fabricanteModelo, quando } from './textos'

const data = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR') : '')
const TITULO = {
  CADASTRO: (m) => <>Cadastrada em <b>{m.para}</b></>,
  MUDANCA: (m) => <>{m.de} → <b>{m.para}</b></>,
  CONFIRMACAO: (m) => <>Confirmada em <b>{m.para}</b></>,
  ALTERACAO: (m) => m.detalhe,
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
        <div><strong>{nomeTipoFoto(foto.tipo)}</strong><span>{[foto.criado_por_nome, quando(foto.criado_em)].filter(Boolean).join(' · ')}</span></div>
        {podeRemover && <button type="button" className="iq-icone perigo" aria-label="Remover foto" onClick={remover}><Trash2 size={18} /></button>}
        <button type="button" className="iq-icone" aria-label="Fechar" onClick={fechar}><X size={20} /></button>
      </div>
      {url ? <img src={url} alt={nomeTipoFoto(foto.tipo)} /> : <p className="mq-dica">{erro || 'Carregando a foto...'}</p>}
    </dialog>
  )
}

export default function FichaUnidade({ unidade: u, podeInformar, podeEditar, podeAjustar, informar, editar, outra, recarregar, avisar }) {
  const e = u.equipamento
  const [movimentos, setMovimentos] = useState(null)
  const [erro, setErro] = useState('')
  const [novas, setNovas] = useState([])
  const [enviando, setEnviando] = useState(false)
  const [ampliada, setAmpliada] = useState(null)
  useEffect(() => {   // u muda a cada releitura da lista: o histórico acompanha
    let vivo = true
    historico(u.id).then((m) => vivo && setMovimentos(m)).catch((x) => vivo && setErro(x.message))
    return () => { vivo = false }
  }, [u])

  async function subir() {
    setEnviando(true); setErro('')
    const falhas = await enviarFotos(novas, { equipamentoId: e.id, unidadeId: u.id })
    setNovas(falhas)   // as que falharam ficam para tentar de novo
    if (falhas.length) setErro(`${falhas.length} foto(s) não subiram: ${falhas[0].erro}`)
    else avisar('Fotos salvas.')
    await recarregar()
    setEnviando(false)
  }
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
        <span className="mq-meta">{[fabricanteModelo(e), identificacao(u)].filter(Boolean).join(' · ')}</span>
      </div>
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}

      <div className={`eq-agora ${u.pessoaInativa ? 'pendente' : ''}`}>
        <MapPin size={26} aria-hidden="true" />
        <div><strong>{u.onde}</strong><span>Informado por {u.informado_por_nome} em {quando(u.local_em)}</span>
          {u.pessoaInativa && <span>Este usuário foi desativado. Informe onde a máquina está.</span>}</div>
        {podeInformar && <button type="button" className="iq-btn prim" onClick={() => informar(u)}>Informar local</button>}
      </div>
      {podeEditar && <div className="eq-acoes">
        <button type="button" className="iq-btn sec" onClick={editar}><Pencil size={16} /> Editar</button>
        <button type="button" className="iq-btn sec" onClick={outra}><Plus size={16} /> Outra série desta máquina</button>
      </div>}

      <h3 className="mq-titulo-secao">Fotos</h3>
      {u.semFotoPlaqueta && <p className="mq-dica">Falta a foto da plaqueta com o número de série.</p>}
      <div className="eq-galeria">
        {fotos.map((f) => <button type="button" key={f.id} onClick={() => setAmpliada(f)}><Foto id={f.id} alt="" /><span>{nomeTipoFoto(f.tipo)}</span></button>)}
      </div>
      {podeEditar && <EscolherFotos fotos={novas} mudar={setNovas} tipoPadrao={u.semFotoPlaqueta ? 'PLAQUETA' : 'GERAL'} disabled={enviando} />}
      {!!novas.length && <button type="button" className="iq-btn prim" disabled={enviando} onClick={subir}>{enviando ? 'Enviando...' : `Enviar ${novas.length} foto(s)`}</button>}

      <h3 className="mq-titulo-secao">Dados</h3>
      <dl className="eq-dados">{campos.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>

      <h3 className="mq-titulo-secao">Histórico</h3>
      {!movimentos ? <p className="mq-dica">Carregando...</p> : (
        <ol className="eq-historico">
          {movimentos.map((m) => {
            const doMovimento = u.fotos.filter((f) => f.movimento_id === m.id)
            return (
              <li key={m.id} className={m.tipo.toLowerCase()}>
                <div>{TITULO[m.tipo]?.(m)}</div>
                <span>{quando(m.registrado_em)} · {m.informado_por_nome ? `informado por ${m.informado_por_nome}` : `por ${m.registrado_por_nome}`}
                  {m.informado_por_nome && m.informado_por !== m.registrado_por ? `, registrado por ${m.registrado_por_nome}` : ''}</span>
                {m.observacao && <em>{m.observacao}</em>}
                {!!doMovimento.length && <div className="eq-galeria mini">{doMovimento.map((f) => <button type="button" key={f.id} aria-label="Ampliar foto" onClick={() => setAmpliada(f)}><Foto id={f.id} /></button>)}</div>}
              </li>
            )
          })}
        </ol>
      )}
      {ampliada && <FotoAmpliada foto={ampliada} podeRemover={podeAjustar} fechar={() => setAmpliada(null)} remover={remover} />}
    </div>
  )
}
