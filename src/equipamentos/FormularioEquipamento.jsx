import { useEffect, useMemo, useRef, useState } from 'react'
import { Save, Plus, X, Trash2 } from 'lucide-react'
import { salvar, enviarFotos } from './api'
import { parecidos, normalizar } from './parecidos'
import { EscolherFotos, EscolherOnde } from './Partes'
import { fabricanteModelo } from './textos'

const UNIDADE = { numero_serie: '', plaqueta: '', estado: 'EM_USO', data_compra: '', nota_fiscal: '', garantia_ate: '', observacoes: '' }
const EQUIPAMENTO = { descricao: '', fabricante: '', modelo: '', controla_serie: true, observacoes: '' }
const novaLinha = () => ({ chave: Math.random().toString(36).slice(2), numero_serie: '', plaqueta: '', fotos: [] })
const soCampos = (o, modelo) => Object.fromEntries(Object.keys(modelo).map((k) => [k, o?.[k] ?? modelo[k]]))

/** Cadastro (unidade nula) ou edição. No cadastro, a máquina já existente vem das sugestões e só a série muda. */
export default function FormularioEquipamento({ dados, unidade, equipamentoInicial, usuarioId, fechar, salvou, aoAlterar }) {
  const nova = !unidade
  const [existente, setExistente] = useState(equipamentoInicial || null)
  const [e, setE] = useState(() => soCampos(unidade?.equipamento, EQUIPAMENTO))
  const [u, setU] = useState(() => soCampos(unidade, UNIDADE))
  const [onde, setOnde] = useState({ local_id: null, pessoa_id: null, informado_por: usuarioId, observacao: '' })
  const [fotos, setFotos] = useState([])
  const [linhas, setLinhas] = useState(() => [novaLinha()])   // cadastro: várias séries de uma vez, cada uma com suas fotos
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [alterado, setAlterado] = useState(false)
  const [diferente, setDiferente] = useState('')   // texto que a pessoa já confirmou ser outra máquina
  const serie = useRef(null), nome = useRef(null)
  useEffect(() => { aoAlterar(alterado) }, [alterado, aoAlterar])
  useEffect(() => { if (nova) (existente ? serie : nome).current?.focus() }, [nova, existente])

  const texto = [e.descricao, e.fabricante, e.modelo].join(' ')
  const sugestoes = useMemo(() => (nova && !existente ? parecidos(texto, dados.equipamentos) : []), [nova, existente, texto, dados.equipamentos])
  const fabricantes = useMemo(() => {
    const m = new Map()
    for (const x of dados.equipamentos) if (x.fabricante) m.set(normalizar(x.fabricante), x.fabricante)
    return [...m.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [dados.equipamentos])
  const controla = existente ? existente.controla_serie : e.controla_serie
  const mudarE = (k) => (ev) => { setE({ ...e, [k]: ev.target.value }); setAlterado(true) }
  const mudarU = (k) => (ev) => { setU({ ...u, [k]: ev.target.value }); setAlterado(true) }
  const mudarLinha = (chave, campo, valor) => { setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, [campo]: valor } : l))); setAlterado(true) }
  const novaSerie = useRef(null)
  const adicionar = () => { setLinhas((ls) => [...ls, novaLinha()]); setTimeout(() => novaSerie.current?.focus()) }

  /** Cadastro: grava a máquina (se nova) e uma unidade por linha. A linha gravada sai da lista; se uma falhar, as demais ficam. */
  async function gravarLote() {
    setErro(''); setAviso('')
    const preenchidas = linhas.filter((l) => l.numero_serie.trim() || l.plaqueta.trim() || l.fotos.length)
    if (!existente && e.descricao.trim().length < 3) return setErro('Informe o nome da máquina.')
    if (!preenchidas.length && controla) return setErro('Informe o número de série.')
    if (controla && preenchidas.some((l) => !l.numero_serie.trim())) return setErro('Toda linha precisa do número de série (ou remova a linha vazia).')
    const vistas = new Set()
    for (const l of preenchidas) {
      const s = normalizar(l.numero_serie).replace(/\s/g, '')
      if (s && vistas.has(s)) return setErro(`A série ${l.numero_serie.trim()} está repetida na lista.`)
      vistas.add(s)
    }
    if (!onde.local_id && !onde.pessoa_id) return setErro('Escolha onde as máquinas estão.')
    if (sugestoes[0]?.nota >= 0.85 && diferente !== texto) {
      setDiferente(texto)
      const x = sugestoes[0].equipamento
      return setErro(`Já existe "${[x.descricao, fabricanteModelo(x)].filter(Boolean).join(' ')}". Se for a mesma, toque nela na lista. Se for outra máquina, clique em Salvar de novo.`)
    }
    const fila = preenchidas.length ? preenchidas : [novaLinha()]   // sem série (não controla): uma unidade, o Radar numera
    setSalvando(true)
    let eqId = existente?.id || null
    let primeira = null
    const salvas = [], falhasFoto = []
    for (const l of fila) {
      try {
        const r = await salvar(eqId ? { id: eqId } : e, { ...u, numero_serie: l.numero_serie, plaqueta: l.plaqueta }, onde)
        eqId = r.equipamento_id
        primeira = primeira || r.unidade_id
        salvas.push(l.chave)
        const f = await enviarFotos(l.fotos, { equipamentoId: r.equipamento_id, unidadeId: r.unidade_id })
        if (f.length) falhasFoto.push(`${l.numero_serie.trim() || l.plaqueta.trim() || 'sem série'} (${f[0].erro})`)
      } catch (x) {
        setErro(`Série ${l.numero_serie.trim() || '(sem série)'}: ${x.message}`)
        break
      }
    }
    const falha = falhasFoto.length ? ` Fotos não subiram em: ${falhasFoto.join(', ')}. Abra a unidade e toque em Editar para enviar de novo.` : ''
    if (salvas.length === fila.length) {
      setAlterado(false); aoAlterar(false)
      setSalvando(false)
      await salvou(salvas.length === 1 ? primeira : null, `${salvas.length === 1 ? 'Máquina salva' : `${salvas.length} unidades salvas`}.${falha}`)
      return
    }
    // falhou no meio: o que gravou sai da lista, a máquina passa a ser a existente
    if (salvas.length) {
      const novos = await salvou(null)
      setExistente(novos?.equipamentos.find((x) => x.id === eqId) || existente || { id: eqId, ...e })
      setLinhas((ls) => ls.filter((l) => !salvas.includes(l.chave)))
      setAviso(`${salvas.length} unidade(s) salva(s). Corrija a linha indicada e salve o restante.${falha}`)
    }
    setSalvando(false)
  }

  async function gravar(continuar) {
    if (nova) return gravarLote()
    setErro(''); setAviso('')
    if (!existente && e.descricao.trim().length < 3) return setErro('Informe o nome da máquina.')
    if (controla && !u.numero_serie.trim()) return setErro('Informe o número de série.')
    if (!nova && !u.numero_serie.trim() && !u.plaqueta.trim()) return setErro('Informe o número de série ou a plaqueta.')
    if (nova && !onde.local_id && !onde.pessoa_id) return setErro('Escolha onde a máquina está.')
    // quase igual a uma já cadastrada: confirma uma vez antes de criar outra
    if (sugestoes[0]?.nota >= 0.85 && diferente !== texto) {
      setDiferente(texto)
      const x = sugestoes[0].equipamento
      return setErro(`Já existe "${[x.descricao, fabricanteModelo(x)].filter(Boolean).join(' ')}". Se for a mesma, toque nela na lista. Se for outra máquina, clique em Salvar de novo.`)
    }
    setSalvando(true)
    try {
      const eq = existente ? { id: existente.id } : unidade ? { id: unidade.equipamento_id, ...e } : e
      const r = await salvar(eq, unidade ? { id: unidade.id, ...u } : u, nova ? onde : null)
      const falhas = await enviarFotos(fotos, { equipamentoId: r.equipamento_id, unidadeId: r.unidade_id })
      const falha = falhas.length ? ` ${falhas.length} foto(s) não subiram (${falhas[0].erro}): toque em Editar para enviar de novo.` : ''
      setAlterado(false); aoAlterar(false)
      if (!continuar) { await salvou(r.unidade_id, `Máquina salva.${falha}`); return }
      const novos = await salvou(null)
      setExistente(novos?.equipamentos.find((x) => x.id === r.equipamento_id) || existente || { id: r.equipamento_id, ...e })
      setAviso(`Salva${u.numero_serie.trim() ? ` a série ${u.numero_serie.trim()}` : ''}. Informe a próxima.${falha}`)
      setU({ ...u, numero_serie: '', plaqueta: '', observacoes: '' }); setFotos([])
      setTimeout(() => { serie.current?.focus(); window.scrollTo({ top: 0 }) })
    } catch (x) { setErro(x.message) }
    setSalvando(false)
  }

  return (
    <form className="painel iq-raiz mq-raiz mq-form eq-raiz" onSubmit={(ev) => { ev.preventDefault(); gravar(false) }}>
      <div className="mq-form-topo"><h2>{nova ? 'Nova máquina' : 'Editar máquina'}</h2></div>
      {aviso && <div className="iq-ok mq-aviso" role="status">{aviso}</div>}

      <fieldset className="mq-bloco" disabled={salvando}>
        <legend>Máquina</legend>
        {existente ? (
          <div className="mq-cliente-escolhido">
            <div><strong>{existente.descricao}</strong><span>{[fabricanteModelo(existente), existente.quantidade ? `${existente.quantidade} cadastrada(s)` : ''].filter(Boolean).join(' · ')}</span></div>
            <button type="button" className="iq-btn sec peq" onClick={() => { setExistente(null); setE(EQUIPAMENTO) }}><X size={14} /> Trocar</button>
          </div>
        ) : (
          <>
            {!nova && unidade.equipamento.quantidade > 1 && <p className="mq-dica">Mudar o nome, o fabricante ou o modelo vale para as {unidade.equipamento.quantidade} unidades desta máquina.</p>}
            <div className="mq-grade">
              <label className="mq-campo largo"><span>Nome da máquina *</span><input ref={nome} maxLength={120} autoComplete="off" placeholder="Ex.: Parafusadeira" value={e.descricao} onChange={mudarE('descricao')} /></label>
              {!!sugestoes.length && (
                <div className="largo">
                  <span className="mq-rotulo">Já cadastradas parecidas. Se for uma destas, toque nela e informe só a série:</span>
                  <ul className="mq-resultados">
                    {sugestoes.map(({ equipamento: x }) => (
                      <li key={x.id}><button type="button" onClick={() => { setExistente(x); setErro(''); setAlterado(true) }}>
                        <strong>{x.descricao}</strong><span>{[fabricanteModelo(x), `${x.quantidade} cadastrada(s)`].filter(Boolean).join(' · ')}</span>
                      </button></li>
                    ))}
                  </ul>
                </div>
              )}
              <label className="mq-campo medio"><span>Fabricante</span><input maxLength={80} list="eq-fabricantes" value={e.fabricante} onChange={mudarE('fabricante')} /></label>
              <label className="mq-campo medio"><span>Modelo</span><input maxLength={80} value={e.modelo} onChange={mudarE('modelo')} /></label>
              <datalist id="eq-fabricantes">{fabricantes.map((f) => <option key={f} value={f} />)}</datalist>
              <label className="mq-marca largo"><input type="checkbox" checked={e.controla_serie} onChange={(ev) => { setE({ ...e, controla_serie: ev.target.checked }); setAlterado(true) }} /> Controla número de série</label>
            </div>
          </>
        )}
      </fieldset>

      <fieldset className="mq-bloco" disabled={salvando}>
        <legend>{nova ? 'Dados da compra (valem para todas as unidades)' : 'Esta unidade'}</legend>
        <div className="mq-grade">
          {!nova && <label className="mq-campo medio"><span>Número de série{controla ? ' *' : ''}</span><input ref={serie} maxLength={50} autoComplete="off" autoCapitalize="characters" value={u.numero_serie} onChange={mudarU('numero_serie')} /></label>}
          {!nova && <label className="mq-campo medio"><span>Plaqueta interna</span><input maxLength={30} autoComplete="off" placeholder={controla ? '' : 'Vazio = o Radar numera'} value={u.plaqueta} onChange={mudarU('plaqueta')} /></label>}
          <label className="mq-campo"><span>Data da compra</span><input type="date" value={u.data_compra} onChange={mudarU('data_compra')} /></label>
          <label className="mq-campo"><span>Nota fiscal</span><input maxLength={30} value={u.nota_fiscal} onChange={mudarU('nota_fiscal')} /></label>
          <label className="mq-campo"><span>Garantia até</span><input type="date" value={u.garantia_ate} onChange={mudarU('garantia_ate')} /></label>
          <label className="mq-campo"><span>Estado</span>
            <select className="iq-select" value={u.estado} onChange={mudarU('estado')}><option value="EM_USO">Em uso</option><option value="MANUTENCAO">Em manutenção</option></select></label>
          <label className="mq-campo largo"><span>Observações</span><textarea rows={2} maxLength={4000} value={u.observacoes} onChange={mudarU('observacoes')} /></label>
        </div>
      </fieldset>

      {nova ? (
        <fieldset className="mq-bloco" disabled={salvando}>
          <legend>Unidades ({linhas.length}) · cada série com suas fotos</legend>
          <div className="eq-lote">
            {linhas.map((l, i) => (
              <div className="eq-lote-linha" key={l.chave}>
                <div className="eq-lote-topo">
                  <strong>{i + 1}</strong>
                  <label className="mq-campo"><span>Número de série{controla ? ' *' : ''}</span>
                    <input ref={i === 0 ? serie : i === linhas.length - 1 ? novaSerie : null} maxLength={50} autoComplete="off" autoCapitalize="characters" value={l.numero_serie}
                      onChange={(ev) => mudarLinha(l.chave, 'numero_serie', ev.target.value)}
                      onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (i === linhas.length - 1) adicionar() } }} /></label>
                  <label className="mq-campo"><span>Plaqueta</span>
                    <input maxLength={30} autoComplete="off" placeholder={controla ? '' : 'Vazio = o Radar numera'} value={l.plaqueta} onChange={(ev) => mudarLinha(l.chave, 'plaqueta', ev.target.value)} /></label>
                  {linhas.length > 1 && <button type="button" className="iq-icone perigo" aria-label={`Remover a unidade ${i + 1}`} onClick={() => { setLinhas((ls) => ls.filter((x) => x.chave !== l.chave)); setAlterado(true) }}><Trash2 size={17} /></button>}
                </div>
                <EscolherFotos fotos={l.fotos} mudar={(f) => mudarLinha(l.chave, 'fotos', f)} disabled={salvando} />
              </div>
            ))}
            <button type="button" className="iq-btn sec" onClick={adicionar}><Plus size={17} /> Adicionar outra série</button>
          </div>
        </fieldset>
      ) : (
        <fieldset className="mq-bloco" disabled={salvando}>
          <legend>Fotos da máquina</legend>
          <EscolherFotos fotos={fotos} mudar={(f) => { setFotos(f); setAlterado(true) }} disabled={salvando} />
        </fieldset>
      )}

      {nova && <fieldset className="mq-bloco" disabled={salvando}>
        <legend>Local {linhas.length > 1 ? '(de todas)' : ''}</legend>
        <EscolherOnde valor={onde} mudar={(o) => { setOnde(o); setAlterado(true) }} locais={dados.locais} pessoas={dados.pessoas} />
      </fieldset>}

      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      <div className="mq-rodape">
        <button type="submit" className="iq-btn prim" disabled={salvando}><Save size={17} /> {salvando ? 'Salvando...' : nova && linhas.length > 1 ? `Salvar ${linhas.length} unidades` : 'Salvar'}</button>
        <span className="mq-espaco" />
        <button type="button" className="iq-btn sec" disabled={salvando} onClick={fechar}>{alterado ? 'Cancelar' : 'Fechar'}</button>
      </div>
    </form>
  )
}
