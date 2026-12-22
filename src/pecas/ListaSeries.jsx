import { useRef } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { EscolherFotos } from '../equipamentos/Partes'

export const novaSerie = () => ({ chave: Math.random().toString(36).slice(2), numero_serie: '', fotos: [] })

/** Confere a lista antes de gravar. Devolve o texto do erro ou '' (e as linhas preenchidas em `preenchidas`). */
export function conferirSeries(linhas) {
  const preenchidas = linhas.filter((l) => l.numero_serie.trim())
  if (!preenchidas.length) return { erro: 'Informe ao menos um número de série.', preenchidas }
  if (linhas.some((l) => !l.numero_serie.trim() && l.fotos.length)) return { erro: 'Há foto numa linha sem número de série.', preenchidas }
  const vistas = new Set()
  for (const l of preenchidas) {
    const s = l.numero_serie.trim().toUpperCase().replace(/\s/g, '')
    if (vistas.has(s)) return { erro: `A série ${l.numero_serie.trim()} está repetida na lista.`, preenchidas }
    vistas.add(s)
  }
  return { erro: '', preenchidas }
}

/** Uma linha por série, cada uma com suas fotos (peça com número de série). */
export default function ListaSeries({ linhas, mudar, disabled }) {
  const ultima = useRef(null)
  const alterar = (chave, campo, valor) => mudar(linhas.map((l) => (l.chave === chave ? { ...l, [campo]: valor } : l)))
  const adicionar = () => { mudar([...linhas, novaSerie()]); setTimeout(() => ultima.current?.focus()) }
  return (
    <div className="eq-lote">
      {linhas.map((l, i) => (
        <div className="eq-lote-linha" key={l.chave}>
          <div className="eq-lote-topo">
            <strong>{i + 1}</strong>
            <label className="mq-campo"><span>Número de série *</span>
              <input ref={i === linhas.length - 1 ? ultima : null} maxLength={50} autoComplete="off" autoCapitalize="characters" disabled={disabled}
                value={l.numero_serie} onChange={(ev) => alterar(l.chave, 'numero_serie', ev.target.value)}
                onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (i === linhas.length - 1) adicionar() } }} /></label>
            {linhas.length > 1 && <button type="button" className="iq-icone perigo" disabled={disabled} aria-label={`Remover a série ${i + 1}`}
              onClick={() => mudar(linhas.filter((x) => x.chave !== l.chave))}><Trash2 size={17} /></button>}
          </div>
          <EscolherFotos fotos={l.fotos} mudar={(f) => alterar(l.chave, 'fotos', f)} disabled={disabled} />
        </div>
      ))}
      <button type="button" className="iq-btn sec" disabled={disabled} onClick={adicionar}><Plus size={17} /> Adicionar outra série</button>
    </div>
  )
}
