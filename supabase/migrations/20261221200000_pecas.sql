-- Patrimônio -> Peças: peças de reposição DA PHENIX (rotores, agulhas...), controladas por QUANTIDADE em cada local ou
-- pessoa. Só no Radar (decisão do usuário, 21/12/2026). Mesma lógica de Equipamentos (onde está, quem informou, histórico
-- que não se apaga, foto só no cadastro), mas separada: tabelas, acessos, pesquisa e relatórios próprios, sem ligação
-- com máquina. Só os LOCAIS são os de Equipamentos (equipamentos_locais) e as pessoas são os usuários do Radar.
--
-- Gravação SÓ pelas funções pecas_* (as tabelas não têm política de insert/update/delete). Contrato: PECAS.md.
-- Idempotente.

-- ------------------------------------------------------------------ catálogo de acessos
insert into public.radar_permissoes (codigo, nome, grupo, ordem, descricao) values
  ('pecas', 'Peças', 'Patrimônio', 171, 'Pesquisar peças da Phenix, quantidades, onde estão, fotos e histórico'),
  ('pecas.movimentar', 'Peças - transferir e dar saída', 'Patrimônio', 172, 'Passar peças de um local ou pessoa para outro e registrar o uso'),
  ('pecas.editar', 'Peças - cadastrar e dar entrada', 'Patrimônio', 173, 'Cadastrar e editar peças, fotos e entrada de quantidade'),
  ('pecas.ajustes', 'Peças - ajustes', 'Patrimônio', 174, 'Corrigir quantidade por contagem, inativar e reativar peças e remover fotos')
on conflict (codigo) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem, descricao = excluded.descricao;

insert into public.radar_permissoes_perfil (tipo_perfil, codigo, permitido)
select t.tipo, p.codigo, t.tipo = 'admin' or (t.tipo = 'tecnico' and p.codigo <> 'pecas.ajustes')
from (values ('admin'), ('tecnico'), ('representante'), ('qualidade')) t(tipo)
cross join (values ('pecas'), ('pecas.movimentar'), ('pecas.editar'), ('pecas.ajustes')) p(codigo)
on conflict (tipo_perfil, codigo) do nothing;

-- ------------------------------------------------------------------ tabelas
create table if not exists public.pecas (
  id bigint generated always as identity primary key,
  codigo text check (char_length(codigo) <= 30),               -- vazio = o Radar numera (PC-0001)
  descricao text not null check (char_length(trim(descricao)) between 3 and 120),
  fabricante text check (char_length(fabricante) <= 80),
  referencia text check (char_length(referencia) <= 80),       -- código do fabricante / medida
  unidade text not null default 'UN' check (unidade in ('UN', 'PC', 'PAR', 'JG', 'CX', 'PCT')),
  estoque_minimo integer not null default 0 check (estoque_minimo between 0 and 1000000),
  observacoes text check (char_length(observacoes) <= 4000),
  ativo boolean not null default true,
  inativada_em timestamptz, inativada_motivo text, inativada_por_nome text,
  criado_por uuid, criado_por_nome text, criado_em timestamptz not null default now(),
  atualizado_por uuid, atualizado_por_nome text, atualizado_em timestamptz not null default now()
);
create unique index if not exists pecas_codigo_uk on public.pecas (equipamentos_norm_codigo(codigo));
create unique index if not exists pecas_nome_uk on public.pecas
  (equipamentos_norm_nome(descricao), equipamentos_norm_nome(fabricante), equipamentos_norm_nome(referencia));

-- quantos há em cada lugar agora (linha some quando zera)
create table if not exists public.pecas_saldos (
  id bigint generated always as identity primary key,
  peca_id bigint not null references public.pecas (id),
  local_id bigint references public.equipamentos_locais (id),
  pessoa_id uuid,
  quantidade integer not null check (quantidade > 0),
  atualizado_em timestamptz not null default now(),
  informado_por_nome text,
  constraint pecas_saldos_onde check ((local_id is null) <> (pessoa_id is null))
);
create unique index if not exists pecas_saldos_local_uk on public.pecas_saldos (peca_id, local_id) where local_id is not null;
create unique index if not exists pecas_saldos_pessoa_uk on public.pecas_saldos (peca_id, pessoa_id) where pessoa_id is not null;

