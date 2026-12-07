import { servir } from "../_shared/cors.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
// MWRecebimentoTelas (desktop no GO-Global) - fotos da conferência pelo celular, via internet.
// Sem login: o código aleatório da sessão (48 caracteres) é a autorização e vale 2 h ou até a janela
// fechar no desktop. As fotos ficam no bucket privado só até o desktop buscar.
//   POST ?acao=abrir            {destino}  -> {token}               (desktop abre a janela do QR)
//   GET  ?t=                               -> {destino, recebidas}  (página do celular)
//   POST ?t=  multipart arquivo            -> {ok}                  (celular manda a foto)
//   GET  ?acao=pendentes&t=                -> {fotos:[{id,nome}]}   (desktop, a cada 3 s)
//   GET  ?acao=baixar&t=&id=               -> bytes da foto; apagada em seguida
//   POST ?acao=encerrar&t=                 -> {ok}                  (desktop fechou a janela)

const BUCKET = "receb-tela-celular";
const MAX_FOTO = 20 * 1024 * 1024;
const MAX_POR_SESSAO = 200;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });

function novoToken() {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

servir(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const url = new URL(req.url);
  const acao = url.searchParams.get("acao") || "";
  try {
    if (acao === "abrir" && req.method === "POST") {
      // limpeza: sessões vencidas/encerradas há mais de 1 dia, com as fotos que sobraram
      const limite = new Date(Date.now() - 86400000).toISOString();
      const { data: velhas } = await sb.from("receb_tela_celular_sessoes").select("token").lt("expira_em", limite);
      if (velhas?.length) {
        const tokens = velhas.map((v) => v.token);
        const { data: fotos } = await sb.from("receb_tela_celular_fotos").select("caminho").in("token", tokens);
        if (fotos?.length) await sb.storage.from(BUCKET).remove(fotos.map((f) => f.caminho));
        await sb.from("receb_tela_celular_sessoes").delete().in("token", tokens);
      }
      const corpo = await req.json().catch(() => ({}));
      const token = novoToken();
      const { error } = await sb.from("receb_tela_celular_sessoes")
        .insert({ token, destino: String(corpo?.destino || "").slice(0, 300) });
      if (error) throw error;
      return json({ token });
    }

    const t = url.searchParams.get("t") || "";
    if (t.length < 24) return json({ error: "Código inválido." }, 404);
    const { data: s } = await sb.from("receb_tela_celular_sessoes").select("*").eq("token", t).maybeSingle();
    if (!s) return json({ error: "Código inválido." }, 404);

    if (acao === "encerrar") {
      const { data: fotos } = await sb.from("receb_tela_celular_fotos").select("caminho").eq("token", t);
      if (fotos?.length) await sb.storage.from(BUCKET).remove(fotos.map((f) => f.caminho));
      await sb.from("receb_tela_celular_fotos").delete().eq("token", t);
      await sb.from("receb_tela_celular_sessoes").update({ encerrada: true }).eq("token", t);
      return json({ ok: true });
    }
    if (acao === "pendentes") {
      const { data } = await sb.from("receb_tela_celular_fotos").select("id, nome").eq("token", t).order("criado_em");
      return json({ fotos: data || [], encerrada: s.encerrada });
    }
    if (acao === "baixar") {
      const id = url.searchParams.get("id") || "";
      const { data: f } = await sb.from("receb_tela_celular_fotos").select("id, caminho").eq("token", t).eq("id", id).maybeSingle();
      if (!f) return json({ error: "Foto não encontrada." }, 404);
      const { data: arq, error } = await sb.storage.from(BUCKET).download(f.caminho);
      if (error || !arq) throw error || new Error("Falha ao baixar a foto.");
      const bytes = new Uint8Array(await arq.arrayBuffer());
      await sb.storage.from(BUCKET).remove([f.caminho]);
      await sb.from("receb_tela_celular_fotos").delete().eq("id", f.id);
      return new Response(bytes, { headers: { ...cors, "Content-Type": "image/jpeg" } });
    }

    // daqui para baixo: página do celular
    if (s.encerrada || new Date(s.expira_em) < new Date())
      return json({ error: "Janela fechada no computador. Abra o QR Code de novo." }, 410);
    if (req.method === "GET") return json({ destino: s.destino, recebidas: s.recebidas });
    if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
    if (s.recebidas >= MAX_POR_SESSAO) return json({ error: "Limite de fotos desta janela atingido." }, 429);
    const form = await req.formData();
    const arquivo = form.get("arquivo");
    if (!(arquivo instanceof File)) return json({ error: "Arquivo não enviado." }, 400);
    if (arquivo.size > MAX_FOTO) return json({ error: "Foto muito grande." }, 413);
    const id = crypto.randomUUID();
    const caminho = `${t}/${id}.jpg`;
    const { error: e1 } = await sb.storage.from(BUCKET).upload(caminho, arquivo, { contentType: "image/jpeg" });
    if (e1) throw e1;
    const { error: e2 } = await sb.from("receb_tela_celular_fotos")
      .insert({ id, token: t, caminho, nome: String(form.get("nome") || "foto.jpg").slice(0, 120), tamanho_bytes: arquivo.size });
    if (e2) throw e2;
    await sb.from("receb_tela_celular_sessoes").update({ recebidas: s.recebidas + 1 }).eq("token", t);
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message || String(e) }, 500);
  }
});
