// Treinamentos: material de treinamento (PDF, fotos, vídeos) guardado no Google Drive do Radar, na pasta
// "Treinamentos Radar/<treinamento>/{Documentos,Fotos,Videos}". Mesma conta e segredos da Inspeção.
// Acesso pela permissão 'treinamentos' (padrão: só admin). Nada fica público no Drive:
// o arquivo passa por esta função. Contrato em ../../../TREINAMENTOS.md.
//   GET ?lista=1      -> { treinamentos: [{ id, nome, arquivos: [{ id, nome, tipo, tamanho, grupo }] }] }
//   GET ?arquivo=<id> -> o arquivo (só se estiver dentro de "Treinamentos Radar")
import { baixarArquivo, cors, doUsuario, json, pasta } from "../_shared/inspecao.ts";
import { servir } from "../_shared/cors.ts";

const RAIZ = "Treinamentos Radar";

// permissão do catálogo (radar_permissoes): padrão só admin, liberável em Administração -> Acessos
async function liberado(req: Request): Promise<boolean> {
  const { data } = await doUsuario(req).rpc("radar_pode", { p_codigo: "treinamentos" });
  return data === true;
}

async function token(): Promise<string> {
  // reaproveita a autorização do _shared: uma leitura simples devolve o cabeçalho pronto
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: Deno.env.get("GOOGLE_CLIENT_ID")!, client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET")!,
      refresh_token: Deno.env.get("GOOGLE_REFRESH_TOKEN")!, grant_type: "refresh_token",
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Autorização do Google Drive falhou (${j.error || r.status}).`);
  return j.access_token;
}

type Item = { id: string; name: string; mimeType: string; size?: string; parents?: string[] };

async function filhos(tk: string, pai: string): Promise<Item[]> {
  const q = encodeURIComponent(`'${pai}' in parents and trashed=false`);
  const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,size)&pageSize=1000&orderBy=name`,
    { headers: { Authorization: `Bearer ${tk}` } });
  if (!r.ok) throw new Error(`Google Drive ${r.status}`);
  return (await r.json()).files || [];
}

const PASTA = "application/vnd.google-apps.folder";

servir(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (!(await liberado(req))) return json({ error: "Treinamentos: sem acesso." }, 403);
    const url = new URL(req.url);
    const tk = await token();
    const raiz = await pasta(RAIZ, null);

    if (url.searchParams.get("lista")) {
      const treinamentos = [];
      for (const t of (await filhos(tk, raiz)).filter((f) => f.mimeType === PASTA)) {
        const arquivos = [];
        for (const g of await filhos(tk, t.id)) {
          const itens = g.mimeType === PASTA ? await filhos(tk, g.id) : [g];
          for (const a of itens.filter((f) => f.mimeType !== PASTA)) {
            arquivos.push({ id: a.id, nome: a.name, tipo: a.mimeType, tamanho: Number(a.size || 0), grupo: g.mimeType === PASTA ? g.name : "" });
          }
        }
        treinamentos.push({ id: t.id, nome: t.name, arquivos });
      }
      return json({ treinamentos });
    }

    const id = url.searchParams.get("arquivo");
    if (id) {
      // sobe pelos pais até achar a raiz dos treinamentos (no máximo 4 níveis)
      let atual = id, dentro = false;
      for (let i = 0; i < 4 && !dentro; i++) {
        const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(atual)}?fields=parents`,
          { headers: { Authorization: `Bearer ${tk}` } });
        if (!r.ok) break;
        const pai = (await r.json()).parents?.[0];
        if (!pai) break;
        if (pai === raiz) dentro = true; else atual = pai;
      }
      if (!dentro) return json({ error: "Arquivo não encontrado." }, 404);
      const r = await baixarArquivo(id);
      return new Response(r.body, { headers: { ...cors, "Content-Type": r.headers.get("Content-Type") || "application/octet-stream", "Cache-Control": "private, max-age=3600" } });
    }
    return json({ error: "Pedido inválido." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