create table if not exists public.pecas_movimentos (
  id bigint generated always as identity primary key,
  peca_id bigint not null references public.pecas (id),
  tipo text not null check (tipo in ('CADASTRO', 'ENTRADA', 'TRANSFERENCIA', 'SAIDA', 'AJUSTE', 'ALTERACAO', 'INATIVACAO', 'REATIVACAO')),
  quantidade integer,      -- AJUSTE: diferença (+/-)
  de text,                 -- nomes como eram na hora
  para text,
  detalhe text,
  observacao text check (char_length(observacao) <= 500),
  informado_por uuid, informado_por_nome text,
  registrado_por uuid, registrado_por_nome text,
  registrado_em timestamptz not null default now()
);
create index if not exists pecas_movimentos_peca_idx on public.pecas_movimentos (peca_id, id desc);
create index if not exists pecas_movimentos_data_idx on public.pecas_movimentos (registrado_em);

create table if not exists public.pecas_fotos (
  id bigint generated always as identity primary key,
  peca_id bigint not null references public.pecas (id),
  drive_file_id text not null,
  largura integer, altura integer, tamanho_bytes integer,
  criado_por uuid, criado_por_nome text, criado_em timestamptz not null default now(),
  removida_em timestamptz, removida_por uuid, removida_por_nome text
);
create index if not exists pecas_fotos_peca_idx on public.pecas_fotos (peca_id);

