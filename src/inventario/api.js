// Estoque -> Inventário (conferência rápida). Dados vêm do Oracle pelo MWInventarioSync; gravação só pelas funções inv_*.
// Contrato em ../../INVENTARIO.md.
import { supabase } from '../supabaseClient'

function falhou(error) {
  if (!error) return
  if (['42P01', 'PGRST205', 'PGRST202'].includes(error.code)) throw new Error('Inventário ainda não foi ativado no banco do Radar.')
  throw new Error(error.message || 'Falha ao falar com o servidor.')
}

async function todas(tabela, campos, filtrar = (q) => q) {
  const linhas = []
  for (let de = 0; ; de += 1000) {
    const { data, error } = await filtrar(supabase.from(tabela).select(campos)).order('id').range(de, de + 999)
    falhou(error)
    linhas.push(...data)
    if (data.length < 1000) return linhas
  }
}

export async function inventarios() {
  const { data, error } = await supabase.from('inv_inventarios').select('*').order('dt_inventario', { ascending: false }).order('id', { ascending: false })
  falhou(error)
  return data
}

/** Itens do inventário com as contagens (c1, c2, c3) já ligadas. */
export async function carregar(inventarioId) {
  const [itens, contagens] = await Promise.all([
    todas('inv_itens', '*', (q) => q.eq('inventario_id', inventarioId).eq('ativo', true)),
    todas('inv_contagens', '*, inv_itens!inner(inventario_id)', (q) => q.eq('inv_itens.inventario_id', inventarioId)),
  ])
  const porItem = new Map(itens.map((i) => [i.id, Object.assign(i, { c: {} })]))
  for (const c of contagens) porItem.get(c.item_id)?.c && (porItem.get(c.item_id).c[c.nr] = c)
  return itens
}

export async function materiais() {
  const linhas = []
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from('inv_materiais').select('cd_material, descricao, grupo, desc_grupo, unidade')
      .eq('ativo', true).order('cd_material').range(de, de + 999)
    falhou(error)
    linhas.push(...data)
    if (data.length < 1000) return linhas
  }
}

export async function historico(itemId) {
  const { data, error } = await supabase.from('inv_alteracoes').select('*').eq('item_id', itemId).order('id', { ascending: false })
  falhou(error)
  return data
}

/** Histórico de todas as peças do inventário (para o Excel: valor antes x depois). */
export async function alteracoesInventario(inventarioId) {
  return todas('inv_alteracoes', 'id, item_id, tipo, detalhe, registrado_por_nome, registrado_em, inv_itens!inner(inventario_id)',
    (q) => q.eq('inv_itens.inventario_id', inventarioId))
}

async function rpc(nome, args) {
  const { data, error } = await supabase.rpc(nome, args)
  falhou(error)
  return data
}

export const contar = (p) => rpc('inv_contar', { p })
export const desfazer = (item, nr) => rpc('inv_desfazer_contagem', { p_item: item, p_nr: nr })
export const editar = (item, p) => rpc('inv_editar', { p_item: item, p })
export const cadastrar = (p) => rpc('inv_cadastrar', { p })
