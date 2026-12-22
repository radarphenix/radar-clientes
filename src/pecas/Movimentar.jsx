import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { ajustar, movimentar, fotosDasSeries } from './api'
import ListaSeries, { novaSerie, conferirSeries } from './ListaSeries'
import { EscolherOnde } from '../equipamentos/Partes'
import { qtd } from './dadosPecas'

const TIPOS = [
  ['ENTRADA', 'Entrada', 'podeEditar'],
  ['TRANSFERENCIA', 'Transferir', 'podeMovimentar'],
  ['SAIDA', 'Saída / uso', 'podeMovimentar'],
  ['AJUSTE', 'Ajuste', 'podeAjustar'],
]
const ondeDe = (s) => (s ? { local_id: s.local_id, pessoa_id: s.pessoa_id } : null)

/** Entrada, transferência, saída e ajuste por contagem de uma peça. tipo e origem (chave do saldo) iniciais vêm do botão tocado. */
export default function Movimentar({ peca, tipo: tipoInicial, origem, dados, usuarioId, permissoes, fechar, pronto }) {
  const comSerie = peca.controla_serie
  const tipos = TIPOS.filter((t) => permissoes[t[2]] && (t[0] === 'ENTRADA' || peca.saldos.length) && !(comSerie && t[0] === 'AJUSTE'))
  const [tipo, setTipo] = useState(tipos.some((t) => t[0] === tipoInicial) ? tipoInicial : tipos[0]?.[0])
  const [de, setDe] = useState(origem || peca.saldos[0]?.chave || '')
  const [quantidade, setQuantidade] = useState('')
  const [para, setPara] = useState({ local_id: null, pessoa_id: null, informado_por: usuarioId, observacao: '' })
  const [motivo, setMotivo] = useState('')
  const [novas, setNovas] = useState(() => [novaSerie()])      // entrada com série
  const [marcadas, setMarcadas] = useState(() => new Set())   // transferência/saída com série
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close() }, [])

  const saldo = peca.saldos.find((s) => s.chave === de)
  const daOrigem = comSerie ? peca.series.filter((s) => s.chave === de) : []
  const conferidas = comSerie && tipo === 'ENTRADA' ? conferirSeries(novas) : null
  const n = !comSerie ? Number(quantidade) : tipo === 'ENTRADA' ? conferidas.preenchidas.length : [...marcadas].filter((id) => daOrigem.some((s) => s.id === id)).length
  const inteiro = comSerie ? n >= 1 && (tipo !== 'ENTRADA' || !conferidas.erro) : quantidade !== '' && Number.isInteger(n) && n >= (tipo === 'AJUSTE' ? 0 : 1)
  const comDestino = tipo === 'ENTRADA' || tipo === 'TRANSFERENCIA'
  const pronta = inteiro && (tipo === 'ENTRADA' || saldo) && (!comDestino || para.local_id || para.pessoa_id)
    && (tipo === 'ENTRADA' || tipo === 'AJUSTE' || n <= saldo.quantidade)
    && (tipo !== 'SAIDA' || para.observacao.trim().length >= 3) && (tipo !== 'AJUSTE' || (motivo.trim().length >= 3 && n !== saldo?.quantidade))

  async function gravar(e) {
    e.preventDefault(); setErro(''); setSalvando(true)
    try {
      if (tipo === 'AJUSTE') await ajustar(peca.id, ondeDe(saldo), n, motivo)
      else await movimentar({ peca_id: peca.id, tipo, quantidade: n, de: ondeDe(saldo), para: comDestino ? { local_id: para.local_id, pessoa_id: para.pessoa_id } : null,
        informado_por: para.informado_por, observacao: para.observacao,
        ...(comSerie && tipo === 'ENTRADA' ? { series: conferidas.preenchidas.map((l) => l.numero_serie.trim()) } : {}),
        ...(comSerie && tipo !== 'ENTRADA' ? { serie_ids: daOrigem.filter((s) => marcadas.has(s.id)).map((s) => s.id) } : {}) })
      const falhas = comSerie && tipo === 'ENTRADA' ? await fotosDasSeries(peca.id, conferidas.preenchidas).catch((x) => [x.message]) : []
      await pronto({ ENTRADA: 'Entrada registrada.', TRANSFERENCIA: 'Transferência registrada.', SAIDA: 'Saída registrada.', AJUSTE: 'Quantidade corrigida.' }[tipo]
        + (falhas.length ? ` Fotos não subiram nas séries: ${falhas.join(', ')}.` : ''))
    } catch (x) { setErro(x.message); setSalvando(false) }
  }

  return (
    <dialog ref={ref} className="eq-janela" aria-label="Movimentar peça" onCancel={(e) => { e.preventDefault(); if (!salvando) fechar() }}>
      <div className="eq-janela-topo">
        <div><strong>{peca.descricao}</strong><span>{peca.codigo}</span><span>Total: <b>{qtd(peca.total, peca.unidade)}</b></span></div>
        <button type="button" className="iq-icone" aria-label="Fechar" disabled={salvando} onClick={fechar}><X size={20} /></button>
      </div>
      <div className="iq-chips pc-tipos" role="tablist">
        {tipos.map(([k, nome]) => <button type="button" role="tab" key={k} aria-selected={tipo === k} className={`iq-chip ${tipo === k ? 'ativo' : ''}`} disabled={salvando}
          onClick={() => { setTipo(k); setErro('') }}>{nome}</button>)}
      </div>
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      <form onSubmit={gravar}>
        <fieldset className="mq-grade" disabled={salvando}>
          {tipo !== 'ENTRADA' && <label className="mq-campo medio"><span>{tipo === 'AJUSTE' ? 'Lugar contado *' : 'Sai de *'}</span>
            <select className="iq-select" value={de} onChange={(e) => { setDe(e.target.value); setMarcadas(new Set()) }}>
              {peca.saldos.map((s) => <option key={s.chave} value={s.chave}>{s.onde}{s.pessoaInativa ? ' (desativado)' : ''}: {s.quantidade}</option>)}
            </select></label>}
          {!comSerie && <label className="mq-campo"><span>{tipo === 'AJUSTE' ? `Quantidade contada * (hoje ${saldo?.quantidade ?? 0})` : 'Quantidade *'}</span>
            <input type="number" inputMode="numeric" min={tipo === 'AJUSTE' ? 0 : 1} max={tipo === 'ENTRADA' || tipo === 'AJUSTE' ? 1000000 : saldo?.quantidade} step="1" autoFocus
              value={quantidade} onChange={(e) => setQuantidade(e.target.value)} /></label>}
          {!comSerie && tipo !== 'ENTRADA' && tipo !== 'AJUSTE' && saldo && <button type="button" className="iq-btn sec peq pc-tudo" onClick={() => setQuantidade(String(saldo.quantidade))}>Todas ({saldo.quantidade})</button>}
        </fieldset>
        {comSerie && tipo === 'ENTRADA' && <>
          <span className="mq-rotulo">Séries que entram ({n}) · cada uma com suas fotos</span>
          <ListaSeries linhas={novas} mudar={setNovas} disabled={salvando} />
          {conferidas.erro && novas.some((l) => l.numero_serie.trim()) && <p className="iq-alerta">{conferidas.erro}</p>}
        </>}
        {comSerie && tipo !== 'ENTRADA' && <fieldset className="pc-series-escolha" disabled={salvando}>
          <legend>Séries que {tipo === 'SAIDA' ? 'saem' : 'vão'} ({n} de {daOrigem.length})
            {daOrigem.length > 1 && <button type="button" className="iq-btn sec peq" onClick={() => setMarcadas(n === daOrigem.length ? new Set() : new Set(daOrigem.map((s) => s.id)))}>
              {n === daOrigem.length ? 'Desmarcar todas' : 'Marcar todas'}</button>}</legend>
          {daOrigem.map((s) => (
            <label key={s.id} className="mq-marca"><input type="checkbox" checked={marcadas.has(s.id)}
              onChange={(e) => { const m = new Set(marcadas); if (e.target.checked) m.add(s.id); else m.delete(s.id); setMarcadas(m) }} /> {s.numero_serie}</label>
          ))}
          {!daOrigem.length && <p className="mq-dica">Nenhuma série neste lugar.</p>}
        </fieldset>}
        {comDestino && <EscolherOnde valor={para} mudar={setPara} locais={dados.locais} pessoas={dados.pessoas} titulo={tipo === 'ENTRADA' ? 'Entra em *' : 'Vai para *'} />}
        {tipo === 'SAIDA' && <div className="mq-grade">
          <label className="mq-campo medio"><span>Quem informou *</span>
            <select className="iq-select" value={para.informado_por} onChange={(e) => setPara({ ...para, informado_por: e.target.value })}>
              {dados.pessoas.map((p) => <option key={p.user_id} value={p.user_id}>{p.nome}</option>)}
            </select></label>
          <label className="mq-campo medio"><span>Onde foi usada ou motivo *</span>
            <input maxLength={500} placeholder="Ex.: troca no tear 3, quebrou" value={para.observacao} onChange={(e) => setPara({ ...para, observacao: e.target.value })} /></label>
        </div>}
        {tipo === 'AJUSTE' && <label className="mq-campo"><span>Motivo *</span>
          <textarea rows={2} maxLength={500} placeholder="Ex.: contagem de fim de mês" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>}
        {!comSerie && tipo !== 'ENTRADA' && tipo !== 'AJUSTE' && saldo && inteiro && n > saldo.quantidade && <p className="iq-alerta">Só há {saldo.quantidade} em {saldo.onde}.</p>}
        <div className="eq-janela-rodape"><button type="submit" className="iq-btn prim" disabled={salvando || !pronta}>{salvando ? 'Salvando...' : 'Confirmar'}</button></div>
      </form>
    </dialog>
  )
}
