-- Inventário: cadastrar fio, mola, fibra e cola só pelo nome (pedido do usuário 29/12/2026: "sem endereço, metragem").
-- Categoria de PESO aceita `descricao` sem `cd_material` (o nome da produção não existe no CIGAM; "Definir material" liga depois).
-- As demais categorias continuam exigindo o material da lista. Base: inv_cadastrar de 20261228120000. Idempotente.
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
  v_nome text := left(nullif(trim(regexp_replace(p->>'descricao', '\s+', ' ', 'g')), ''), 200);
begin
  if not exists (select 1 from inv_inventarios where id = v_inv and situacao = 'ABERTO') then raise exception 'Inventário encerrado.'; end if;
  if v_cat is null then raise exception 'Escolha a categoria.'; end if;
  select tipo_contagem, desc_categoria into v_tipo, v_desc from inv_itens where inventario_id = v_inv and categoria = v_cat limit 1;
  if nullif(trim(p->>'cd_material'), '') is not null then
    select * into m from inv_materiais where cd_material = trim(p->>'cd_material') and ativo;
    if not found then raise exception 'Escolha o material da lista do CIGAM.'; end if;
  elsif v_tipo = 'PESO' and v_nome is not null then
    -- fio, mola, fibra, cola: o nome da produção (ex. MONOSUISSE 20-70 H) não existe no CIGAM; entra pelo nome, sem material
    if exists (select 1 from inv_itens where inventario_id = v_inv and ativo and categoria = v_cat and upper(trim(descricao)) = upper(v_nome)) then
      raise exception '"%" já está na lista. Use Pesar nesse item.', v_nome;
    end if;
    m.descricao := v_nome; m.unidade := 'KG';
  else
    raise exception '%', case when v_tipo = 'PESO' then 'Informe o nome do material.' else 'Escolha o material da lista do CIGAM.' end;
  end if;
  insert into inv_itens (inventario_id, categoria, desc_categoria, tipo_contagem, secao, cd_material, descricao, lote, cliente_codigo, cliente_nome,
                         pedido, comprimento, largura, gramatura, cfm, quantidade, unidade, endereco, observacao, origem, cadastrar_cigam,
                         criado_por, criado_por_nome, alterado_em)
  values (v_inv, v_cat, coalesce(v_desc, v_cat), coalesce(v_tipo, 'PRESENCA'), 'CADASTRADO NO RADAR', m.cd_material, m.descricao,
          nullif(trim(p->>'lote'), ''), nullif(trim(p->>'cliente_codigo'), ''), nullif(trim(p->>'cliente_nome'), ''), nullif(trim(p->>'pedido'), ''),
          v_comp, v_larg, inv_num(p->'gramatura'), inv_num(p->'cfm'), case when v_comp is not null and v_larg is not null then round(v_comp * v_larg, 4) end, m.unidade,
          nullif(upper(trim(p->>'endereco')), ''), nullif(trim(p->>'observacao'), ''), 'RADAR', true, auth.uid(), v_eu, now())
  returning id into v_id;
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (v_id, 'CADASTRO', 'Cadastrada no Radar: ' || concat_ws(' ', m.cd_material, m.descricao), auth.uid(), v_eu);
  return v_id;
end;
$function$;
