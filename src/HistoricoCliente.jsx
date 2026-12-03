import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabaseClient";

// Aba "Histórico" da ficha do cliente: linha do tempo do que aconteceu com o cliente no Radar
// (visitas de rota, visitas registradas em acompanhamento, amostras e inspeções).
// Regra de visita igual à da Visão geral: rota marcada como visitado (na data em que foi visitado) ou
// acompanhamento VISITA / VISITA TECNICA; no total, o mesmo dia conta uma vez.

const TITULOS_VISITA = new Set(["VISITA", "VISITA TECNICA"]);

function formatarData(data) {
  if (!data) return "-";
  const [ano, mes, dia] = String(data).slice(0, 10).split("-");
  return dia ? `${dia}/${mes}/${ano}` : "-";
}

const STATUS_TEXTO = { visita: "Visitado", cancelamento: "Cancelado", pendente: "Agendada" };
const STATUS_COR = { visita: "visitado", cancelamento: "cancelado", pendente: "pendente" };

function tituloEvento(evento) {
  if (evento.tipo === "visita") return "Visita realizada";
  if (evento.tipo === "acompanhamento") return "Visita registrada em acompanhamento";
  if (evento.tipo === "cancelamento") return "Visita cancelada";
  if (evento.tipo === "pendente") return "Visita agendada";
  return `Amostra enviada${evento.produto ? ` — ${evento.produto}` : ""}`;
}

