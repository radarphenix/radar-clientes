import { useEffect, useMemo, useRef, useState } from 'react'
import { Save, X } from 'lucide-react'
import { salvar, enviarFotos } from './api'
import { parecidos, normalizar } from '../equipamentos/parecidos'
import { EscolherFotos, EscolherOnde } from '../equipamentos/Partes'
import { UNIDADES, qtd } from './dadosPecas'

const PECA = { codigo: '', descricao: '', fabricante: '', referencia: '', unidade: 'UN', estoque_minimo: '', observacoes: '' }

/** Cadastro (peca nula) ou edição. Peça parecida já cadastrada: abre a ficha dela para dar entrada, em vez de repetir. */
export default function FormularioPeca({ dados, peca, usuarioId, fechar, salvou, abrirFicha, aoAlterar }) {
  const nova = !peca
  const [p, setP] = useState(() => Object.fromEntries(Object.keys(PECA).map((k) => [k, peca?.[k] ?? PECA[k]])))
  const [entrada, setEntrada] = useState({ quantidade: '', local_id: null, pessoa_id: null, informado_por: usuarioId, observacao: '' })
  const [fotos, setFotos] = useState([])
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [alterado, setAlterado] = useState(false)
  const [diferente, setDiferente] = useState('')
  const nome = useRef(null)
  useEffect(() => { aoAlterar(alterado) }, [alterado, aoAlterar])
  useEffect(() => { if (nova) nome.current?.focus() }, [nova])

  const texto = [p.descricao, p.fabricante, p.referencia].join(' ')
  // parecidos compara nome, fabricante e modelo: na peça, o "modelo" é a referência
  const comparaveis = useMemo(() => dados.pecas.filter((x) => x.id !== peca?.id).map((x) => ({ ...x, modelo: x.referencia, peca: x })), [dados.pecas, peca])
  const sugestoes = useMemo(() => (nova ? parecidos(texto, comparaveis) : []), [nova, texto, comparaveis])
  const fabricantes = useMemo(() => [...new Map(dados.pecas.filter((x) => x.fabricante).map((x) => [normalizar(x.fabricante), x.fabricante])).values()].sort(), [dados.pecas])
  const mudar = (k) => (ev) => { setP({ ...p, [k]: ev.target.value }); setAlterado(true) }
  const qEntrada = Number(entrada.quantidade) || 0

  async function gravar(ev) {
    ev.preventDefault(); setErro('')
    if (p.descricao.trim().length < 3) return setErro('Informe o nome da peça.')
    if (!nova && !p.codigo.trim()) return setErro('Informe o código.')
    if (entrada.quantidade !== '' && (!Number.isInteger(Number(entrada.quantidade)) || qEntrada < 0)) return setErro('A quantidade precisa ser um número inteiro.')
    if (qEntrada > 0 && !entrada.local_id && !entrada.pessoa_id) return setErro('Escolha onde está a quantidade inicial.')
    if (sugestoes[0]?.nota >= 0.85 && diferente !== texto) {
      setDiferente(texto)
      return setErro(`Já existe "${sugestoes[0].equipamento.descricao}". Se for a mesma, toque nela na lista e dê entrada na quantidade. Se for outra peça, clique em Salvar de novo.`)
    }
    setSalvando(true)
    try {
      const corpo = { ...p, estoque_minimo: Number(p.estoque_minimo) || 0, ...(nova ? {} : { id: peca.id }) }
      const id = await salvar(corpo, nova && qEntrada > 0 ? { ...entrada, quantidade: qEntrada } : null)
      const falhas = await enviarFotos(fotos, id)
      setAlterado(false); aoAlterar(false)
      await salvou(id, `Peça salva.${falhas.length ? ` ${falhas.length} foto(s) não subiram (${falhas[0].erro}): toque em Editar para enviar de novo.` : ''}`)
    } catch (x) { setErro(x.message); setSalvando(false) }
  }

  return (
    <form className="painel iq-raiz mq-raiz mq-form eq-raiz" onSubmit={gravar}>
      <div className="mq-form-topo"><h2>{nova ? 'Nova peça' : 'Editar peça'}</h2></div>
      <fieldset className="mq-bloco" disabled={salvando}>
        <legend>Peça</legend>
        <div className="mq-grade">
          <label className="mq-campo largo"><span>Nome da peça *</span><input ref={nome} maxLength={120} autoComplete="off" placeholder="Ex.: Rotor 40 mm" value={p.descricao} onChange={mudar('descricao')} /></label>
          {!!sugestoes.length && (
            <div className="largo">
              <span className="mq-rotulo">Já cadastradas parecidas. Se for uma destas, toque nela e dê entrada na quantidade:</span>
              <ul className="mq-resultados">
                {sugestoes.map(({ equipamento: x }) => (
                  <li key={x.id}><button type="button" onClick={() => { setAlterado(false); aoAlterar(false); abrirFicha(x.id) }}>
                    <strong>{x.descricao}</strong><span>{[x.codigo, x.fabricante, x.referencia, x.ativo ? qtd(x.total, x.unidade) : 'inativa'].filter(Boolean).join(' · ')}</span>
                  </button></li>
                ))}
              </ul>
            </div>
          )}
          <label className="mq-campo medio"><span>Código{nova ? '' : ' *'}</span><input maxLength={30} autoComplete="off" autoCapitalize="characters" placeholder={nova ? 'Vazio = o Radar numera' : ''} value={p.codigo} onChange={mudar('codigo')} /></label>
          <label className="mq-campo medio"><span>Fabricante</span><input maxLength={80} list="pc-fabricantes" value={p.fabricante} onChange={mudar('fabricante')} /></label>
          <datalist id="pc-fabricantes">{fabricantes.map((f) => <option key={f} value={f} />)}</datalist>
          <label className="mq-campo medio"><span>Referência / medida</span><input maxLength={80} placeholder="Código do fabricante, medida" value={p.referencia} onChange={mudar('referencia')} /></label>
          <label className="mq-campo"><span>Unidade</span>
            <select className="iq-select" value={p.unidade} onChange={mudar('unidade')}>{Object.entries(UNIDADES).map(([k, [, plural]]) => <option key={k} value={k}>{k} ({plural})</option>)}</select></label>
          <label className="mq-campo"><span>Estoque mínimo</span><input type="number" inputMode="numeric" min="0" step="1" placeholder="0 = sem aviso" value={p.estoque_minimo} onChange={mudar('estoque_minimo')} /></label>
          <label className="mq-campo largo"><span>Observações</span><textarea rows={2} maxLength={4000} value={p.observacoes} onChange={mudar('observacoes')} /></label>
        </div>
      </fieldset>

      <fieldset className="mq-bloco" disabled={salvando}>
        <legend>Fotos da peça</legend>
        <EscolherFotos fotos={fotos} mudar={(f) => { setFotos(f); setAlterado(true) }} disabled={salvando} />
      </fieldset>

      {nova && <fieldset className="mq-bloco" disabled={salvando}>
        <legend>Quantidade inicial</legend>
        <label className="mq-campo"><span>Quantidade</span><input type="number" inputMode="numeric" min="0" step="1" placeholder="0 = cadastra sem quantidade" value={entrada.quantidade}
          onChange={(e) => { setEntrada({ ...entrada, quantidade: e.target.value }); setAlterado(true) }} /></label>
        {qEntrada > 0 && <EscolherOnde valor={entrada} mudar={(o) => { setEntrada(o); setAlterado(true) }} locais={dados.locais} pessoas={dados.pessoas} titulo="Onde está *" />}
      </fieldset>}

      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      <div className="mq-rodape">
        <button type="submit" className="iq-btn prim" disabled={salvando}><Save size={17} /> {salvando ? 'Salvando...' : 'Salvar'}</button>
        <span className="mq-espaco" />
        <button type="button" className="iq-btn sec" disabled={salvando} onClick={fechar}><X size={17} /> {alterado ? 'Cancelar' : 'Fechar'}</button>
      </div>
    </form>
  )
}
