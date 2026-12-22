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
  const [pecas, saldos, fotos, locais, pessoas, series] = await Promise.all([
    todas('pecas', '*'),
    todas('pecas_saldos', '*'),
    todas('pecas_fotos', 'id, peca_id, serie_id, criado_por_nome, criado_em', (q) => q.is('removida_em', null)),
    supabase.from('equipamentos_locais').select('*').order('ordem').order('nome'),
    supabase.rpc('pecas_pessoas'),
    todas('pecas_series', '*', (q) => q.eq('ativa', true)).catch(() => []),   // antes da migration de séries: sem séries
  ])
  falhou(locais.error); falhou(pessoas.error)
  const porPeca = new Map(pecas.map((p) => [p.id, Object.assign(p, { saldos: [], fotos: [], series: [], total: 0 })]))
  const porLocal = new Map(locais.data.map((l) => [l.id, l]))
  const porPessoa = new Map(pessoas.data.map((p) => [p.user_id, p]))
  const porSerie = new Map()
  for (const s of series) {
    const p = porPeca.get(s.peca_id)
    if (!p) continue
    s.chave = chaveOnde(s)
    s.fotos = []
    porSerie.set(s.id, s)
    p.series.push(s)
  }
  for (const f of fotos) {
    porPeca.get(f.peca_id)?.fotos.push(f)          // a capa da peça pode vir de qualquer série
    if (f.serie_id) porSerie.get(f.serie_id)?.fotos.push(f)
  }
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
    const nomes = new Map(p.saldos.map((s) => [s.chave, s.onde]))
    for (const s of p.series) s.onde = nomes.get(s.chave) || ''
    p.series.sort((a, b) => a.numero_serie.localeCompare(b.numero_serie, 'pt-BR', { numeric: true }))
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

/** Grava as fotos de cada série recém-entrada (linhas: [{numero_serie, fotos}]). Devolve as séries cujas fotos falharam. */
export async function fotosDasSeries(pecaId, linhas) {
  const comFoto = linhas.filter((l) => l.fotos.length)
  if (!comFoto.length) return []
  const ids = new Map((await seriesDaPeca(pecaId)).map((s) => [s.numero_serie.trim().toUpperCase(), s.id]))
  const falhas = []
  for (const l of comFoto) {
    const id = ids.get(l.numero_serie.trim().toUpperCase())
    const f = id ? await enviarFotos(l.fotos, pecaId, id) : [{ erro: 'série não encontrada' }]
    if (f.length) falhas.push(`${l.numero_serie.trim()} (${f[0].erro})`)
  }
  return falhas
}

// ------------------------------------------------------------------ fotos (Google Drive, pela função de Equipamentos)
async function cabecalhos() {
  const { data: { session } } = await supabase.auth.getSession()
  return { Authorization: `Bearer ${session?.access_token}`, apikey: supabaseAnonKey }
}

/** Séries ativas da peça (id e número), para ligar as fotos logo depois de gravar. */
export async function seriesDaPeca(pecaId) {
  const { data, error } = await supabase.from('pecas_series').select('id, numero_serie').eq('peca_id', pecaId).eq('ativa', true)
  falhou(error)
  return data
}

/** Uma de cada vez. Devolve as que falharam: o cadastro já está salvo. serieId: foto de uma série. */
export async function enviarFotos(lista, pecaId, serieId = null) {
  const falhas = []
  for (const f of lista) {
    try {
      const { blob, w, h } = await reduzirFoto(f.arquivo)
      const form = new FormData()
      form.append('peca_id', pecaId)
      if (serieId) form.append('serie_id', serieId)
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
