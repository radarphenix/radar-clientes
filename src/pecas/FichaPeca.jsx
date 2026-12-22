import { useEffect, useRef, useState } from 'react'
import { Archive, ArrowLeftRight, MapPin, Minus, Pencil, Plus, RotateCcw, Scale, Trash2, User, X } from 'lucide-react'
import { historico, inativar, removerFoto, urlFoto } from './api'
import { Foto } from '../equipamentos/Partes'
import { quando } from '../equipamentos/textos'
import { qtd } from './dadosPecas'

const sinal = (n) => (n > 0 ? `+${n}` : String(n))
const TITULO = {
  CADASTRO: () => <>Cadastrada</>,
  ENTRADA: (m) => <><b>Entrada de {m.quantidade}</b> em {m.para}</>,
  TRANSFERENCIA: (m) => <>{m.quantidade}: {m.de} → <b>{m.para}</b></>,
  SAIDA: (m) => <><b>Saída de {m.quantidade}</b> de {m.de}</>,
  AJUSTE: (m) => <><b>Ajuste {sinal(m.quantidade)}</b>: {m.detalhe}</>,
  ALTERACAO: (m) => m.detalhe,
  INATIVACAO: (m) => <><b>Inativada</b>: {m.detalhe}</>,
  REATIVACAO: (m) => <><b>Reativada</b>: {m.detalhe}</>,
}

function JanelaInativar({ peca, fechar, pronto }) {
  const reativar = !peca.ativo
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close() }, [])
  async function gravar(e) {
    e.preventDefault(); setErro(''); setSalvando(true)
    try { await inativar(peca.id, !reativar, motivo); await pronto() } catch (x) { setErro(x.message); setSalvando(false) }
  }
  return (
    <dialog ref={ref} className="eq-janela" aria-label={reativar ? 'Reativar peça' : 'Inativar peça'} onCancel={(e) => { e.preventDefault(); if (!salvando) fechar() }}>
      <div className="eq-janela-topo">
        <div><strong>{reativar ? 'Reativar' : 'Inativar'}: {peca.descricao}</strong><span>{peca.codigo}</span></div>
        <button type="button" className="iq-icone" aria-label="Fechar" disabled={salvando} onClick={fechar}><X size={20} /></button>
      </div>
      {!reativar && <p className="mq-dica">A peça sai da pesquisa e não pode mais ser movimentada. O histórico fica guardado.</p>}
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      <form onSubmit={gravar}>
        <label className="mq-campo"><span>Motivo *</span><textarea rows={3} maxLength={500} placeholder={reativar ? '' : 'Ex.: não usamos mais'} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
        <div className="eq-janela-rodape eq-rodape-baixa"><button type="submit" className={`iq-btn ${reativar ? 'prim' : 'perigo'}`} disabled={salvando || motivo.trim().length < 3}>{salvando ? 'Salvando...' : reativar ? 'Reativar' : 'Inativar'}</button></div>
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
        <div><strong>{foto.serie_id ? 'Foto da série' : 'Foto da peça'}</strong><span>{[foto.criado_por_nome, quando(foto.criado_em)].filter(Boolean).join(' · ')}</span></div>
        {podeRemover && <button type="button" className="iq-icone perigo" aria-label="Remover foto" onClick={remover}><Trash2 size={18} /></button>}
        <button type="button" className="iq-icone" aria-label="Fechar" onClick={fechar}><X size={20} /></button>
      </div>
      {url ? <img src={url} alt="Foto da peça" /> : <p className="mq-dica">{erro || 'Carregando a foto...'}</p>}
    </dialog>
  )
}

