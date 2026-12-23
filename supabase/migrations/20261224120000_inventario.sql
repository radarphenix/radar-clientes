-- Inventário -> Conferência rápida (pedido do usuário 23/12/2026). O conferente grita um número (código do material, pedido,
-- lote, código do cliente, largura, comprimento) e o Radar acha a peça: Conferido / Não achou, edita endereço e demais dados,
-- ou cadastra peça nova (material da lista do CIGAM), que fica só no inventário marcada "cadastrar no CIGAM".
--
-- Origem dos dados: Oracle (EX_MW_INV_* do MWInventario + saldo do CIGAM) pelo MWInventarioSync (de hora em hora).
-- Decisão do usuário: os dados para INICIAR a contagem são a foto exata do momento da abertura (inv_inventarios.foto_em);
-- o que o sync trouxer depois entra SEGREGADO (origem 'POS_ABERTURA').
--
-- Gravação do app SÓ pelas funções inv_* (sem política de insert/update/delete). O sync usa a service role.
-- Contrato: INVENTARIO.md. Idempotente.

-- ------------------------------------------------------------------ acessos
insert into public.radar_permissoes (codigo, nome, grupo, ordem, descricao) values
  ('inventario', 'Inventário', 'Estoque', 181, 'Ver o inventário: peças a contar, contagens e situação'),
  ('inventario.contar', 'Inventário - conferir e editar', 'Estoque', 182, 'Conferir peças, corrigir endereço e dados e cadastrar peça não encontrada'),
  ('inventario.admin', 'Inventário - administrar', 'Estoque', 183, 'Desfazer contagens de outros e encerrar contagem')
on conflict (codigo) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem, descricao = excluded.descricao;

insert into public.radar_permissoes_perfil (tipo_perfil, codigo, permitido)
select t.tipo, p.codigo, t.tipo = 'admin'
from (values ('admin'), ('tecnico'), ('representante'), ('qualidade')) t(tipo)
cross join (values ('inventario'), ('inventario.contar'), ('inventario.admin')) p(codigo)
on conflict (tipo_perfil, codigo) do nothing;

-- ------------------------------------------------------------------ tabelas
-- id = id_inventario do Oracle (EX_MW_INV_INVENTARIO)
create table if not exists public.inv_inventarios (
  id bigint primary key,
  descricao text not null,
  dt_inventario date not null,
  situacao text not null default 'ABERTO' check (situacao in ('ABERTO', 'ENCERRADO')),
  foto_em timestamptz,                          -- momento exato da foto do saldo usada para iniciar a contagem
  sincronizado_em timestamptz not null default now()
);

-- Catálogo de materiais do CIGAM (para cadastrar peça nova no padrão de códigos do CIGAM)
create table if not exists public.inv_materiais (
  cd_material text primary key,
  descricao text not null,
  grupo text, desc_grupo text,
  unidade text,
  ativo boolean not null default true,
  sincronizado_em timestamptz not null default now()
);

create table if not exists public.inv_itens (
  id bigint generated always as identity primary key,
  oracle_id bigint unique,                      -- EX_MW_INV_ITEM.id_item (nulo até o sync levar a peça nova ao Oracle)
  inventario_id bigint not null references public.inv_inventarios (id),
  categoria text not null,
  desc_categoria text,
  tipo_contagem text not null default 'PRESENCA' check (tipo_contagem in ('PESO', 'MEDIDA', 'PRESENCA')),
  secao text,                                   -- "CA 010 - GRUPO 150 ..." ou seção da planilha
  cd_material text,
  descricao text not null,
  identificador text,                           -- CD_ESPECIF1 (PPIDENT)
  lote text,
  cliente_codigo text, cliente_nome text,
  pedido text,
  comprimento numeric(12,4), largura numeric(12,4),
  quantidade numeric(14,4),                     -- m2 / kg da foto (saldo)
  unidade text,
  endereco text,
  complemento text,
  observacao text check (char_length(observacao) <= 500),
  origem text not null default 'ABERTURA' check (origem in ('ABERTURA', 'POS_ABERTURA', 'RADAR')),
  cadastrar_cigam boolean not null default false,
  ativo boolean not null default true,          -- sync desativa o que saiu do Oracle antes de ser contado
  criado_por uuid, criado_por_nome text, criado_em timestamptz not null default now(),
  alterado_em timestamptz,                      -- última edição no Radar (o sync leva ao Oracle)
  sincronizado_em timestamptz
);
create index if not exists inv_itens_inv_idx on public.inv_itens (inventario_id, categoria);

-- Contagem 1, 2 e 3 (reconferência) de cada peça
create table if not exists public.inv_contagens (
  id bigint generated always as identity primary key,
  item_id bigint not null references public.inv_itens (id),
  nr smallint not null check (nr between 1 and 3),
  achou boolean not null,
  comprimento numeric(12,4), largura numeric(12,4),
  quantidade numeric(14,4),
  observacao text check (char_length(observacao) <= 500),
  contado_por_nome text,
  registrado_por uuid, registrado_por_nome text,
  registrado_em timestamptz not null default now(),
  sincronizado_em timestamptz,
  unique (item_id, nr)
);