function mesAno(data) {
  if (!data) return "Sem data";
  const d = new Date(`${String(data).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "Sem data";
  return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, (l) => l.toUpperCase());
}

const soDigitos = (v) => String(v || "").replace(/\D/g, "").replace(/^0+/, "");
const dia = (v) => (v ? String(v).slice(0, 10) : "");

export default function HistoricoCliente({ cliente, acompanhamentos, podeAmostras, consultarAmostras, podeInspecao, abrirInspecao, nomeUsuario }) {
  const [filtro, setFiltro] = useState("todos");
  const [rotas, setRotas] = useState(null);
  const [amostras, setAmostras] = useState(podeAmostras && cliente?.codigo_cliente ? null : []);
  const [inspecoes, setInspecoes] = useState(podeInspecao && cliente?.codigo_cliente ? null : []);
  // a função de consulta vem do App e muda a cada render: guardada aqui para não reconsultar sem motivo
  const consultarRef = useRef(consultarAmostras);
  useEffect(() => { consultarRef.current = consultarAmostras; });

  // Visitas de rota direto pelo cliente (não só as rotas carregadas na tela Rotas).
  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!cliente?.id) { setRotas([]); return; }
      const { data: rc, error } = await supabase.from("rota_clientes")
        .select("id, rota_id, status, visitado_em, data_prevista_visita, horario_previsto_visita, motivo_cancelamento, created_at")
        .eq("cliente_id", cliente.id);
      if (error) console.error("Histórico: falha ao ler visitas:", error);
      const ids = [...new Set((rc || []).map((x) => x.rota_id))];
      const { data: ro } = ids.length ? await supabase.from("rotas").select("id, nome, usuario_responsavel").in("id", ids) : { data: [] };
      const mapa = new Map((ro || []).map((x) => [x.id, x]));
      if (vivo) setRotas((rc || []).map((x) => ({ ...x, rota: mapa.get(x.rota_id) || null })));
    })();
    return () => { vivo = false; };
  }, [cliente?.id]);

  useEffect(() => {
    let vivo = true;
    if (!podeAmostras || !cliente?.codigo_cliente) return undefined;
    consultarRef.current({ cliente: cliente.codigo_cliente, produto: "", fornecedor: "", maquina: "", tipo: "" })
      .then(({ data, error }) => {
        if (error) console.error("Histórico: falha ao ler amostras:", error);
        // o filtro da consulta é "contém"; aqui fica só o código exato do cliente
        const codigo = soDigitos(cliente.codigo_cliente);
        if (vivo) setAmostras((data || []).filter((a) => soDigitos(a.cd_cliente) === codigo));
      });
    return () => { vivo = false; };
  }, [podeAmostras, cliente?.codigo_cliente]);

  useEffect(() => {
    let vivo = true;
    if (!podeInspecao || !cliente?.codigo_cliente) return undefined;
    supabase.from("inspecoes")
      .select("id, numero, data_inspecao, finalizado, revisao, produto, nota_fiscal, dados_gerais")
      .is("excluido_em", null)
      .eq("cd_cliente", String(cliente.codigo_cliente))
      .order("numero", { ascending: false })
      .then(({ data, error }) => {
        if (error) console.error("Histórico: falha ao ler inspeções:", error);
        if (vivo) setInspecoes(data || []);
      });
    return () => { vivo = false; };
  }, [podeInspecao, cliente?.codigo_cliente]);

  const eventos = useMemo(() => {
    const deRota = (rotas || []).map((l) => {
      const tipo = l.status === "CANCELADO" ? "cancelamento" : l.status === "VISITADO" ? "visita" : "pendente";
      return {
        chave: `rota-${l.id}`,
        tipo,
        // visitada: a data em que foi visitada; as demais: a data agendada
        data: dia(tipo === "visita" ? l.visitado_em || l.data_prevista_visita : l.data_prevista_visita) || dia(l.created_at),
        horario: tipo === "pendente" ? l.horario_previsto_visita || "" : "",
        rotaNome: l.rota?.nome || "Rota sem nome",
        responsavelNome: nomeUsuario(l.rota?.usuario_responsavel),
        motivoCancelamento: l.motivo_cancelamento || "",
      };
    });
    const deAcomp = (acompanhamentos || [])
      .filter((a) => a.data && TITULOS_VISITA.has(String(a.titulo || "").trim().toUpperCase()))
      .map((a, i) => ({ chave: `acomp-${i}-${a.data}`, tipo: "acompanhamento", data: dia(a.data), detalhe: [a.usuario, a.assunto].filter(Boolean).join(" · ") }));
    const deAmostra = (amostras || []).map((a) => ({
      chave: `amostra-${a.id}`,
      tipo: "amostra",
      data: dia(a.created_at || a.updated_at), // criação: editar a amostra não muda a posição dela
      produto: a.descricao_produto || a.cd_produto || "",
      maquina: a.maquina || "",
      fornecedor: a.fornecedor_concorrente || "",
      origemAmostra: a.chave_geacomp_origem ? "ACOMPANHAMENTO" : "MANUAL",
    }));
    return [...deRota, ...deAcomp, ...deAmostra].sort((a, b) => (b.data || "").localeCompare(a.data || ""));
  }, [rotas, acompanhamentos, amostras, nomeUsuario]);

  const contagens = useMemo(() => {
    const hoje = new Date().toISOString().slice(0, 10);
    const realizadas = eventos.filter((e) => e.tipo === "visita" || e.tipo === "acompanhamento");
    const dias = [...new Set(realizadas.map((e) => e.data).filter(Boolean))].sort().reverse();
    return {
      visitas: dias.length,
      ultimaVisita: dias[0] ? formatarData(dias[0]) : "-",
      agendadas: eventos.filter((e) => e.tipo === "pendente" && e.data >= hoje).length,
      cancelamentos: eventos.filter((e) => e.tipo === "cancelamento").length,
      amostras: eventos.filter((e) => e.tipo === "amostra").length,
      eventosVisita: eventos.filter((e) => e.tipo !== "amostra").length,
    };
  }, [eventos]);

  const filtrados = useMemo(() => {
    if (filtro === "visitas") return eventos.filter((e) => e.tipo !== "amostra");
    if (filtro === "amostras") return eventos.filter((e) => e.tipo === "amostra");
    return eventos;
  }, [eventos, filtro]);

  const carregando = rotas === null || amostras === null || acompanhamentos === null;

  return (
    <div className="historico-cliente-painel">
      <div className="historico-cliente-resumo">
        <div className="historico-cliente-resumo-item" title="Rota marcada como visitado ou acompanhamento de visita; o mesmo dia conta uma vez">
          <strong>{contagens.visitas}</strong>
          <span>Visitas realizadas</span>
        </div>
        <div className="historico-cliente-resumo-item">
          <strong>{contagens.ultimaVisita}</strong>
          <span>Última visita</span>
        </div>
        <div className="historico-cliente-resumo-item">
          <strong>{contagens.agendadas}</strong>
          <span>Agendadas</span>
        </div>
        <div className="historico-cliente-resumo-item">
          <strong>{contagens.cancelamentos}</strong>
          <span>Cancelamentos</span>
        </div>
        {podeAmostras && (
          <div className="historico-cliente-resumo-item">
            <strong>{contagens.amostras}</strong>
            <span>Amostras enviadas</span>
          </div>
        )}
      </div>

      {inspecoes && inspecoes.length > 0 && (
        <div className="historico-inspecoes">
          <h3>Inspeções de qualidade ({inspecoes.length})</h3>
          {inspecoes.slice(0, 10).map((inspecao) => {
            const lote = (inspecao.dados_gerais || []).find((c) => c.rotulo === "Lote")?.valor || "";
            return (
              <button type="button" key={inspecao.id} className="historico-inspecao" onClick={() => abrirInspecao(inspecao.id)}>
                <span className="historico-inspecao-topo">
                  <strong>Nº {inspecao.numero}</strong>
                  <span className={`historico-inspecao-status ${inspecao.finalizado ? "finalizada" : "rascunho"}`}>
                    {inspecao.finalizado ? `Finalizada · rev ${String(inspecao.revisao).padStart(2, "0")}` : "Rascunho"}
                  </span>
                </span>
                <span className="historico-inspecao-meta">
                  {[inspecao.data_inspecao, lote && `Lote ${lote}`, inspecao.nota_fiscal && `NF ${inspecao.nota_fiscal}`, inspecao.produto].filter(Boolean).join(" · ")}
                </span>
              </button>
            );
          })}
          {inspecoes.length > 10 && (
            <p className="historico-cliente-status">Mostrando as 10 mais recentes. As demais estão no menu Qualidade → Inspeções.</p>
          )}
        </div>
      )}

      <div className="historico-cliente-filtros">
        <button type="button" className="chip-historico" data-active={filtro === "todos"} onClick={() => setFiltro("todos")}>
          Tudo <span>{eventos.length}</span>
        </button>
        <button type="button" className="chip-historico" data-active={filtro === "visitas"} onClick={() => setFiltro("visitas")}>
          Visitas <span>{contagens.eventosVisita}</span>
        </button>
        {podeAmostras && (
          <button type="button" className="chip-historico" data-active={filtro === "amostras"} onClick={() => setFiltro("amostras")}>
            Amostras <span>{contagens.amostras}</span>
          </button>
        )}
      </div>

      {carregando && <p className="historico-cliente-status">Carregando histórico...</p>}

      {!carregando && filtrados.length === 0 ? (
        <p className="historico-cliente-status">Nenhum evento encontrado para este cliente.</p>
      ) : (
        <div className="historico-cliente-timeline">
          {filtrados.map((evento, indice) => {
            const marco = indice === 0 || mesAno(evento.data) !== mesAno(filtrados[indice - 1].data);
            return (
              <div key={evento.chave}>
                {marco && <div className="historico-marco-mes">{mesAno(evento.data)}</div>}
                <div className="historico-evento" data-tipo={evento.tipo === "acompanhamento" ? "visita" : evento.tipo}>
                  <div className="historico-evento-dot" />
                  <div className="historico-evento-card">
                    <div className="historico-evento-topo">
                      <span className="historico-evento-titulo">{tituloEvento(evento)}</span>
                      <span className="historico-evento-data">
                        {formatarData(evento.data)}
                        {evento.horario ? ` · ${evento.horario.slice(0, 5)}` : ""}
                      </span>
                    </div>
                    {evento.tipo === "amostra" ? (
                      <>
                        <p className="historico-evento-meta">
                          {[evento.maquina && `Máquina ${evento.maquina}`, evento.fornecedor && `fornecedor ${evento.fornecedor}`].filter(Boolean).join(" · ") || "Sem detalhes adicionais"}
                        </p>
                        <span className={`amostra-origem amostra-origem-${evento.origemAmostra.toLowerCase()}`}>{evento.origemAmostra}</span>
                      </>
                    ) : evento.tipo === "acompanhamento" ? (
                      <>
                        <p className="historico-evento-meta">{evento.detalhe || "Sem detalhes adicionais"}</p>
                        <span className="badge-status-rota visitado">Acompanhamento</span>
                      </>
                    ) : (
                      <>
                        <p className="historico-evento-meta">
                          Rota "{evento.rotaNome}"{evento.responsavelNome ? ` · técnico ${evento.responsavelNome}` : ""}
                        </p>
                        <span className={`badge-status-rota ${STATUS_COR[evento.tipo]}`}>{STATUS_TEXTO[evento.tipo]}</span>
                        {evento.motivoCancelamento && (
                          <p className="historico-evento-motivo"><strong>Motivo:</strong> {evento.motivoCancelamento}</p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
