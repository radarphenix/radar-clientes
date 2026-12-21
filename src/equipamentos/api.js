// Patrimônio -> Equipamentos: máquinas da Phenix. Só no Radar (sem CIGAM). Gravação só pelas funções
// equipamentos_* do banco, que cuidam do histórico e dos acessos. Contrato em ../../EQUIPAMENTOS.md.
import { supabase, supabaseUrl, supabaseAnonKey } from '../supabaseClient'
import { reduzirFoto } from '../inspecao/api'

const FUNCAO = `${supabaseUrl}/functions/v1/equipamentos-arquivos`
const CAMPOS_FOTO = 'id, equipamento_id, unidade_id, movimento_id, tipo, legenda, criado_por_nome, criado_em'

export const TIPOS_FOTO = [['GERAL', 'Geral'], ['PLAQUETA', 'Plaqueta / nº de série'], ['ACESSORIO', 'Acessório'], ['DOCUMENTO', 'Documento'], ['DANO', 'Dano']]
export const nomeTipoFoto = (t) => TIPOS_FOTO.find((x) => x[0] === t)?.[1] || t

function falhou(error) {
  if (!error) return
  if (['42P01', 'PGRST205', 'PGRST202'].includes(error.code)) throw new Error('Equipamentos ainda não foi ativado no banco do Radar.')
  throw new Error(error.message || 'Falha ao falar com o servidor.')
}

/** O servidor devolve no máximo 1000 linhas por vez. */
async function todas(tabela, campos, filtrar = (q) => q) {
  const linhas = []
  for (let de = 0; ; de += 1000) {
    const { data, error } = await filtrar(supabase.from(tabela).select(campos)).order('id').range(de, de + 999)
    falhou(error)
    linhas.push(...data)
    if (data.length < 1000) return linhas
  }
}

/** Tudo o que a tela usa: equipamentos, unidades (com nome do lugar, capa e pendências), locais e pessoas. */
export async function carregar() {
  const [equipamentos, unidades, fotos, locais, pessoas] = await Promise.all([
    todas('equipamentos', '*'),
    todas('equipamentos_unidades', '*'),
    todas('equipamentos_fotos', CAMPOS_FOTO, (q) => q.is('removida_em', null)),
    supabase.from('equipamentos_locais').select('*').order('ordem').order('nome'),
    supabase.rpc('equipamentos_pessoas'),
  ])
  falhou(locais.error); falhou(pessoas.error)
  const porEq = new Map(equipamentos.map((e) => [e.id, e]))
  const porLocal = new Map(locais.data.map((l) => [l.id, l]))
  const porPessoa = new Map(pessoas.data.map((p) => [p.user_id, p]))
  const capa = (lista) => (lista.find((f) => f.tipo === 'GERAL') || lista[0])?.id ?? null
  const deUnidade = new Map(), deEquipamento = new Map()
  for (const f of fotos) {
    const [m, k] = f.unidade_id ? [deUnidade, f.unidade_id] : [deEquipamento, f.equipamento_id]
    if (!m.has(k)) m.set(k, [])
    m.get(k).push(f)
  }
  for (const e of equipamentos) { e.fotos = deEquipamento.get(e.id) || []; e.quantidade = 0 }
  // cadastro feito por outra pessoa entre uma leitura e outra: aparece na próxima
  const lista = unidades.filter((u) => porEq.has(u.equipamento_id))
  for (const u of lista) {
    u.equipamento = porEq.get(u.equipamento_id)
    u.equipamento.quantidade++
    u.fotos = deUnidade.get(u.id) || []
    u.capa = capa(u.fotos) ?? capa(u.equipamento.fotos)
    const pessoa = porPessoa.get(u.pessoa_id)
    u.onde = u.local_id ? porLocal.get(u.local_id)?.nome || 'Local removido' : pessoa?.nome || 'Usuário removido'
    u.pessoaInativa = !!u.pessoa_id && !pessoa?.ativo
    u.semFotoPlaqueta = !u.fotos.some((f) => f.tipo === 'PLAQUETA')
  }
  return { equipamentos, unidades: lista, locais: locais.data.filter((l) => l.ativo), pessoas: pessoas.data.filter((p) => p.ativo) }
}

export async function historico(unidadeId) {
  const { data, error } = await supabase.from('equipamentos_movimentos').select('*').eq('unidade_id', unidadeId).order('id', { ascending: false }).limit(500)
  falhou(error)
  return data
}

export async function salvar(equipamento, unidade = null, onde = null) {
  const { data, error } = await supabase.rpc('equipamentos_salvar', { p_equipamento: equipamento, p_unidade: unidade, p_onde: onde })
  falhou(error)
  return data
}

export async function informarLocal(unidadeId, onde) {
  const { data, error } = await supabase.rpc('equipamentos_informar_local', { p_unidade: unidadeId, p_onde: onde })
  falhou(error)
  return data
}

export async function removerFoto(id) {
  const { error } = await supabase.rpc('equipamentos_remover_foto', { p_foto: id })
  falhou(error)
}

// ------------------------------------------------------------------ fotos (Google Drive, pela função)
async function cabecalhos() {
  const { data: { session } } = await supabase.auth.getSession()
  return { Authorization: `Bearer ${session?.access_token}`, apikey: supabaseAnonKey }
}

async function enviarFoto({ equipamentoId, unidadeId, movimentoId, tipo, arquivo }) {
  const { blob, w, h } = await reduzirFoto(arquivo)
  const form = new FormData()
  form.append('equipamento_id', equipamentoId)
  if (unidadeId) form.append('unidade_id', unidadeId)
  if (movimentoId) form.append('movimento_id', movimentoId)
  form.append('tipo', tipo)
  form.append('largura', w); form.append('altura', h)
  form.append('arquivo', blob, 'foto.jpg')
  const r = await fetch(FUNCAO, { method: 'POST', headers: await cabecalhos(), body: form })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Erro ${r.status}`)
  return j.foto
}

/** Uma de cada vez (em paralelo o Drive criaria pastas repetidas). Devolve as que falharam: o cadastro já está salvo. */
export async function enviarFotos(lista, destino) {
  const falhas = []
  for (const f of lista) {
    try { await enviarFoto({ ...destino, tipo: f.tipo, arquivo: f.arquivo }) } catch (e) { falhas.push({ ...f, erro: e.message }) }
  }
  return falhas
}

export async function problemaDrive() {
  const r = await fetch(`${FUNCAO}?saude=1`, { headers: await cabecalhos() })
  const j = await r.json().catch(() => ({}))
  return r.ok && j.ok === false ? j.error || 'Google Drive indisponível.' : ''
}

const cache = new Map()
export function urlFoto(id) {
  if (!cache.has(id)) {
    cache.set(id, (async () => {
      const r = await fetch(`${FUNCAO}?foto=${id}`, { headers: await cabecalhos() })
      if (!r.ok) throw new Error(`Foto indisponível (${r.status})`)
      return URL.createObjectURL(await r.blob())
    })().catch((e) => { cache.delete(id); throw e }))
  }
  return cache.get(id)
}