export default function FichaPeca({ peca: p, permissoes, movimentar, editar, recarregar }) {
  const { podeMovimentar, podeEditar, podeAjustar } = permissoes
  const [movimentos, setMovimentos] = useState(null)
  const [erro, setErro] = useState('')
  const [ampliada, setAmpliada] = useState(null)
  const [inativando, setInativando] = useState(false)
  useEffect(() => {
    let vivo = true
    historico(p.id).then((m) => vivo && setMovimentos(m)).catch((x) => vivo && setErro(x.message))
    return () => { vivo = false }
  }, [p])

  async function remover() {
    if (!window.confirm('Remover esta foto da ficha?')) return
    try { await removerFoto(ampliada.id); setAmpliada(null); await recarregar() } catch (x) { setAmpliada(null); setErro(x.message) }
  }
  const campos = [['Código', p.codigo], ['Fabricante', p.fabricante], ['Referência / medida', p.referencia], ['Unidade', p.unidade],
    ['Estoque mínimo', p.estoque_minimo || ''], ['Número de série', p.controla_serie ? 'Controla' : ''], ['Observações', p.observacoes]].filter((c) => c[1] !== '' && c[1] != null)

  return (
    <div className="painel iq-raiz mq-raiz eq-raiz">
      <div className="mq-form-topo">
        <h2>{p.descricao}</h2>
        {p.abaixo && <span className="mq-selo semvenda">Abaixo do mínimo</span>}
        {!p.ativo && <span className="mq-selo recusado">Inativa</span>}
        <span className="mq-meta">{[p.codigo, p.fabricante, p.referencia].filter(Boolean).join(' · ')}</span>
      </div>
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      {!p.ativo && <div className="iq-alerta eq-baixada">Inativada em {quando(p.inativada_em)} por {p.inativada_por_nome}. Motivo: {p.inativada_motivo}</div>}

      <div className={`eq-agora pc-total ${p.abaixo ? 'pendente' : ''}`}>
        <Scale size={26} aria-hidden="true" />
        <div><strong>{qtd(p.total, p.unidade)}</strong><span>{p.estoque_minimo ? `Mínimo: ${p.estoque_minimo}` : 'Sem estoque mínimo'}</span></div>
        {podeEditar && p.ativo && <button type="button" className="iq-btn prim" onClick={() => movimentar(p, 'ENTRADA')}><Plus size={16} /> Entrada</button>}
      </div>

      <h3 className="mq-titulo-secao">Onde estão</h3>
      {!p.saldos.length ? <p className="mq-dica">Nenhuma quantidade{podeEditar && p.ativo ? '. Toque em Entrada para informar.' : '.'}</p> : (
        <ul className="pc-saldos">
          {p.saldos.map((s) => (
            <li key={s.chave} className={s.pessoaInativa ? 'pendente' : ''}>
              {s.local_id ? <MapPin size={18} aria-hidden="true" /> : <User size={18} aria-hidden="true" />}
              <div><strong>{s.onde}{s.pessoaInativa ? ' (desativado)' : ''}</strong><span>Atualizado em {quando(s.atualizado_em)}{s.informado_por_nome ? `, informado por ${s.informado_por_nome}` : ''}</span></div>
              <b className="pc-qtd">{s.quantidade}</b>
              {p.ativo && <span className="pc-saldo-acoes">
                {podeMovimentar && <button type="button" className="iq-icone" aria-label={`Transferir de ${s.onde}`} title="Transferir" onClick={() => movimentar(p, 'TRANSFERENCIA', s.chave)}><ArrowLeftRight size={17} /></button>}
                {podeMovimentar && <button type="button" className="iq-icone" aria-label={`Saída de ${s.onde}`} title="Saída / uso" onClick={() => movimentar(p, 'SAIDA', s.chave)}><Minus size={17} /></button>}
                {podeAjustar && !p.controla_serie && <button type="button" className="iq-icone" aria-label={`Ajustar ${s.onde}`} title="Ajuste por contagem" onClick={() => movimentar(p, 'AJUSTE', s.chave)}><Scale size={17} /></button>}
              </span>}
            </li>
          ))}
        </ul>
      )}

      {p.controla_serie && <>
        <h3 className="mq-titulo-secao">Séries ({p.series.length})</h3>
        {!p.series.length ? <p className="mq-dica">Nenhuma série{podeEditar && p.ativo ? '. Toque em Entrada para informar.' : '.'}</p> : (
          <ul className="pc-series">
            {p.series.map((s) => (
              <li key={s.id}>
                <div><strong>{s.numero_serie}</strong><span>{s.local_id ? <MapPin size={14} aria-hidden="true" /> : <User size={14} aria-hidden="true" />} {s.onde}</span></div>
                <div className="pc-series-fotos">
                  {s.fotos.map((f) => <button type="button" key={f.id} aria-label={`Ampliar foto da série ${s.numero_serie}`} onClick={() => setAmpliada(f)}><Foto id={f.id} ler={urlFoto} /></button>)}
                  {!s.fotos.length && <span className="mq-dica">sem foto</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </>}

      {(podeEditar || podeAjustar) && <div className="eq-acoes">
        {podeEditar && p.ativo && <button type="button" className="iq-btn sec" onClick={editar}><Pencil size={16} /> Editar</button>}
        {podeAjustar && <button type="button" className={`iq-btn ${p.ativo ? 'perigo' : 'sec'}`} onClick={() => setInativando(true)}>{p.ativo ? <Archive size={16} /> : <RotateCcw size={16} />} {p.ativo ? 'Inativar' : 'Reativar'}</button>}
      </div>}

      <h3 className="mq-titulo-secao">Fotos</h3>
      {!p.fotos.length && <p className="mq-dica">Sem foto.{podeEditar && p.ativo ? ' Para incluir, toque em Editar.' : ''}</p>}
      <div className="eq-galeria">
        {p.fotos.map((f) => <button type="button" key={f.id} aria-label="Ampliar foto" onClick={() => setAmpliada(f)}><Foto id={f.id} ler={urlFoto} /></button>)}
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
              {m.series && <em>Série(s): {m.series}</em>}
              {m.observacao && <em>{m.observacao}</em>}
            </li>
          ))}
        </ol>
      )}
      {inativando && <JanelaInativar peca={p} fechar={() => setInativando(false)} pronto={async () => { await recarregar(); setInativando(false) }} />}
      {ampliada && <FotoAmpliada foto={ampliada} podeRemover={podeAjustar} fechar={() => setAmpliada(null)} remover={remover} />}
    </div>
  )
}
