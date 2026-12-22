-- Peças com número de série (pedido do usuário, 22/12/2026). A peça pode "controlar número de série": cada série é
-- uma linha em pecas_series, com onde está e fotos próprias. A quantidade continua em pecas_saldos (= séries ativas
-- em cada lugar), então relatórios, mínimo e pesquisa seguem iguais. Peça sem série não muda.
--   Entrada: informa as séries novas (p.series = ['SN1', ...]).
--   Transferência e saída: escolhe as séries que saem (p.serie_ids = [id, ...]); a quantidade é a contagem.
--   Ajuste por contagem não vale para peça com série (corrige-se por entrada/saída de séries).
-- Idempotente. Contrato: PECAS.md.

alter table public.pecas add column if not exists controla_serie boolean not null default false;

create table if not exists public.pecas_series (
  id bigint generated always as identity primary key,
  peca_id bigint not null references public.pecas (id),
  numero_serie text not null check (char_length(trim(numero_serie)) between 1 and 50),
  local_id bigint references public.equipamentos_locais (id),
  pessoa_id uuid,
  ativa boolean not null default true,                       -- false = saiu (usada, descartada)
  saida_em timestamptz, saida_motivo text,
  informado_por_nome text,
  criado_por uuid, criado_por_nome text, criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint pecas_series_onde check (not ativa or ((local_id is null) <> (pessoa_id is null)))
);
create unique index if not exists pecas_series_uk on public.pecas_series (peca_id, equipamentos_norm_codigo(numero_serie));
create index if not exists pecas_series_peca_idx on public.pecas_series (peca_id) where ativa;

alter table public.pecas_fotos add column if not exists serie_id bigint references public.pecas_series (id);   -- nulo = foto da peça
alter table public.pecas_movimentos add column if not exists series text;                                      -- séries movimentadas (texto da época)

alter table public.pecas_series enable row level security;
drop policy if exists "pecas ler" on public.pecas_series;
create policy "pecas ler" on public.pecas_series for select to authenticated using ((select radar_pode('pecas')));
revoke all on public.pecas_series from anon, authenticated;
grant select on public.pecas_series to authenticated;

