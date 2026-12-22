// Patrimônio -> Peças: peças da Phenix por quantidade em cada local ou pessoa. Só no Radar, separado de Equipamentos
// (só os locais são os mesmos). Gravação só pelas funções pecas_* do banco. Contrato em ../../PECAS.md.
import { supabase, supabaseUrl, supabaseAnonKey } from '../supabaseClient'
import { reduzirFoto } from '../inspecao/api'

const FUNCAO = `${supabaseUrl}/functions/v1/equipamentos-arquivos`

function falhou(error) {
  if (!error) return
  if (['42P01', 'PGRST205', 'PGRST202'].includes(error.code)) throw new Error('Peças ainda não foi ativado no banco do Radar.')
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

export const chaveOnde = (s) => (s.local_id ? `l${s.local_id}` : `p${s.pessoa_id}`)

/** Peças com total, saldos por lugar (nome já resolvido), capa e pendências; locais e pessoas. */
export async function carregar() {
  const [pecas, saldos, fotos, locais, pessoas] = await Promise.all([
    todas('pecas', '*'),
    todas('pecas_saldos', '*'),
    todas('pecas_fotos', 'id, peca_id, criado_por_nome, criado_em', (q) => q.is('removida_em', null)),
    supabase.from('equipamentos_locais').select('*').order('ordem').order('nome'),
    supabase.rpc('pecas_pessoas'),
  ])
  falhou(locais.error); falhou(pessoas.error)
  const porPeca = new Map(pecas.map((p) => [p.id, Object.assign(p, { saldos: [], fotos: [], total: 0 })]))
  const porLocal = new Map(locais.data.map((l) => [l.id, l]))
  const porPessoa = new Map(pessoas.data.map((p) => [p.user_id, p]))
  for (const f of fotos) porPeca.get(f.peca_id)?.fotos.push(f)
  for (const s of saldos) {
    const p = porPeca.get(s.peca_id)
    if (!p) continue
    const pessoa = porPessoa.get(s.pessoa_id)
    s.onde = s.local_id ? porLocal.get(s.local_id)?.nome || 'Local removido' : pessoa?.nome || 'Usuário removido'
    s.chave = chaveOnde(s)
    s.pessoaInativa = !!s.pessoa_id && !pessoa?.ativo
    p.saldos.push(s)
    p.total += s.quantidade
  }
  for (const p of pecas) {
    p.saldos.sort((a, b) => !!a.pessoa_id - !!b.pessoa_id || b.quantidade - a.quantidade || a.onde.localeCompare(b.onde, 'pt-BR'))
    p.capa = p.fotos[0]?.id ?? null
    p.semFoto = !p.capa
    p.abaixo = p.ativo && p.estoque_minimo > 0 && p.total < p.estoque_minimo
    p.pessoaInativa = p.saldos.some((s) => s.pessoaInativa)
  }
  return { pecas, todosLocais: locais.data, locais: locais.data.filter((l) => l.ativo), pessoas: pessoas.data.filter((p) => p.ativo) }
}

export async function historico(pecaId) {
  const { data, error } = await supabase.from('pecas_movimentos').select('*').eq('peca_id', pecaId).order('id', { ascending: false }).limit(500)
  falhou(error)
  return data
}

export async function movimentosDoPeriodo(de, ate) {
  const fim = new Date(`${ate}T00:00:00`)
  fim.setDate(fim.getDate() + 1)
  const lista = await todas('pecas_movimentos', '*', (q) => q.gte('registrado_em', new Date(`${de}T00:00:00`).toISOString()).lt('registrado_em', fim.toISOString()))
  return lista.reverse()
}

async function rpc(nome, args) {
  const { data, error } = await supabase.rpc(nome, args)
  falhou(error)
  return data
}
export const salvar = (peca, entrada = null) => rpc('pecas_salvar', { p_peca: peca, p_entrada: entrada })
export const movimentar = (p) => rpc('pecas_movimentar', { p })
export const ajustar = (pecaId, onde, quantidade, motivo) => rpc('pecas_ajustar', { p_peca: pecaId, p_onde: onde, p_quantidade: quantidade, p_motivo: motivo })
export const inativar = (pecaId, sim, motivo) => rpc('pecas_inativar', { p_peca: pecaId, p_inativar: sim, p_motivo: motivo })
export const removerFoto = (id) => rpc('pecas_remover_foto', { p_foto: id })

// ------------------------------------------------------------------ fotos (Google Drive, pela função de Equipamentos)
async function cabecalhos() {
  const { data: { session } } = await supabase.auth.getSession()
  return { Authorization: `Bearer ${session?.access_token}`, apikey: supabaseAnonKey }
}

/** Uma de cada vez. Devolve as que falharam: o cadastro já está salvo. */
export async function enviarFotos(lista, pecaId) {
  const falhas = []
  for (const f of lista) {
    try {
      const { blob, w, h } = await reduzirFoto(f.arquivo)
      const form = new FormData()
      form.append('peca_id', pecaId)
      form.append('largura', w); form.append('altura', h)
      form.append('arquivo', blob, 'foto.jpg')
      const r = await fetch(FUNCAO, { method: 'POST', headers: await cabecalhos(), body: form })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || `Erro ${r.status}`)
    } catch (e) { falhas.push({ ...f, erro: e.message }) }
  }
  return falhas
}

const cache = new Map()
export function urlFoto(id) {
  if (!cache.has(id)) {
    cache.set(id, (async () => {
      const r = await fetch(`${FUNCAO}?peca_foto=${id}`, { headers: await cabecalhos() })
      if (!r.ok) throw new Error(`Foto indisponível (${r.status})`)
      return URL.createObjectURL(await r.blob())
    })().catch((e) => { cache.delete(id); throw e }))
  }
  return cache.get(id)
}