-- Histórico de edições feitas no Radar (de -> para), que não se apaga
create table if not exists public.inv_alteracoes (
  id bigint generated always as identity primary key,
  item_id bigint not null references public.inv_itens (id),
  tipo text not null check (tipo in ('CADASTRO', 'EDICAO', 'CONTAGEM', 'DESFEITA')),
  detalhe text,
  registrado_por uuid, registrado_por_nome text,
  registrado_em timestamptz not null default now()
);
create index if not exists inv_alteracoes_item_idx on public.inv_alteracoes (item_id, id desc);

-- ------------------------------------------------------------------ leitura (RLS)
do $$
declare t text;
begin
  foreach t in array array['inv_inventarios', 'inv_materiais', 'inv_itens', 'inv_contagens', 'inv_alteracoes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "inventario ler" on public.%I', t);
    execute format('create policy "inventario ler" on public.%I for select to authenticated using ((select radar_pode(''inventario'')))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ funções
create or replace function public.inv_exigir(p_codigo text)
returns text language plpgsql stable security definer set search_path = public as $$
begin
  if not radar_pode(p_codigo) then raise exception 'Seu acesso não permite esta ação no Inventário.'; end if;
  return (select p.nome from perfis p where p.user_id = auth.uid() limit 1);
end;
$$;

create or replace function public.inv_num(v jsonb)
returns numeric language sql immutable as $$
  select case when v is null or jsonb_typeof(v) = 'null' or trim(v #>> '{}') = '' then null
              else replace(trim(v #>> '{}'), ',', '.')::numeric end
$$;

create or replace function public.inv_item_aberto(p_item bigint)
returns inv_itens language plpgsql security definer set search_path = public as $$
declare v inv_itens;
begin
  select i.* into v from inv_itens i join inv_inventarios n on n.id = i.inventario_id
   where i.id = p_item and i.ativo and n.situacao = 'ABERTO' for update of i;
  if not found then raise exception 'Peça não encontrada ou inventário encerrado.'; end if;
  return v;
end;
$$;

-- Conferir: p = {item_id, nr, achou, comprimento, largura, observacao, contado_por}
-- Achou sem medida: vale a quantidade da foto. Não achou: sem medida.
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
  if not v_achou then v_comp := null; v_larg := null; end if;
  v_qtd := case when not v_achou then null
                when v_item.tipo_contagem = 'PESO' then coalesce(inv_num(p->'quantidade'), v_item.quantidade)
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

-- Desfazer a contagem nr de uma peça (quem contou ou admin)
create or replace function public.inv_desfazer_contagem(p_item bigint, p_nr smallint)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_eu text := inv_exigir('inventario.contar');
  v_item inv_itens := inv_item_aberto(p_item);
  v_por uuid;
begin
  select registrado_por into v_por from inv_contagens where item_id = p_item and nr = p_nr;
  if not found then return; end if;
  if v_por is distinct from auth.uid() and not radar_pode('inventario.admin') then
    raise exception 'Só quem conferiu (ou o administrador) pode desfazer.';
  end if;
  delete from inv_contagens where item_id = p_item and nr = p_nr;
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (p_item, 'DESFEITA', 'C' || p_nr || ' desfeita', auth.uid(), v_eu);
end;
$$;

-- Editar peça existente: endereço, lote, cliente, pedido, comprimento, largura, observação (de -> para no histórico).
-- Material e identificador do CIGAM não se editam.
create or replace function public.inv_editar(p_item bigint, p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_eu text := inv_exigir('inventario.contar');
  a inv_itens := inv_item_aberto(p_item);
  n inv_itens;
  v_det text;
begin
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

-- Cadastrar peça não encontrada (fica só no inventário, "cadastrar no CIGAM"). Material da lista do CIGAM.
-- p = {inventario_id, categoria, cd_material, lote, cliente_codigo, cliente_nome, pedido, comprimento, largura, endereco, observacao}
create or replace function public.inv_cadastrar(p jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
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
                         pedido, comprimento, largura, quantidade, unidade, endereco, observacao, origem, cadastrar_cigam,
                         criado_por, criado_por_nome, alterado_em)
  values (v_inv, v_cat, coalesce(v_desc, v_cat), coalesce(v_tipo, 'PRESENCA'), 'CADASTRADO NO RADAR', m.cd_material, m.descricao,
          nullif(trim(p->>'lote'), ''), nullif(trim(p->>'cliente_codigo'), ''), nullif(trim(p->>'cliente_nome'), ''), nullif(trim(p->>'pedido'), ''),
          v_comp, v_larg, case when v_comp is not null and v_larg is not null then round(v_comp * v_larg, 4) end, m.unidade,
          nullif(upper(trim(p->>'endereco')), ''), nullif(trim(p->>'observacao'), ''), 'RADAR', true, auth.uid(), v_eu, now())
  returning id into v_id;
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (v_id, 'CADASTRO', 'Cadastrada no Radar: ' || m.cd_material || ' ' || m.descricao, auth.uid(), v_eu);
  return v_id;
end;
$$;

revoke all on function public.inv_exigir(text), public.inv_item_aberto(bigint) from public, anon, authenticated;
revoke all on function public.inv_contar(jsonb), public.inv_desfazer_contagem(bigint, smallint), public.inv_editar(bigint, jsonb),
  public.inv_cadastrar(jsonb) from public, anon;
grant execute on function public.inv_contar(jsonb), public.inv_desfazer_contagem(bigint, smallint), public.inv_editar(bigint, jsonb),
  public.inv_cadastrar(jsonb), public.inv_num(jsonb) to authenticated;
