-- Inventário: gramatura e CFM em campo próprio (28/12/2026), para levar ao identificador do CIGAM
-- (GR1/GRA e CF1/CFM do configurador). Antes ficavam só no texto da observação ("1400 gr", "261,1 cfm").
-- Irmãos: MWInventario 009 (colunas GRAMATURA/CFM em EX_MW_INV_ITEM) e MWInventarioSync (leva e traz).

alter table public.inv_itens add column if not exists gramatura numeric, add column if not exists cfm numeric;

-- carga inicial pelo texto já anotado (só onde o campo está vazio; a observação fica como está).
-- alterado_em = now(): o MWInventarioSync leva o valor ao Oracle antes de trazer o de lá (senão o download limparia o campo).
-- No Oracle a coluna já existe desde o 001 (planilhas); o sync grava NVL(Radar, Oracle).
update public.inv_itens set gramatura = replace((regexp_match(concat_ws(' ', observacao, complemento, descricao), '(\d+(?:[.,]\d+)?)\s*(?:gr\M|g/m[²2]?|gsm\M)', 'i'))[1], ',', '.')::numeric, alterado_em = now()
 where gramatura is null and concat_ws(' ', observacao, complemento, descricao) ~* '\d\s*(gr\M|g/m|gsm\M)';
update public.inv_itens set cfm = replace((regexp_match(concat_ws(' ', observacao, complemento, descricao), '(\d+(?:[.,]\d+)?)\s*cfm\M', 'i'))[1], ',', '.')::numeric, alterado_em = now()
 where cfm is null and concat_ws(' ', observacao, complemento, descricao) ~* '\d\s*cfm\M';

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

  v_det := concat_ws(' · ',

    case when a.cd_material is distinct from n.cd_material then 'Material: ' || coalesce(a.cd_material || ' ' || a.descricao, 'sem material (' || a.descricao || ')') || ' → ' || n.cd_material || ' ' || n.descricao end,

    case when a.endereco is distinct from n.endereco then 'Endereço: ' || coalesce(a.endereco, 'vazio') || ' → ' || coalesce(n.endereco, 'vazio') end,

    case when a.lote is distinct from n.lote then 'Lote: ' || coalesce(a.lote, 'vazio') || ' → ' || coalesce(n.lote, 'vazio') end,

    case when a.cliente_codigo is distinct from n.cliente_codigo then 'Cliente: ' || coalesce(a.cliente_codigo, 'vazio') || ' → ' || coalesce(n.cliente_codigo, 'vazio') end,

    case when a.pedido is distinct from n.pedido then 'Pedido: ' || coalesce(a.pedido, 'vazio') || ' → ' || coalesce(n.pedido, 'vazio') end,

    case when a.comprimento is distinct from n.comprimento then 'Comp.: ' || coalesce(a.comprimento::text, 'vazio') || ' → ' || coalesce(n.comprimento::text, 'vazio') end,

    case when a.largura is distinct from n.largura then 'Larg.: ' || coalesce(a.largura::text, 'vazio') || ' → ' || coalesce(n.largura::text, 'vazio') end,

    case when a.gramatura is distinct from n.gramatura then 'Gramatura: ' || coalesce(a.gramatura::text, 'vazio') || ' → ' || coalesce(n.gramatura::text, 'vazio') end,
    case when a.cfm is distinct from n.cfm then 'CFM: ' || coalesce(a.cfm::text, 'vazio') || ' → ' || coalesce(n.cfm::text, 'vazio') end,
    case when a.observacao is distinct from n.observacao then 'Obs. alterada' end);

  if v_det <> '' then

    insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome) values (p_item, 'EDICAO', v_det, auth.uid(), v_eu);

  end if;

end;

$function$;

CREATE OR REPLACE FUNCTION public.inv_cadastrar(p jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu text := inv_exigir('inventario.contar');
  v_inv bigint := (p->>'inventario_id')::bigint;
  m inv_materiais;
  v_cat text := nullif(trim(p->>'categoria'), '');
  v_tipo text;
  v_desc text;
  v_comp numeric := inv_num(p->'comprimento');
  v_larg numeric := inv_num(p->'largura');
  v_id bigint;
begin
  if not exists (select 1 from inv_inventarios where id = v_inv and situacao = 'ABERTO') then raise exception 'Inventário encerrado.'; end if;
  select * into m from inv_materiais where cd_material = trim(p->>'cd_material') and ativo;
  if not found then raise exception 'Escolha o material da lista do CIGAM.'; end if;
  if v_cat is null then raise exception 'Escolha a categoria.'; end if;
  select tipo_contagem, desc_categoria into v_tipo, v_desc from inv_itens where inventario_id = v_inv and categoria = v_cat limit 1;
  insert into inv_itens (inventario_id, categoria, desc_categoria, tipo_contagem, secao, cd_material, descricao, lote, cliente_codigo, cliente_nome,
                         pedido, comprimento, largura, gramatura, cfm, quantidade, unidade, endereco, observacao, origem, cadastrar_cigam,
                         criado_por, criado_por_nome, alterado_em)
  values (v_inv, v_cat, coalesce(v_desc, v_cat), coalesce(v_tipo, 'PRESENCA'), 'CADASTRADO NO RADAR', m.cd_material, m.descricao,
          nullif(trim(p->>'lote'), ''), nullif(trim(p->>'cliente_codigo'), ''), nullif(trim(p->>'cliente_nome'), ''), nullif(trim(p->>'pedido'), ''),
          v_comp, v_larg, inv_num(p->'gramatura'), inv_num(p->'cfm'), case when v_comp is not null and v_larg is not null then round(v_comp * v_larg, 4) end, m.unidade,
          nullif(upper(trim(p->>'endereco')), ''), nullif(trim(p->>'observacao'), ''), 'RADAR', true, auth.uid(), v_eu, now())
  returning id into v_id;
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (v_id, 'CADASTRO', 'Cadastrada no Radar: ' || m.cd_material || ' ' || m.descricao, auth.uid(), v_eu);
  return v_id;
end;
$function$;
