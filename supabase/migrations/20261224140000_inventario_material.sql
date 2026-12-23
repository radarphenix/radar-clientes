-- Inventário: definir o nome padrão (material do CIGAM) em peça sem material, na conferência (pedido do usuário 23/12/2026).
-- inv_editar passa a aceitar cd_material: só em peça sem identificador (não veio do CIGAM); a descrição vira a do material e o nome
-- antigo (tipo da planilha, ex. "P.D") vai para o complemento. O MWInventarioSync leva cd_material, descrição e complemento ao Oracle.
create or replace function public.inv_editar(p_item bigint, p jsonb)
returns void language plpgsql security definer set search_path = public as $$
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
    observacao = case when p ? 'observacao' then nullif(trim(p->>'observacao'), '') else observacao end,
    alterado_em = now()
  where id = p_item returning * into n;
  v_det := concat_ws(' · ',
    case when a.cd_material is distinct from n.cd_material then 'Material: ' || coalesce(a.cd_material || ' ' || a.descricao, 'sem material (' || a.descricao || ')') || ' → ' || n.cd_material || ' ' || n.descricao end,
    case when a.endereco is distinct from n.endereco then 'Endereço: ' || coalesce(a.endereco, 'vazio') || ' → ' || coalesce(n.endereco, 'vazio') end,
    case when a.lote is distinct from n.lote then 'Lote: ' || coalesce(a.lote, 'vazio') || ' → ' || coalesce(n.lote, 'vazio') end,
    case when a.cliente_codigo is distinct from n.cliente_codigo then 'Cliente: ' || coalesce(a.cliente_codigo, 'vazio') || ' → ' || coalesce(n.cliente_codigo, 'vazio') end,
    case when a.pedido is distinct from n.pedido then 'Pedido: ' || coalesce(a.pedido, 'vazio') || ' → ' || coalesce(n.pedido, 'vazio') end,
    case when a.comprimento is distinct from n.comprimento then 'Comp.: ' || coalesce(a.comprimento::text, 'vazio') || ' → ' || coalesce(n.comprimento::text, 'vazio') end,
    case when a.largura is distinct from n.largura then 'Larg.: ' || coalesce(a.largura::text, 'vazio') || ' → ' || coalesce(n.largura::text, 'vazio') end,
    case when a.observacao is distinct from n.observacao then 'Obs. alterada' end);
  if v_det <> '' then
    insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome) values (p_item, 'EDICAO', v_det, auth.uid(), v_eu);
  end if;
end;
$$;
