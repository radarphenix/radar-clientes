import { useEffect, useMemo, useRef, useState } from 'react'
import { Save, Plus, X } from 'lucide-react'
import { salvar, enviarFotos } from './api'
import { parecidos, normalizar } from './parecidos'
import { EscolherFotos, EscolherOnde } from './Partes'
import { fabricanteModelo } from './textos'

const UNIDADE = { numero_serie: '', plaqueta: '', estado: 'EM_USO', data_compra: '', nota_fiscal: '', garantia_ate: '', observacoes: '' }
const EQUIPAMENTO = { descricao: '', fabricante: '', modelo: '', controla_serie: true, observacoes: '' }
const soCampos = (o, modelo) => Object.fromEntries(Object.keys(modelo).map((k) => [k, o?.[k] ?? modelo[k]]))

/** Cadastro (unidade nula) ou edição. No cadastro, a máquina já existente vem das sugestões e só a série muda. */
export default function FormularioEquipamento({ dados, unidade, equipamentoInicial, usuarioId, fechar, salvou, aoAlterar }) {
  const nova = !unidade
  const [existente, setExistente] = useState(equipamentoInicial || null)
  const [e, setE] = useState(() => soCampos(unidade?.equipamento, EQUIPAMENTO))
  const [u, setU] = useState(() => soCampos(unidade, UNIDADE))
  const [onde, setOnde] = useState({ local_id: null, pessoa_id: null, informado_por: usuarioId, observacao: '' })
  const [fotos, setFotos] = useState([])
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

  async function gravar(continuar) {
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
      const falha = falhas.length ? ` ${falhas.length} foto(s) não subiram (${falhas[0].erro}): envie de novo pela ficha.` : ''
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
        <legend>Esta unidade</legend>
        <div className="mq-grade">
          <label className="mq-campo medio"><span>Número de série{controla ? ' *' : ''}</span><input ref={serie} maxLength={50} autoComplete="off" autoCapitalize="characters" value={u.numero_serie} onChange={mudarU('numero_serie')} /></label>
          <label className="mq-campo medio"><span>Plaqueta interna</span><input maxLength={30} autoComplete="off" placeholder={controla ? '' : 'Vazio = o Radar numera'} value={u.plaqueta} onChange={mudarU('plaqueta')} /></label>
          <label className="mq-campo"><span>Data da compra</span><input type="date" value={u.data_compra} onChange={mudarU('data_compra')} /></label>
          <label className="mq-campo"><span>Nota fiscal</span><input maxLength={30} value={u.nota_fiscal} onChange={mudarU('nota_fiscal')} /></label>
          <label className="mq-campo"><span>Garantia até</span><input type="date" value={u.garantia_ate} onChange={mudarU('garantia_ate')} /></label>
          <label className="mq-campo"><span>Estado</span>
            <select className="iq-select" value={u.estado} onChange={mudarU('estado')}><option value="EM_USO">Em uso</option><option value="MANUTENCAO">Em manutenção</option></select></label>
          <label className="mq-campo largo"><span>Observações</span><textarea rows={2} maxLength={4000} value={u.observacoes} onChange={mudarU('observacoes')} /></label>
        </div>
      </fieldset>

      <fieldset className="mq-bloco" disabled={salvando}>
        <legend>Fotos</legend>
        <p className="mq-dica">De preferência uma da máquina e uma da plaqueta com o número de série.</p>
        <EscolherFotos fotos={fotos} mudar={(f) => { setFotos(f); setAlterado(true) }} disabled={salvando} />
      </fieldset>

      {nova && <fieldset className="mq-bloco" disabled={salvando}>
        <legend>Local</legend>
        <EscolherOnde valor={onde} mudar={(o) => { setOnde(o); setAlterado(true) }} locais={dados.locais} pessoas={dados.pessoas} />
      </fieldset>}

      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      <div className="mq-rodape">
        <button type="submit" className="iq-btn prim" disabled={salvando}><Save size={17} /> {salvando ? 'Salvando...' : 'Salvar'}</button>
        {nova && <button type="button" className="iq-btn sec" disabled={salvando} onClick={() => gravar(true)}><Plus size={17} /> Salvar e informar outra série</button>}
        <span className="mq-espaco" />
        <button type="button" className="iq-btn sec" disabled={salvando} onClick={fechar}>{alterado ? 'Cancelar' : 'Fechar'}</button>
      </div>
    </form>
  )
}
