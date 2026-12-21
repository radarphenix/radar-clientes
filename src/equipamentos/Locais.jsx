import { useState } from 'react'
import { MapPin, Pencil, Plus, Power } from 'lucide-react'
import { salvarLocal } from './api'

/** Locais pré-cadastrados (só equipamentos.ajustes). As pessoas vêm dos usuários do Radar. */
export default function Locais({ dados, recarregar }) {
  const [nome, setNome] = useState('')
  const [editando, setEditando] = useState(null)   // { id, nome }
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  async function gravar(local, depois) {
    setErro(''); setSalvando(true)
    try { await salvarLocal(local); depois?.(); await recarregar() } catch (e) { setErro(e.message) }
    setSalvando(false)
  }
  const quantas = (id) => dados.unidades.filter((u) => u.local_id === id && u.estado !== 'BAIXADO').length
  return (
    <div className="painel iq-raiz mq-raiz eq-raiz">
      <div className="mq-form-topo"><h2>Locais</h2></div>
      <p className="mq-dica">As pessoas não entram aqui: vêm dos usuários ativos do Radar.</p>
      {erro && <div className="iq-alerta" role="alert">{erro}</div>}
      <form className="eq-novo-local" onSubmit={(e) => { e.preventDefault(); gravar({ nome }, () => setNome('')) }}>
        <input aria-label="Nome do novo local" placeholder="Novo local, ex.: Expedição" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
        <button type="submit" className="iq-btn prim" disabled={salvando || nome.trim().length < 2}><Plus size={17} /> Incluir</button>
      </form>
      <ul className="eq-locais">
        {dados.todosLocais.map((l) => (
          <li key={l.id} className={l.ativo ? '' : 'inativo'}>
            {editando?.id === l.id ? (
              <form className="eq-novo-local" onSubmit={(e) => { e.preventDefault(); gravar({ id: l.id, nome: editando.nome, ativo: l.ativo }, () => setEditando(null)) }}>
                <input autoFocus aria-label={`Novo nome de ${l.nome}`} maxLength={60} value={editando.nome} onChange={(e) => setEditando({ ...editando, nome: e.target.value })} />
                <button type="submit" className="iq-btn prim" disabled={salvando}>Salvar</button>
                <button type="button" className="iq-btn sec" onClick={() => setEditando(null)}>Cancelar</button>
              </form>
            ) : <>
              <MapPin size={18} aria-hidden="true" />
              <div><strong>{l.nome}</strong><span>{l.ativo ? `${quantas(l.id)} máquina(s)` : 'Desativado'}</span></div>
              <button type="button" className="iq-icone" aria-label={`Renomear ${l.nome}`} disabled={salvando} onClick={() => setEditando({ id: l.id, nome: l.nome })}><Pencil size={17} /></button>
              <button type="button" className="iq-icone" aria-label={`${l.ativo ? 'Desativar' : 'Reativar'} ${l.nome}`} disabled={salvando} onClick={() => gravar({ id: l.id, nome: l.nome, ativo: !l.ativo })}><Power size={17} /></button>
            </>}
          </li>
        ))}
      </ul>
    </div>
  )
}
