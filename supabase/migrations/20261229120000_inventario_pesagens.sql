-- Inventário: vários pesos no mesmo material (pedido do usuário 29/12/2026). Fio, mola, fibra e outros itens de PESO recebem quantas
-- pesagens forem precisas em cada contagem; a soma é a quantidade da contagem (inv_contagens), que o MWInventarioSync já leva ao Oracle.
-- As parcelas vão no texto da observação da contagem ("Pesagens: 276,6 + 280,4"), então o Oracle também recebe o detalhe.
-- Base crua em UNIDADE: medir não troca a quantidade (1 peça) pela área. Contrato: INVENTARIO.md. Idempotente.

create table if not exists public.inv_pesagens (
  id bigint generated always as identity primary key,
  item_id bigint not null references public.inv_itens (id),
  nr smallint not null check (nr between 1 and 3),
  peso numeric(14,4) not null check (peso > 0),
  observacao text check (char_length(observacao) <= 200),
  contado_por_nome text,
  registrado_por uuid, registrado_por_nome text,
  registrado_em timestamptz not null default now()
);
create index if not exists inv_pesagens_item_idx on public.inv_pesagens (item_id, nr, id);

alter table public.inv_pesagens enable row level security;
drop policy if exists "inventario ler" on public.inv_pesagens;
create policy "inventario ler" on public.inv_pesagens for select to authenticated using ((select radar_pode('inventario')));
revoke all on public.inv_pesagens from anon, authenticated;
grant select on public.inv_pesagens to authenticated;

-- Refaz a contagem nr do item pela soma das pesagens (interna; quem chama já travou o item)
create or replace function public.inv_somar_pesagens(p_item bigint, p_nr smallint, p_por text, p_eu text)
returns numeric language plpgsql security definer set search_path = public as $$
declare
  v_total numeric;
  v_txt text;
begin
  select sum(peso), 'Pesagens: ' || string_agg(replace(trim_scale(peso)::text, '.', ',') || coalesce(' (' || observacao || ')', ''), ' + ' order by id)
    into v_total, v_txt from inv_pesagens where item_id = p_item and nr = p_nr;
  if v_total is null then
    delete from inv_contagens where item_id = p_item and nr = p_nr;
    return null;
  end if;
  insert into inv_contagens (item_id, nr, achou, quantidade, observacao, contado_por_nome, registrado_por, registrado_por_nome)
  values (p_item, p_nr, true, v_total, left(v_txt, 500), p_por, auth.uid(), p_eu)
  on conflict (item_id, nr) do update set achou = true, comprimento = null, largura = null, quantidade = excluded.quantidade,
     observacao = excluded.observacao, contado_por_nome = excluded.contado_por_nome, registrado_por = excluded.registrado_por,
     registrado_por_nome = excluded.registrado_por_nome, registrado_em = now(), sincronizado_em = null;
  return v_total;
end;
$$;

-- Lançar um peso: p = {item_id, nr, peso, observacao, contado_por}. Devolve o total da contagem.
create or replace function public.inv_pesar(p jsonb)
returns numeric language plpgsql security definer set search_path = public as $$
declare
  v_eu text := inv_exigir('inventario.contar');
  v_item inv_itens := inv_item_aberto((p->>'item_id')::bigint);
  v_nr smallint := coalesce(nullif(p->>'nr', '')::smallint, 1);
  v_peso numeric := inv_num(p->'peso');
  v_por text := coalesce(nullif(trim(p->>'contado_por'), ''), v_eu);
  v_total numeric;
begin
  if v_nr not between 1 and 3 then raise exception 'Contagem inválida.'; end if;
  if v_item.tipo_contagem <> 'PESO' then raise exception 'Este item não é contado por peso.'; end if;
  if v_peso is null or v_peso <= 0 then raise exception 'Informe um peso maior que zero.'; end if;
  insert into inv_pesagens (item_id, nr, peso, observacao, contado_por_nome, registrado_por, registrado_por_nome)
  values (v_item.id, v_nr, v_peso, nullif(trim(p->>'observacao'), ''), v_por, auth.uid(), v_eu);
  v_total := inv_somar_pesagens(v_item.id, v_nr, v_por, v_eu);
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (v_item.id, 'CONTAGEM', 'C' || v_nr || ': peso ' || trim_scale(v_peso) || ' lançado, total ' || trim_scale(v_total), auth.uid(), v_eu);
  return v_total;
end;
$$;

-- Remover um peso lançado errado (quem lançou ou admin). Sem nenhum peso, a contagem volta a "falta conferir".
create or replace function public.inv_remover_pesagem(p_id bigint)
returns numeric language plpgsql security definer set search_path = public as $$
declare
  v_eu text := inv_exigir('inventario.contar');
  v inv_pesagens;
  v_total numeric;
begin
  select * into v from inv_pesagens where id = p_id;
  if not found then return null; end if;
  perform inv_item_aberto(v.item_id);
  if v.registrado_por is distinct from auth.uid() and not radar_pode('inventario.admin') then
    raise exception 'Só quem lançou (ou o administrador) pode remover.';
  end if;
  delete from inv_pesagens where id = p_id;
  v_total := inv_somar_pesagens(v.item_id, v.nr, v.contado_por_nome, v_eu);
  -- "Cn desfeita" no começo: é o texto que o MWInventarioSync usa para apagar a contagem no Oracle
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (v.item_id, case when v_total is null then 'DESFEITA' else 'CONTAGEM' end,
          case when v_total is null then 'C' || v.nr || ' desfeita: peso ' || trim_scale(v.peso) || ' removido'
               else 'C' || v.nr || ': peso ' || trim_scale(v.peso) || ' removido, total ' || trim_scale(v_total) end, auth.uid(), v_eu);
  return v_total;
end;
$$;

-- Conferir (de 20261224120000): item de PESO com pesagens não é sobrescrito; base crua em UN continua 1 peça depois de medida.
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
                when v_item.categoria = 'BASE_CRUA' and v_item.unidade = 'UN' and v_item.quantidade = 1 then 1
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

-- Desfazer (de 20261224120000): leva junto as pesagens da contagem; pesagem de outra pessoa só o administrador desfaz.
create or replace function public.inv_desfazer_contagem(p_item bigint, p_nr smallint)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_eu text := inv_exigir('inventario.contar');
  v_item inv_itens := inv_item_aberto(p_item);
  v_por uuid;
begin
  select registrado_por into v_por from inv_contagens where item_id = p_item and nr = p_nr;
  if not found then return; end if;
  if (v_por is distinct from auth.uid()
      or exists (select 1 from inv_pesagens where item_id = p_item and nr = p_nr and registrado_por is distinct from auth.uid()))
     and not radar_pode('inventario.admin') then
    raise exception 'Só quem conferiu (ou o administrador) pode desfazer.';
  end if;
  delete from inv_pesagens where item_id = p_item and nr = p_nr;
  delete from inv_contagens where item_id = p_item and nr = p_nr;
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (p_item, 'DESFEITA', 'C' || p_nr || ' desfeita', auth.uid(), v_eu);
end;
$$;

revoke all on function public.inv_somar_pesagens(bigint, smallint, text, text) from public, anon, authenticated;
revoke all on function public.inv_pesar(jsonb), public.inv_remover_pesagem(bigint), public.inv_contar(jsonb),
  public.inv_desfazer_contagem(bigint, smallint) from public, anon;
grant execute on function public.inv_pesar(jsonb), public.inv_remover_pesagem(bigint), public.inv_contar(jsonb),
  public.inv_desfazer_contagem(bigint, smallint) to authenticated;
