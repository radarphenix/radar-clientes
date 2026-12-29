-- Inventário: editar comprimento/largura recalcula a área da peça e da contagem que usava a área antiga (pedido do usuário 29/12/2026).
-- Antes a área ficava a da medida anterior (lote 74: 20,35 x 2,70 com 116 m²). O MWInventarioSync leva a quantidade nova ao Oracle. Idempotente.

CREATE OR REPLACE FUNCTION public.inv_editar(p_item bigint, p jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu text := inv_exigir('inventario.contar');
  a inv_itens := inv_item_aberto(p_item);
  n inv_itens;
  v_det text;
  m inv_materiais;
begin
  -- nome padrão (material do CIGAM) em peça sem material: só peça que não veio do CIGAM (sem identificador)
  if nullif(trim(p->>'cd_material'), '') is not null and trim(p->>'cd_material') is distinct from a.cd_material then
    if a.identificador is not null then raise exception 'Peça do CIGAM: o material não muda aqui.'; end if;
    select * into m from inv_materiais where cd_material = trim(p->>'cd_material') and ativo;
    if not found then raise exception 'Escolha o material da lista do CIGAM.'; end if;
    update inv_itens set cd_material = m.cd_material, descricao = m.descricao,
      complemento = case when a.cd_material is null then left(concat_ws(' · ', nullif(a.descricao, m.descricao), a.complemento), 60) else complemento end
    where id = p_item;
  end if;
  update inv_itens set
    endereco = case when p ? 'endereco' then nullif(upper(trim(p->>'endereco')), '') else endereco end,
    lote = case when p ? 'lote' then nullif(trim(p->>'lote'), '') else lote end,
    cliente_codigo = case when p ? 'cliente_codigo' then nullif(trim(p->>'cliente_codigo'), '') else cliente_codigo end,
    cliente_nome = case when p ? 'cliente_nome' then nullif(trim(p->>'cliente_nome'), '') else cliente_nome end,
    pedido = case when p ? 'pedido' then nullif(trim(p->>'pedido'), '') else pedido end,
    comprimento = case when p ? 'comprimento' then inv_num(p->'comprimento') else comprimento end,
    largura = case when p ? 'largura' then inv_num(p->'largura') else largura end,
    gramatura = case when p ? 'gramatura' then inv_num(p->'gramatura') else gramatura end,
    cfm = case when p ? 'cfm' then inv_num(p->'cfm') else cfm end,
    observacao = case when p ? 'observacao' then nullif(trim(p->>'observacao'), '') else observacao end,
    alterado_em = now()
  where id = p_item returning * into n;
  -- medida mudou: a área acompanha, na peça e na contagem que repetiu a área antiga (peça do CIGAM, peso e base em UN ficam como estão)
  if a.identificador is null and a.tipo_contagem <> 'PESO' and not inv_base_un(n.categoria, n.cd_material, n.unidade)
     and n.comprimento is not null and n.largura is not null
     and (a.comprimento is distinct from n.comprimento or a.largura is distinct from n.largura)
     and (a.quantidade is null or abs(a.quantidade - a.comprimento * a.largura) <= 0.05) then
    update inv_itens set quantidade = round(n.comprimento * n.largura, 4) where id = p_item returning * into n;
    update inv_contagens set quantidade = n.quantidade, sincronizado_em = null
     where item_id = p_item and achou and comprimento is null and quantidade is not distinct from a.quantidade;
  end if;
  v_det := concat_ws(' · ',
    case when a.cd_material is distinct from n.cd_material then 'Material: ' || coalesce(a.cd_material || ' ' || a.descricao, 'sem material (' || a.descricao || ')') || ' → ' || n.cd_material || ' ' || n.descricao end,
    case when a.endereco is distinct from n.endereco then 'Endereço: ' || coalesce(a.endereco, 'vazio') || ' → ' || coalesce(n.endereco, 'vazio') end,
    case when a.lote is distinct from n.lote then 'Lote: ' || coalesce(a.lote, 'vazio') || ' → ' || coalesce(n.lote, 'vazio') end,
    case when a.cliente_codigo is distinct from n.cliente_codigo then 'Cliente: ' || coalesce(a.cliente_codigo, 'vazio') || ' → ' || coalesce(n.cliente_codigo, 'vazio') end,
    case when a.pedido is distinct from n.pedido then 'Pedido: ' || coalesce(a.pedido, 'vazio') || ' → ' || coalesce(n.pedido, 'vazio') end,
    case when a.comprimento is distinct from n.comprimento then 'Comp.: ' || coalesce(a.comprimento::text, 'vazio') || ' → ' || coalesce(n.comprimento::text, 'vazio') end,
    case when a.largura is distinct from n.largura then 'Larg.: ' || coalesce(a.largura::text, 'vazio') || ' → ' || coalesce(n.largura::text, 'vazio') end,
    case when a.quantidade is distinct from n.quantidade then 'Área: ' || coalesce(a.quantidade::text, 'vazio') || ' → ' || coalesce(n.quantidade::text, 'vazio') end,
    case when a.gramatura is distinct from n.gramatura then 'Gramatura: ' || coalesce(a.gramatura::text, 'vazio') || ' → ' || coalesce(n.gramatura::text, 'vazio') end,
    case when a.cfm is distinct from n.cfm then 'CFM: ' || coalesce(a.cfm::text, 'vazio') || ' → ' || coalesce(n.cfm::text, 'vazio') end,
    case when a.observacao is distinct from n.observacao then 'Obs. alterada' end);
  if v_det <> '' then
    insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome) values (p_item, 'EDICAO', v_det, auth.uid(), v_eu);
  end if;
end;
$function$;

revoke all on function public.inv_editar(bigint, jsonb) from public, anon;
grant execute on function public.inv_editar(bigint, jsonb) to authenticated;
