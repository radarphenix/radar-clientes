-- Inventário: base de feltro em UN é 1 unidade por cadastro (pedido do usuário 29/12/2026). O cadastro pelo Radar gravava a área (comp. x larg.)
-- na quantidade, com unidade UN (9,40 x 1,88 virava 17,672 UN). Agora cadastrar e contar gravam 1; a medida fica em comprimento/largura.
-- Peças já lançadas: supabase/cargas/20261229_inventario_base_unidade.sql e, no Oracle, MWInventario 011. Contrato: INVENTARIO.md. Idempotente.

create or replace function public.inv_base_un(p_categoria text, p_material text, p_unidade text)
returns boolean language sql immutable set search_path = public as $$
  select coalesce(p_unidade = 'UN' and (p_categoria = 'BASE_CRUA' or p_material = '1450150001'), false)
$$;
revoke all on function public.inv_base_un(text, text, text) from public, anon, authenticated;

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
          v_comp, v_larg, inv_num(p->'gramatura'), inv_num(p->'cfm'), case when inv_base_un(v_cat, m.cd_material, m.unidade) then 1
               when v_comp is not null and v_larg is not null then round(v_comp * v_larg, 4) end, m.unidade,
          nullif(upper(trim(p->>'endereco')), ''), nullif(trim(p->>'observacao'), ''), 'RADAR', true, auth.uid(), v_eu, now())
  returning id into v_id;
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (v_id, 'CADASTRO', 'Cadastrada no Radar: ' || concat_ws(' ', m.cd_material, m.descricao), auth.uid(), v_eu);
  return v_id;
end;
$function$;

create or replace function public.inv_contar(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_eu text := inv_exigir('inventario.contar');
  v_item inv_itens := inv_item_aberto((p->>'item_id')::bigint);
  v_nr smallint := coalesce(nullif(p->>'nr', '')::smallint, 1);
  v_achou boolean := coalesce((p->>'achou')::boolean, true);
  v_comp numeric := inv_num(p->'comprimento');
  v_larg numeric := inv_num(p->'largura');
  v_qtd numeric;
begin
  if v_nr not between 1 and 3 then raise exception 'Contagem inválida.'; end if;
  if exists (select 1 from inv_pesagens where item_id = v_item.id and nr = v_nr) then
    raise exception 'Este material já tem pesos lançados na C%. Use Pesar para incluir ou remover.', v_nr;
  end if;
  if not v_achou then v_comp := null; v_larg := null; end if;
  v_qtd := case when not v_achou then null
                when v_item.tipo_contagem = 'PESO' then coalesce(inv_num(p->'quantidade'), v_item.quantidade)
                when inv_base_un(v_item.categoria, v_item.cd_material, v_item.unidade) then 1
                when v_comp is not null and v_larg is not null then round(v_comp * v_larg, 4)
                else v_item.quantidade end;
  insert into inv_contagens (item_id, nr, achou, comprimento, largura, quantidade, observacao, contado_por_nome, registrado_por, registrado_por_nome)
  values (v_item.id, v_nr, v_achou, v_comp, v_larg, v_qtd, nullif(trim(p->>'observacao'), ''),
          coalesce(nullif(trim(p->>'contado_por'), ''), v_eu), auth.uid(), v_eu)
  on conflict (item_id, nr) do update set achou = excluded.achou, comprimento = excluded.comprimento, largura = excluded.largura,
     quantidade = excluded.quantidade, observacao = excluded.observacao, contado_por_nome = excluded.contado_por_nome,
     registrado_por = excluded.registrado_por, registrado_por_nome = excluded.registrado_por_nome, registrado_em = now(), sincronizado_em = null;
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (v_item.id, 'CONTAGEM', 'C' || v_nr || ': ' || case when v_achou then 'achou' || coalesce(' ' || v_qtd::text, '') else 'não achou' end,
          auth.uid(), v_eu);
end;
$$;

revoke all on function public.inv_cadastrar(jsonb), public.inv_contar(jsonb) from public, anon;
grant execute on function public.inv_cadastrar(jsonb), public.inv_contar(jsonb) to authenticated;