-- ------------------------------------------------------------------ movimentar (com e sem série)
create or replace function public.pecas_movimentar(p jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_tipo text := p->>'tipo';
  v_eu text := pecas_exigir(case when v_tipo = 'ENTRADA' then 'pecas.editar' else 'pecas.movimentar' end);
  v_peca bigint := nullif(p->>'peca_id', '')::bigint;
  v_serie_on boolean;
  v_qtd integer := nullif(p->>'quantidade', '')::integer;
  v_inf uuid := coalesce(nullif(p->>'informado_por', '')::uuid, auth.uid());
  v_inf_nome text := equipamentos_nome_informante(v_inf);
  v_obs text := nullif(trim(p->>'observacao'), '');
  v_de text; v_para text;
  v_series text;
  v_ids bigint[];
  v_n integer;
  v_mov bigint;
  v_regra text;
begin
  if v_tipo not in ('ENTRADA', 'TRANSFERENCIA', 'SAIDA') then raise exception 'Movimento inválido.'; end if;
  select controla_serie into v_serie_on from pecas where id = v_peca and ativo for update;
  if not found then raise exception 'Peça não encontrada ou inativa.'; end if;
  if v_tipo = 'SAIDA' and char_length(coalesce(v_obs, '')) < 3 then raise exception 'Informe onde a peça foi usada ou o motivo da saída.'; end if;
  if v_tipo <> 'ENTRADA' then v_de := pecas_nome_onde(p->'de', false); end if;
  if v_tipo <> 'SAIDA' then
    v_para := pecas_nome_onde(p->'para', true);
    if v_tipo = 'TRANSFERENCIA' and coalesce(p->'de'->>'local_id', '') = coalesce(p->'para'->>'local_id', '')
       and coalesce(p->'de'->>'pessoa_id', '') = coalesce(p->'para'->>'pessoa_id', '') then raise exception 'Escolha um destino diferente da origem.'; end if;
  end if;

  if v_serie_on then
    if v_tipo = 'ENTRADA' then
      select string_agg(trim(s), ', ' order by o), count(*) into v_series, v_qtd
        from jsonb_array_elements_text(coalesce(p->'series', '[]'::jsonb)) with ordinality x(s, o) where trim(s) <> '';
      if coalesce(v_qtd, 0) = 0 then raise exception 'Informe o número de série.'; end if;
      insert into pecas_series (peca_id, numero_serie, local_id, pessoa_id, informado_por_nome, criado_por, criado_por_nome)
      select v_peca, upper(trim(s)), nullif(p->'para'->>'local_id', '')::bigint, nullif(p->'para'->>'pessoa_id', '')::uuid, v_inf_nome, auth.uid(), v_eu
        from jsonb_array_elements_text(p->'series') s where trim(s) <> '';
    else
      select array_agg(distinct (x)::bigint) into v_ids from jsonb_array_elements_text(coalesce(p->'serie_ids', '[]'::jsonb)) x;
      v_qtd := coalesce(array_length(v_ids, 1), 0);
      if v_qtd = 0 then raise exception 'Escolha as séries.'; end if;
      select count(*), string_agg(numero_serie, ', ' order by numero_serie) into v_n, v_series
        from pecas_series where id = any(v_ids) and peca_id = v_peca and ativa
         and local_id is not distinct from nullif(p->'de'->>'local_id', '')::bigint
         and pessoa_id is not distinct from nullif(p->'de'->>'pessoa_id', '')::uuid;
      if v_n <> v_qtd then raise exception 'Alguma série escolhida não está mais em %. Atualize a tela.', v_de; end if;
      if v_tipo = 'TRANSFERENCIA' then
        update pecas_series set local_id = nullif(p->'para'->>'local_id', '')::bigint, pessoa_id = nullif(p->'para'->>'pessoa_id', '')::uuid,
               informado_por_nome = v_inf_nome, atualizado_em = now() where id = any(v_ids);
      else
        update pecas_series set ativa = false, local_id = null, pessoa_id = null, saida_em = now(), saida_motivo = left(v_obs, 500),
               informado_por_nome = v_inf_nome, atualizado_em = now() where id = any(v_ids);
      end if;
    end if;
  elsif v_qtd is null or v_qtd <= 0 or v_qtd > 1000000 then
    raise exception 'Informe a quantidade.';
  end if;

  if v_tipo <> 'ENTRADA' then perform pecas_somar(v_peca, p->'de', -v_qtd, v_inf_nome); end if;
  if v_tipo <> 'SAIDA' then perform pecas_somar(v_peca, p->'para', v_qtd, v_inf_nome); end if;
  insert into pecas_movimentos (peca_id, tipo, quantidade, de, para, series, observacao, informado_por, informado_por_nome, registrado_por, registrado_por_nome)
  values (v_peca, v_tipo, v_qtd, v_de, v_para, v_series, left(v_obs, 500), v_inf, v_inf_nome, auth.uid(), v_eu)
  returning id into v_mov;
  return v_mov;
exception
  when unique_violation then
    get stacked diagnostics v_regra = constraint_name;
    if v_regra = 'pecas_series_uk' then raise exception 'Uma das séries já está cadastrada nesta peça (ou repetida na lista).'; end if;
    raise;
end;
$$;

-- ------------------------------------------------------------------ ajuste: não vale para peça com série
create or replace function public.pecas_ajustar(p_peca bigint, p_onde jsonb, p_quantidade integer, p_motivo text)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_eu text := pecas_exigir('pecas.ajustes');
  v_motivo text := left(trim(coalesce(p_motivo, '')), 500);
  v_lugar text := pecas_nome_onde(p_onde, false);
  v_antes integer;
  v_serie_on boolean;
  v_mov bigint;
begin
  if char_length(v_motivo) < 3 then raise exception 'Informe o motivo.'; end if;
  if p_quantidade is null or p_quantidade < 0 or p_quantidade > 1000000 then raise exception 'Informe a quantidade contada.'; end if;
  select controla_serie into v_serie_on from pecas where id = p_peca and ativo for update;
  if not found then raise exception 'Peça não encontrada ou inativa.'; end if;
  if v_serie_on then raise exception 'Peça com número de série: corrija pela entrada ou saída das séries.'; end if;
  select quantidade into v_antes from pecas_saldos where peca_id = p_peca
     and local_id is not distinct from nullif(p_onde->>'local_id', '')::bigint and pessoa_id is not distinct from nullif(p_onde->>'pessoa_id', '')::uuid;
  v_antes := coalesce(v_antes, 0);
  if v_antes = p_quantidade then raise exception 'A quantidade já é %.', p_quantidade; end if;
  if v_antes = 0 then perform pecas_nome_onde(p_onde, true); end if;
  perform pecas_somar(p_peca, p_onde, p_quantidade - v_antes, v_eu);
  insert into pecas_movimentos (peca_id, tipo, quantidade, para, detalhe, registrado_por, registrado_por_nome)
  values (p_peca, 'AJUSTE', p_quantidade - v_antes, v_lugar, format('Contagem em %s: %s → %s. %s', v_lugar, v_antes, p_quantidade, v_motivo), auth.uid(), v_eu)
  returning id into v_mov;
  return v_mov;
end;
$$;

-- ------------------------------------------------------------------ cadastro e edição (+ controla_serie)
-- p_entrada no cadastro: {quantidade, local_id|pessoa_id, informado_por, observacao} ou, com série, {series: [...], ...}.
-- controla_serie só muda com a peça sem quantidade.
create or replace function public.pecas_salvar(p_peca jsonb, p_entrada jsonb default null)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_eu text := pecas_exigir('pecas.editar');
  v_id bigint := nullif(p_peca->>'id', '')::bigint;
  v_antes pecas;
  v_cod text := nullif(upper(trim(p_peca->>'codigo')), '');
  v_serie_on boolean := coalesce((p_peca->>'controla_serie')::boolean, false);
  v_det text;
  v_regra text;
begin
  if v_id is null then
    insert into pecas (codigo, descricao, fabricante, referencia, unidade, estoque_minimo, observacoes, controla_serie, criado_por, criado_por_nome, atualizado_por, atualizado_por_nome)
    values (v_cod, trim(p_peca->>'descricao'), nullif(trim(p_peca->>'fabricante'), ''), nullif(trim(p_peca->>'referencia'), ''),
            coalesce(nullif(p_peca->>'unidade', ''), 'UN'), coalesce(nullif(p_peca->>'estoque_minimo', '')::integer, 0),
            nullif(trim(p_peca->>'observacoes'), ''), v_serie_on, auth.uid(), v_eu, auth.uid(), v_eu)
    returning id into v_id;
    if v_cod is null then
      update pecas set codigo = 'PC-' || lpad(v_id::text, greatest(4, length(v_id::text)), '0') where id = v_id;
    end if;
    insert into pecas_movimentos (peca_id, tipo, registrado_por, registrado_por_nome) values (v_id, 'CADASTRO', auth.uid(), v_eu);
    if (v_serie_on and jsonb_array_length(coalesce(p_entrada->'series', '[]'::jsonb)) > 0)
       or (not v_serie_on and coalesce(nullif(p_entrada->>'quantidade', '')::integer, 0) > 0) then
      perform pecas_movimentar(p_entrada || jsonb_build_object('peca_id', v_id, 'tipo', 'ENTRADA',
        'para', jsonb_build_object('local_id', p_entrada->'local_id', 'pessoa_id', p_entrada->'pessoa_id')));
    end if;
  else
    select * into v_antes from pecas where id = v_id for update;
    if not found then raise exception 'Peça não encontrada.'; end if;
    if not v_antes.ativo then raise exception 'Peça inativa: reative antes de editar.'; end if;
    if v_cod is null then raise exception 'Informe o código.'; end if;
    if p_peca ? 'controla_serie' and v_serie_on <> v_antes.controla_serie and exists (select 1 from pecas_saldos where peca_id = v_id) then
      raise exception 'Para mudar "controla número de série", a peça precisa estar sem quantidade.';
    end if;
    update pecas set codigo = v_cod, descricao = trim(p_peca->>'descricao'), fabricante = nullif(trim(p_peca->>'fabricante'), ''),
           referencia = nullif(trim(p_peca->>'referencia'), ''), unidade = coalesce(nullif(p_peca->>'unidade', ''), 'UN'),
           estoque_minimo = coalesce(nullif(p_peca->>'estoque_minimo', '')::integer, 0), observacoes = nullif(trim(p_peca->>'observacoes'), ''),
           controla_serie = case when p_peca ? 'controla_serie' then v_serie_on else controla_serie end,
           atualizado_por = auth.uid(), atualizado_por_nome = v_eu, atualizado_em = now()
     where id = v_id;
    v_det := concat_ws(' · ',
      case when v_antes.codigo is distinct from v_cod then 'Código: ' || coalesce(v_antes.codigo, 'vazio') || ' → ' || v_cod end,
      case when v_antes.descricao is distinct from trim(p_peca->>'descricao') then 'Nome: ' || v_antes.descricao || ' → ' || trim(p_peca->>'descricao') end,
      case when v_antes.estoque_minimo is distinct from coalesce(nullif(p_peca->>'estoque_minimo', '')::integer, 0)
           then 'Mínimo: ' || v_antes.estoque_minimo || ' → ' || coalesce(nullif(p_peca->>'estoque_minimo', '')::integer, 0) end,
      case when p_peca ? 'controla_serie' and v_serie_on <> v_antes.controla_serie
           then case when v_serie_on then 'Passou a controlar número de série' else 'Deixou de controlar número de série' end end);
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

revoke all on function public.pecas_movimentar(jsonb), public.pecas_ajustar(bigint, jsonb, integer, text), public.pecas_salvar(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.pecas_movimentar(jsonb), public.pecas_ajustar(bigint, jsonb, integer, text), public.pecas_salvar(jsonb, jsonb) to authenticated;