-- ------------------------------------------------------------------ leitura (RLS)
do $$
declare t text;
begin
  foreach t in array array['pecas', 'pecas_saldos', 'pecas_movimentos', 'pecas_fotos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "pecas ler" on public.%I', t);
    execute format('create policy "pecas ler" on public.%I for select to authenticated using ((select radar_pode(''pecas'')))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;
-- os locais servem às duas telas
drop policy if exists "equipamentos ler" on public.equipamentos_locais;
create policy "equipamentos ler" on public.equipamentos_locais for select to authenticated
  using ((select radar_pode('equipamentos')) or (select radar_pode('pecas')));

-- ------------------------------------------------------------------ funções
create or replace function public.pecas_exigir(p_codigo text)
returns text language plpgsql stable security definer set search_path = public as $$
begin
  if not radar_pode(p_codigo) then raise exception 'Seu acesso não permite esta ação em Peças.'; end if;
  return (select p.nome from perfis p where p.user_id = auth.uid() limit 1);
end;
$$;

create or replace function public.pecas_pessoas()
returns table (user_id uuid, nome text, ativo boolean) language sql stable security definer set search_path = public as $$
  select p.user_id, p.nome::text, coalesce(p.ativo, false)
    from perfis p
   where radar_pode('pecas') and p.user_id is not null
     and (p.ativo or exists (select 1 from pecas_saldos s where s.pessoa_id = p.user_id))
   order by 2
$$;

-- Nome do lugar de um {local_id | pessoa_id}. p_ativo: o destino precisa estar ativo (a origem não: tirar de
-- quem foi desativado é justamente o que se quer).
create or replace function public.pecas_nome_onde(p_onde jsonb, p_ativo boolean)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  v_local bigint := nullif(p_onde->>'local_id', '')::bigint;
  v_pessoa uuid := nullif(p_onde->>'pessoa_id', '')::uuid;
  v text;
begin
  if (v_local is null) = (v_pessoa is null) then raise exception 'Escolha o local ou a pessoa.'; end if;
  if v_local is not null then
    select l.nome into v from equipamentos_locais l where l.id = v_local and (l.ativo or not p_ativo);
  else
    select p.nome into v from perfis p where p.user_id = v_pessoa and (p.ativo or not p_ativo) limit 1;
  end if;
  if v is null then raise exception 'Este local ou pessoa não está mais ativo.'; end if;
  return v;
end;
$$;

-- Soma (ou tira, com p_qtd negativo) no saldo de um lugar; recusa deixar negativo.
create or replace function public.pecas_somar(p_peca bigint, p_onde jsonb, p_qtd integer, p_inf_nome text)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_local bigint := nullif(p_onde->>'local_id', '')::bigint;
  v_pessoa uuid := nullif(p_onde->>'pessoa_id', '')::uuid;
  v_s pecas_saldos;
  v_novo integer;
begin
  select * into v_s from pecas_saldos where peca_id = p_peca
     and local_id is not distinct from v_local and pessoa_id is not distinct from v_pessoa for update;
  v_novo := coalesce(v_s.quantidade, 0) + p_qtd;
  if v_novo < 0 then
    raise exception 'Só há % neste lugar.', coalesce(v_s.quantidade, 0);
  elsif v_novo = 0 then
    delete from pecas_saldos where id = v_s.id;
  elsif v_s.id is null then
    insert into pecas_saldos (peca_id, local_id, pessoa_id, quantidade, informado_por_nome) values (p_peca, v_local, v_pessoa, v_novo, p_inf_nome);
  else
    update pecas_saldos set quantidade = v_novo, atualizado_em = now(), informado_por_nome = p_inf_nome where id = v_s.id;
  end if;
  return v_novo;
end;
$$;

-- Movimenta. p: {peca_id, tipo, quantidade, de:{local_id|pessoa_id}, para:{...}, informado_por, observacao}
--   ENTRADA (pecas.editar): só para. TRANSFERENCIA (pecas.movimentar): de e para. SAIDA (pecas.movimentar): só de; observação obrigatória (onde foi usada).
create or replace function public.pecas_movimentar(p jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_tipo text := p->>'tipo';
  v_eu text := pecas_exigir(case when v_tipo = 'ENTRADA' then 'pecas.editar' else 'pecas.movimentar' end);
  v_peca bigint := nullif(p->>'peca_id', '')::bigint;
  v_qtd integer := nullif(p->>'quantidade', '')::integer;
  v_inf uuid := coalesce(nullif(p->>'informado_por', '')::uuid, auth.uid());
  v_inf_nome text := equipamentos_nome_informante(v_inf);
  v_obs text := nullif(trim(p->>'observacao'), '');
  v_de text; v_para text;
  v_mov bigint;
begin
  if v_tipo not in ('ENTRADA', 'TRANSFERENCIA', 'SAIDA') then raise exception 'Movimento inválido.'; end if;
  perform 1 from pecas where id = v_peca and ativo for update;
  if not found then raise exception 'Peça não encontrada ou inativa.'; end if;
  if v_qtd is null or v_qtd <= 0 or v_qtd > 1000000 then raise exception 'Informe a quantidade.'; end if;
  if v_tipo = 'SAIDA' and char_length(coalesce(v_obs, '')) < 3 then raise exception 'Informe onde a peça foi usada ou o motivo da saída.'; end if;
  if v_tipo <> 'ENTRADA' then
    v_de := pecas_nome_onde(p->'de', false);
    perform pecas_somar(v_peca, p->'de', -v_qtd, v_inf_nome);
  end if;
  if v_tipo <> 'SAIDA' then
    v_para := pecas_nome_onde(p->'para', true);
    if v_tipo = 'TRANSFERENCIA' and coalesce(p->'de'->>'local_id', '') = coalesce(p->'para'->>'local_id', '')
       and coalesce(p->'de'->>'pessoa_id', '') = coalesce(p->'para'->>'pessoa_id', '') then raise exception 'Escolha um destino diferente da origem.'; end if;
    perform pecas_somar(v_peca, p->'para', v_qtd, v_inf_nome);
  end if;
  insert into pecas_movimentos (peca_id, tipo, quantidade, de, para, observacao, informado_por, informado_por_nome, registrado_por, registrado_por_nome)
  values (v_peca, v_tipo, v_qtd, v_de, v_para, left(v_obs, 500), v_inf, v_inf_nome, auth.uid(), v_eu)
  returning id into v_mov;
  return v_mov;
end;
$$;

-- Contagem (pecas.ajustes): a quantidade do lugar passa a ser p_quantidade; o histórico guarda a diferença e o motivo.
create or replace function public.pecas_ajustar(p_peca bigint, p_onde jsonb, p_quantidade integer, p_motivo text)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_eu text := pecas_exigir('pecas.ajustes');
  v_motivo text := left(trim(coalesce(p_motivo, '')), 500);
  v_lugar text := pecas_nome_onde(p_onde, false);
  v_antes integer;
  v_mov bigint;
begin
  if char_length(v_motivo) < 3 then raise exception 'Informe o motivo.'; end if;
  if p_quantidade is null or p_quantidade < 0 or p_quantidade > 1000000 then raise exception 'Informe a quantidade contada.'; end if;
  perform 1 from pecas where id = p_peca and ativo for update;
  if not found then raise exception 'Peça não encontrada ou inativa.'; end if;
  select quantidade into v_antes from pecas_saldos where peca_id = p_peca
     and local_id is not distinct from nullif(p_onde->>'local_id', '')::bigint and pessoa_id is not distinct from nullif(p_onde->>'pessoa_id', '')::uuid;
  v_antes := coalesce(v_antes, 0);
  if v_antes = p_quantidade then raise exception 'A quantidade já é %.', p_quantidade; end if;
  if v_antes = 0 then perform pecas_nome_onde(p_onde, true); end if;   -- lugar novo precisa estar ativo
  perform pecas_somar(p_peca, p_onde, p_quantidade - v_antes, v_eu);
  insert into pecas_movimentos (peca_id, tipo, quantidade, para, detalhe, registrado_por, registrado_por_nome)
  values (p_peca, 'AJUSTE', p_quantidade - v_antes, v_lugar, format('Contagem em %s: %s → %s. %s', v_lugar, v_antes, p_quantidade, v_motivo), auth.uid(), v_eu)
  returning id into v_mov;
  return v_mov;
end;
$$;

-- Cadastro e edição. p_peca: {id?, codigo, descricao, fabricante, referencia, unidade, estoque_minimo, observacoes}.
-- p_entrada (só no cadastro, opcional): {quantidade, local_id|pessoa_id, informado_por, observacao}.
create or replace function public.pecas_salvar(p_peca jsonb, p_entrada jsonb default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_eu text := pecas_exigir('pecas.editar');
  v_id bigint := nullif(p_peca->>'id', '')::bigint;
  v_antes pecas;
  v_cod text := nullif(upper(trim(p_peca->>'codigo')), '');
  v_det text;
  v_regra text;
begin
  if v_id is null then
    insert into pecas (codigo, descricao, fabricante, referencia, unidade, estoque_minimo, observacoes, criado_por, criado_por_nome, atualizado_por, atualizado_por_nome)
    values (v_cod, trim(p_peca->>'descricao'), nullif(trim(p_peca->>'fabricante'), ''), nullif(trim(p_peca->>'referencia'), ''),
            coalesce(nullif(p_peca->>'unidade', ''), 'UN'), coalesce(nullif(p_peca->>'estoque_minimo', '')::integer, 0),
            nullif(trim(p_peca->>'observacoes'), ''), auth.uid(), v_eu, auth.uid(), v_eu)
    returning id into v_id;
    if v_cod is null then
      update pecas set codigo = 'PC-' || lpad(v_id::text, greatest(4, length(v_id::text)), '0') where id = v_id;
    end if;
    insert into pecas_movimentos (peca_id, tipo, registrado_por, registrado_por_nome) values (v_id, 'CADASTRO', auth.uid(), v_eu);
    if coalesce(nullif(p_entrada->>'quantidade', '')::integer, 0) > 0 then
      perform pecas_movimentar(p_entrada || jsonb_build_object('peca_id', v_id, 'tipo', 'ENTRADA',
        'para', jsonb_build_object('local_id', p_entrada->'local_id', 'pessoa_id', p_entrada->'pessoa_id')));
    end if;
  else
    select * into v_antes from pecas where id = v_id for update;
    if not found then raise exception 'Peça não encontrada.'; end if;
    if not v_antes.ativo then raise exception 'Peça inativa: reative antes de editar.'; end if;
    if v_cod is null then raise exception 'Informe o código.'; end if;
    update pecas set codigo = v_cod, descricao = trim(p_peca->>'descricao'), fabricante = nullif(trim(p_peca->>'fabricante'), ''),
           referencia = nullif(trim(p_peca->>'referencia'), ''), unidade = coalesce(nullif(p_peca->>'unidade', ''), 'UN'),
           estoque_minimo = coalesce(nullif(p_peca->>'estoque_minimo', '')::integer, 0), observacoes = nullif(trim(p_peca->>'observacoes'), ''),
           atualizado_por = auth.uid(), atualizado_por_nome = v_eu, atualizado_em = now()
     where id = v_id;
    v_det := concat_ws(' · ',
      case when v_antes.codigo is distinct from v_cod then 'Código: ' || coalesce(v_antes.codigo, 'vazio') || ' → ' || v_cod end,
      case when v_antes.descricao is distinct from trim(p_peca->>'descricao') then 'Nome: ' || v_antes.descricao || ' → ' || trim(p_peca->>'descricao') end,
      case when v_antes.estoque_minimo is distinct from coalesce(nullif(p_peca->>'estoque_minimo', '')::integer, 0)
           then 'Mínimo: ' || v_antes.estoque_minimo || ' → ' || coalesce(nullif(p_peca->>'estoque_minimo', '')::integer, 0) end);
    if v_det <> '' then
      insert into pecas_movimentos (peca_id, tipo, detalhe, registrado_por, registrado_por_nome) values (v_id, 'ALTERACAO', v_det, auth.uid(), v_eu);
    end if;
  end if;
  return v_id;
exception
  when unique_violation then
    get stacked diagnostics v_regra = constraint_name;
    raise exception '%', case v_regra
      when 'pecas_codigo_uk' then 'Este código já está em outra peça.'
      when 'pecas_nome_uk' then 'Já existe uma peça com este nome, fabricante e referência. Use a existente e dê entrada na quantidade.'
      else 'Registro repetido.' end;
  when check_violation or not_null_violation then
    raise exception 'Confira o nome (3 a 120 letras), a unidade, o mínimo e o tamanho dos campos.';
end;
$$;

-- Inativar só com quantidade zero (quem tem peça na mão precisa dar saída ou ajuste antes).
create or replace function public.pecas_inativar(p_peca bigint, p_inativar boolean, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_eu text := pecas_exigir('pecas.ajustes');
  v_motivo text := left(trim(coalesce(p_motivo, '')), 500);
  v_ativo boolean;
begin
  if char_length(v_motivo) < 3 then raise exception 'Informe o motivo.'; end if;
  select ativo into v_ativo from pecas where id = p_peca for update;
  if not found then raise exception 'Peça não encontrada.'; end if;
  if v_ativo <> p_inativar then
    raise exception '%', case when p_inativar then 'Esta peça já está inativa.' else 'Esta peça já está ativa.' end;
  end if;
  if p_inativar and exists (select 1 from pecas_saldos where peca_id = p_peca) then
    raise exception 'Ainda há quantidade desta peça. Dê saída ou ajuste para zero antes de inativar.';
  end if;
  update pecas set ativo = not p_inativar, inativada_em = case when p_inativar then now() end,
         inativada_motivo = case when p_inativar then v_motivo end, inativada_por_nome = case when p_inativar then v_eu end,
         atualizado_por = auth.uid(), atualizado_por_nome = v_eu, atualizado_em = now()
   where id = p_peca;
  insert into pecas_movimentos (peca_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (p_peca, case when p_inativar then 'INATIVACAO' else 'REATIVACAO' end, v_motivo, auth.uid(), v_eu);
end;
$$;

create or replace function public.pecas_remover_foto(p_foto bigint)
returns void language plpgsql security definer set search_path = public as $$
declare v_eu text := pecas_exigir('pecas.ajustes');
begin
  update pecas_fotos set removida_em = now(), removida_por = auth.uid(), removida_por_nome = v_eu where id = p_foto and removida_em is null;
  if not found then raise exception 'Foto não encontrada.'; end if;
end;
$$;

-- Local com peças também não é desativado (os locais são os mesmos de Equipamentos).
create or replace function public.equipamentos_salvar_local(p_local jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_eu text := equipamentos_exigir('equipamentos.ajustes');
  v_id bigint := nullif(p_local->>'id', '')::bigint;
  v_nome text := trim(regexp_replace(coalesce(p_local->>'nome', ''), '\s+', ' ', 'g'));
  v_ativo boolean := coalesce((p_local->>'ativo')::boolean, true);
begin
  if v_id is null then
    insert into equipamentos_locais (nome, ordem) values (v_nome, (select coalesce(max(ordem), 0) + 10 from equipamentos_locais)) returning id into v_id;
  else
    perform 1 from equipamentos_locais where id = v_id for update;
    if not found then raise exception 'Local não encontrado.'; end if;
    if not v_ativo and exists (select 1 from equipamentos_unidades where local_id = v_id and estado <> 'BAIXADO') then
      raise exception 'Ainda há máquinas neste local. Informe outro local para elas antes de desativar.';
    end if;
    if not v_ativo and exists (select 1 from pecas_saldos where local_id = v_id) then
      raise exception 'Ainda há peças neste local. Transfira as peças antes de desativar.';
    end if;
    update equipamentos_locais set nome = v_nome, ativo = v_ativo where id = v_id;
  end if;
  return v_id;
exception
  when unique_violation then raise exception 'Já existe um local com este nome.';
  when check_violation then raise exception 'O nome do local precisa ter de 2 a 60 letras.';
end;
$$;

revoke all on function public.pecas_exigir(text), public.pecas_pessoas(), public.pecas_nome_onde(jsonb, boolean),
  public.pecas_somar(bigint, jsonb, integer, text), public.pecas_movimentar(jsonb), public.pecas_ajustar(bigint, jsonb, integer, text),
  public.pecas_salvar(jsonb, jsonb), public.pecas_inativar(bigint, boolean, text), public.pecas_remover_foto(bigint) from public, anon, authenticated;
grant execute on function public.pecas_pessoas(), public.pecas_movimentar(jsonb), public.pecas_ajustar(bigint, jsonb, integer, text),
  public.pecas_salvar(jsonb, jsonb), public.pecas_inativar(bigint, boolean, text), public.pecas_remover_foto(bigint) to authenticated;
