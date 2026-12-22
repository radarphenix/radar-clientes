import { servir } from "../_shared/cors.ts";
// Patrimônio -> Equipamentos: fotos no Google Drive (mesma conta e segredos da Inspeção).
//   POST (multipart: equipamento_id, unidade_id?, movimento_id?, tipo, legenda?, largura?, altura?, arquivo) -> grava a foto
//        foto de movimento: equipamentos.informar; as demais: equipamentos.editar
//   GET  ?foto=<id>   -> devolve a imagem (equipamentos, pelo RLS)
//   GET  ?saude=1     -> { ok } da autorização do Drive (equipamentos.ajustes ou pecas.ajustes)
// Pasta: Equipamentos Radar/<nº - nome>/<série ou plaqueta>.
// Peças (PECAS.md), separadas: POST com peca_id [+ serie_id] (pecas.editar) -> pecas_fotos, pasta Peças Radar/<código - nome>[/<série>];
//   GET ?peca_foto=<id> (pecas, pelo RLS).
import { admin, baixarArquivo, cors, doUsuario, enviarArquivo, json, limpo, pasta, testarDrive } from "../_shared/inspecao.ts";

const TIPOS = ["GERAL", "PLAQUETA", "ACESSORIO", "DOCUMENTO", "DANO"];
const inteiro = (v: unknown) => (/^\d{1,15}$/.test(String(v ?? "")) ? Number(v) : null);

