import { useEffect, useMemo, useRef, useState } from 'react'
import { Save, X } from 'lucide-react'
import { salvar, enviarFotos, fotosDasSeries } from './api'
import ListaSeries, { novaSerie, conferirSeries } from './ListaSeries'
import { parecidos, normalizar } from '../equipamentos/parecidos'
import { EscolherFotos, EscolherOnde } from '../equipamentos/Partes'
import { UNIDADES, qtd } from './dadosPecas'

const PECA = { codigo: '', descricao: '', fabricante: '', referencia: '', unidade: 'UN', estoque_minimo: '', observacoes: '', controla_serie: false }

/** Cadastro (peca nula) ou edição. Peça parecida já cadastrada: abre a ficha dela para dar entrada, em vez de repetir. */
export default function FormularioPeca({ dados, peca, usuarioId, fechar, salvou, abrirFicha, aoAlterar }) {
  const nova = !peca
  const [p, setP] = useState(() => Object.fromEntries(Object.keys(PECA).map((k) => [k, peca?.[k] ?? PECA[k]])))
  const [entrada, setEntrada] = useState({ quantidade: '', local_id: null, pessoa_id: null, informado_por: usuarioId, observacao: '' })
  const [fotos, setFotos] = useState([])
  const [series, setSeries] = useState(() => [novaSerie()])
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
    let preenchidas = []
    if (nova && p.controla_serie) {
      const vazia = series.every((l) => !l.numero_serie.trim() && !l.fotos.length)
      if (!vazia) {
        const c = conferirSeries(series)
        if (c.erro) return setErro(c.erro)
        preenchidas = c.preenchidas
        if (!entrada.local_id && !entrada.pessoa_id) return setErro('Escolha onde estão as séries.')
      }
    }
    if (!p.controla_serie && entrada.quantidade !== '' && (!Number.isInteger(Number(entrada.quantidade)) || qEntrada < 0)) return setErro('A quantidade precisa ser um número inteiro.')
    if (!p.controla_serie && qEntrada > 0 && !entrada.local_id && !entrada.pessoa_id) return setErro('Escolha onde está a quantidade inicial.')
    if (sugestoes[0]?.nota >= 0.85 && diferente !== texto) {
      setDiferente(texto)
      return setErro(`Já existe "${sugestoes[0].equipamento.descricao}". Se for a mesma, toque nela na lista e dê entrada na quantidade. Se for outra peça, clique em Salvar de novo.`)
    }
    setSalvando(true)
    try {
      const corpo = { ...p, estoque_minimo: Number(p.estoque_minimo) || 0, ...(nova ? {} : { id: peca.id }) }
      const ent = !nova ? null
        : p.controla_serie ? (preenchidas.length ? { ...entrada, series: preenchidas.map((l) => l.numero_serie.trim()) } : null)
        : qEntrada > 0 ? { ...entrada, quantidade: qEntrada } : null
      const id = await salvar(corpo, ent)
      const falhas = await enviarFotos(fotos, id)
      const falhasSerie = await fotosDasSeries(id, preenchidas).catch((x) => [x.message])
      setAlterado(false); aoAlterar(false)
      await salvou(id, `Peça salva${preenchidas.length ? ` com ${preenchidas.length} série(s)` : ''}.`
        + (falhas.length ? ` ${falhas.length} foto(s) da peça não subiram (${falhas[0].erro}): toque em Editar para enviar de novo.` : '')
        + (falhasSerie.length ? ` Fotos não subiram nas séries: ${falhasSerie.join(', ')}.` : ''))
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
          <label className="mq-marca largo"><input type="checkbox" checked={p.controla_serie} disabled={!nova && peca.total > 0}
            onChange={(ev) => { setP({ ...p, controla_serie: ev.target.checked }); setAlterado(true) }} /> Controla número de série
            {!nova && peca.total > 0 && <small> (para mudar, a peça precisa estar sem quantidade)</small>}</label>
        </div>
      </fieldset>

      <fieldset className="mq-bloco" disabled={salvando}>
        <legend>{p.controla_serie ? 'Fotos gerais da peça (opcional)' : 'Fotos da peça'}</legend>
        <EscolherFotos fotos={fotos} mudar={(f) => { setFotos(f); setAlterado(true) }} disabled={salvando} />
      </fieldset>

      {nova && p.controla_serie && <fieldset className="mq-bloco" disabled={salvando}>
        <legend>Séries iniciais ({series.filter((l) => l.numero_serie.trim()).length}) · cada série com suas fotos</legend>
        <p className="mq-dica">Opcional. Cada série conta 1 na quantidade. Deixe vazio para cadastrar sem nenhuma.</p>
        <ListaSeries linhas={series} mudar={(l) => { setSeries(l); setAlterado(true) }} disabled={salvando} />
        {series.some((l) => l.numero_serie.trim()) && <EscolherOnde valor={entrada} mudar={(o) => { setEntrada(o); setAlterado(true) }} locais={dados.locais} pessoas={dados.pessoas} titulo="Onde estão *" />}
      </fieldset>}

      {nova && !p.controla_serie && <fieldset className="mq-bloco" disabled={salvando}>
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