servir(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const eu = doUsuario(req);
    const pode = async (codigo: string) => (await eu.rpc("radar_pode", { p_codigo: codigo })).data === true;
    const url = new URL(req.url);

    if (req.method === "GET" && url.searchParams.has("saude")) {
      if (!(await pode("equipamentos.ajustes")) && !(await pode("pecas.ajustes"))) return json({ error: "Sem acesso." }, 403);
      try { await testarDrive(); return json({ ok: true }); } catch (e) { return json({ ok: false, error: (e as Error).message }); }
    }

    if (req.method === "GET" && url.searchParams.has("peca_foto")) {
      const { data: f } = await eu.from("pecas_fotos").select("drive_file_id").eq("id", inteiro(url.searchParams.get("peca_foto")) ?? 0)
        .is("removida_em", null).maybeSingle();
      if (!f) return json({ error: "Foto não encontrada." }, 404);
      const r = await baixarArquivo(f.drive_file_id);
      return new Response(r.body, { headers: { ...cors, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400" } });
    }

    if (req.method === "GET") {
      // sessão do usuário: sem permissão o RLS devolve vazio -> 404
      const { data: f } = await eu.from("equipamentos_fotos").select("drive_file_id").eq("id", inteiro(url.searchParams.get("foto")) ?? 0)
        .is("removida_em", null).maybeSingle();
      if (!f) return json({ error: "Foto não encontrada." }, 404);
      const r = await baixarArquivo(f.drive_file_id);
      return new Response(r.body, { headers: { ...cors, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400" } });
    }

    if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
    const form = await req.formData();
    if (form.has("peca_id")) return await fotoPeca(eu, pode, form);
    const equipamentoId = inteiro(form.get("equipamento_id")), unidadeId = inteiro(form.get("unidade_id")), movimentoId = inteiro(form.get("movimento_id"));
    if (!(await pode("equipamentos")) || !(await pode(movimentoId ? "equipamentos.informar" : "equipamentos.editar"))) {
      return json({ error: "Seu acesso não permite enviar fotos." }, 403);
    }
    const arquivo = form.get("arquivo");
    if (!(arquivo instanceof File)) return json({ error: "Arquivo não enviado." }, 400);
    if (arquivo.size > 15 * 1024 * 1024) return json({ error: "Foto acima de 15 MB." }, 400);
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return json({ error: "Envie uma foto (JPEG)." }, 400); // a tela sempre converte para JPEG
    const tipo = String(form.get("tipo") || "GERAL");
    if (!TIPOS.includes(tipo)) return json({ error: "Tipo de foto inválido." }, 400);

    const { data: eq } = await eu.from("equipamentos").select("id, descricao").eq("id", equipamentoId ?? 0).maybeSingle();
    if (!eq) return json({ error: "Equipamento não encontrado." }, 404);
    let un: { id: number; numero_serie: string | null; plaqueta: string | null } | null = null;
    if (unidadeId) {
      un = (await eu.from("equipamentos_unidades").select("id, numero_serie, plaqueta").eq("id", unidadeId).eq("equipamento_id", eq.id).maybeSingle()).data;
      if (!un) return json({ error: "Máquina não encontrada." }, 404);
    }
    if (movimentoId) {
      const { data: m } = await eu.from("equipamentos_movimentos").select("id").eq("id", movimentoId).eq("unidade_id", un?.id ?? 0).maybeSingle();
      if (!m) return json({ error: "Movimentação não encontrada." }, 404);
    }

    const { data: { user } } = await eu.auth.getUser();
    const { data: perfil } = await eu.from("perfis").select("nome").eq("user_id", user!.id).maybeSingle();
    let pai = await pasta(limpo(`${String(eq.id).padStart(4, "0")} - ${eq.descricao}`), await pasta("Equipamentos Radar", null));
    if (un) pai = await pasta(limpo(un.numero_serie || un.plaqueta || `unidade ${un.id}`), pai);
    const nome = `${new Date().toISOString().replace(/\D/g, "").slice(0, 17)}-${tipo.toLowerCase()}.jpg`;
    const driveId = await enviarArquivo(pai, nome, "image/jpeg", bytes);
    const { data: foto, error } = await admin().from("equipamentos_fotos").insert({
      equipamento_id: eq.id, unidade_id: un?.id ?? null, movimento_id: movimentoId, tipo,
      legenda: String(form.get("legenda") || "").trim().slice(0, 200), drive_file_id: driveId,
      largura: inteiro(form.get("largura")), altura: inteiro(form.get("altura")), tamanho_bytes: bytes.length,
      criado_por: user!.id, criado_por_nome: perfil?.nome ?? null,
    }).select("id, equipamento_id, unidade_id, movimento_id, tipo, legenda, criado_por_nome, criado_em").single();
    if (error) throw new Error(error.message);
    return json({ foto });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

async function lerFoto(form: FormData): Promise<Uint8Array | Response> {
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File)) return json({ error: "Arquivo não enviado." }, 400);
  if (arquivo.size > 15 * 1024 * 1024) return json({ error: "Foto acima de 15 MB." }, 400);
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return json({ error: "Envie uma foto (JPEG)." }, 400);
  return bytes;
}

// deno-lint-ignore no-explicit-any
async function fotoPeca(eu: any, pode: (c: string) => Promise<boolean>, form: FormData) {
  if (!(await pode("pecas")) || !(await pode("pecas.editar"))) return json({ error: "Seu acesso não permite enviar fotos." }, 403);
  const bytes = await lerFoto(form);
  if (bytes instanceof Response) return bytes;
  const { data: pc } = await eu.from("pecas").select("id, codigo, descricao").eq("id", inteiro(form.get("peca_id")) ?? 0).maybeSingle();
  if (!pc) return json({ error: "Peça não encontrada." }, 404);
  const { data: { user } } = await eu.auth.getUser();
  const { data: perfil } = await eu.from("perfis").select("nome").eq("user_id", user!.id).maybeSingle();
  // série (peça com número de série): precisa ser desta peça; a foto vai para a subpasta da série
  const serieId = inteiro(form.get("serie_id"));
  let serie: { id: number; numero_serie: string } | null = null;
  if (serieId) {
    const { data: s } = await eu.from("pecas_series").select("id, numero_serie").eq("id", serieId).eq("peca_id", pc.id).maybeSingle();
    if (!s) return json({ error: "Série não encontrada nesta peça." }, 404);
    serie = s;
  }
  let pai = await pasta(limpo(`${pc.codigo || pc.id} - ${pc.descricao}`), await pasta("Peças Radar", null));
  if (serie) pai = await pasta(limpo(serie.numero_serie), pai);
  const driveId = await enviarArquivo(pai, `${new Date().toISOString().replace(/\D/g, "").slice(0, 17)}.jpg`, "image/jpeg", bytes);
  const { data: foto, error } = await admin().from("pecas_fotos").insert({
    peca_id: pc.id, serie_id: serie?.id ?? null, drive_file_id: driveId, largura: inteiro(form.get("largura")), altura: inteiro(form.get("altura")),
    tamanho_bytes: bytes.length, criado_por: user!.id, criado_por_nome: perfil?.nome ?? null,
  }).select("id, peca_id, serie_id, criado_por_nome, criado_em").single();
  if (error) throw new Error(error.message);
  return json({ foto });
}
