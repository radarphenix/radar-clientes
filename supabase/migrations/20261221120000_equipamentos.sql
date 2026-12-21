-- Patrimônio -> Equipamentos: máquinas e equipamentos DA PHENIX, com número de série, fotos e "onde está".
-- Só no Radar (decisão do usuário, 21/12/2026): sem sync e sem tabela no CIGAM, que serviu só de modelo
-- (ESMATERIAL = o que é; ESNSERIE = qual unidade). Não confundir com cadastro_maquinas (máquinas dos clientes).
-- Sem grupo/subgrupo: a tela sugere nomes parecidos ao cadastrar, porque a mesma máquina se repete e só muda a série.
--
-- Gravação SÓ pelas funções equipamentos_* (as tabelas não têm política de insert/update/delete): assim nenhuma
-- mudança de lugar fica sem histórico e o histórico não pode ser alterado. Contrato: EQUIPAMENTOS.md.
-- Idempotente.

-- ------------------------------------------------------------------ catálogo de acessos
insert into public.radar_permissoes (codigo, nome, grupo, ordem, descricao) values
  ('equipamentos', 'Equipamentos', 'Patrimônio', 161, 'Pesquisar máquinas e equipamentos da Phenix, onde estão, fotos e histórico'),
  ('equipamentos.informar', 'Equipamentos - informar local', 'Patrimônio', 162, 'Dizer onde a máquina está e quem informou'),
  ('equipamentos.editar', 'Equipamentos - cadastrar', 'Patrimônio', 163, 'Cadastrar e editar máquinas, números de série e fotos'),
  ('equipamentos.ajustes', 'Equipamentos - ajustes', 'Patrimônio', 164, 'Remover fotos (e, na próxima etapa, locais e baixa)')
on conflict (codigo) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem, descricao = excluded.descricao;

insert into public.radar_permissoes_perfil (tipo_perfil, codigo, permitido)
select t.tipo, p.codigo, t.tipo = 'admin' or (t.tipo = 'tecnico' and p.codigo <> 'equipamentos.ajustes')
from (values ('admin'), ('tecnico'), ('representante'), ('qualidade')) t(tipo)
cross join (values ('equipamentos'), ('equipamentos.informar'), ('equipamentos.editar'), ('equipamentos.ajustes')) p(codigo)
on conflict (tipo_perfil, codigo) do nothing;

-- ------------------------------------------------------------------ comparação de textos
-- Série/plaqueta: "ab 12" = "AB12". Nome: sem acento, sem pontuação e sem espaço sobrando.
create or replace function public.equipamentos_norm_codigo(p text)
returns text language sql immutable set search_path = public as $$
  select nullif(upper(regexp_replace(coalesce(p, ''), '\s', '', 'g')), '')
$$;
create or replace function public.equipamentos_norm_nome(p text)
returns text language sql immutable set search_path = public as $$
  select trim(regexp_replace(translate(lower(coalesce(p, '')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '[^a-z0-9]+', ' ', 'g'))
$$;

-- ------------------------------------------------------------------ tabelas
create table if not exists public.equipamentos_locais (
  id bigint generated always as identity primary key,
  nome text not null check (char_length(trim(nome)) between 2 and 60),
  ordem integer not null default 0,
  ativo boolean not null default true
);
create unique index if not exists equipamentos_locais_nome_uk on public.equipamentos_locais (equipamentos_norm_nome(nome));
insert into public.equipamentos_locais (nome, ordem) values ('Almoxarifado', 10), ('Produção', 20) on conflict do nothing;

create table if not exists public.equipamentos (
  id bigint generated always as identity primary key,
  descricao text not null check (char_length(trim(descricao)) between 3 and 120),
  fabricante text check (char_length(fabricante) <= 80),
  modelo text check (char_length(modelo) <= 80),
  controla_serie boolean not null default true,
  observacoes text check (char_length(observacoes) <= 4000),
  criado_por uuid, criado_por_nome text, criado_em timestamptz not null default now(),
  atualizado_por uuid, atualizado_por_nome text, atualizado_em timestamptz not null default now()
);
-- a mesma máquina é cadastrada uma vez só; as repetições são unidades (números de série)
create unique index if not exists equipamentos_nome_uk on public.equipamentos
  (equipamentos_norm_nome(descricao), equipamentos_norm_nome(fabricante), equipamentos_norm_nome(modelo));

create table if not exists public.equipamentos_unidades (
  id bigint generated always as identity primary key,
  equipamento_id bigint not null references public.equipamentos (id),
  numero_serie text check (char_length(numero_serie) <= 50),   -- mesmo tamanho do CIGAM (ESNSERIE)
  plaqueta text check (char_length(plaqueta) <= 30),
  estado text not null default 'EM_USO' check (estado in ('EM_USO', 'MANUTENCAO')),
  data_compra date,
  nota_fiscal text check (char_length(nota_fiscal) <= 30),
  garantia_ate date,
  observacoes text check (char_length(observacoes) <= 4000),
  -- onde está agora: um local OU uma pessoa (cópia do último movimento)
  local_id bigint references public.equipamentos_locais (id),
  pessoa_id uuid,
  local_em timestamptz not null default now(),
  informado_por uuid,
  informado_por_nome text,
  criado_por uuid, criado_por_nome text, criado_em timestamptz not null default now(),
  atualizado_por uuid, atualizado_por_nome text, atualizado_em timestamptz not null default now(),
  constraint equipamentos_unidades_onde check ((local_id is null) <> (pessoa_id is null))
);
create unique index if not exists equipamentos_unidades_serie_uk on public.equipamentos_unidades (equipamento_id, equipamentos_norm_codigo(numero_serie));
create unique index if not exists equipamentos_unidades_plaqueta_uk on public.equipamentos_unidades (equipamentos_norm_codigo(plaqueta));

create table if not exists public.equipamentos_movimentos (
  id bigint generated always as identity primary key,
  unidade_id bigint not null references public.equipamentos_unidades (id),
  tipo text not null check (tipo in ('CADASTRO', 'MUDANCA', 'CONFIRMACAO', 'ALTERACAO')),
  de text,                 -- nomes como eram na hora: renomear local ou pessoa não reescreve o passado
  para text,
  detalhe text,
  observacao text check (char_length(observacao) <= 500),
  informado_por uuid, informado_por_nome text,
  registrado_por uuid, registrado_por_nome text,
  registrado_em timestamptz not null default now()
);
create index if not exists equipamentos_movimentos_unidade_idx on public.equipamentos_movimentos (unidade_id, id desc);

create table if not exists public.equipamentos_fotos (
  id bigint generated always as identity primary key,
  equipamento_id bigint not null references public.equipamentos (id),
  unidade_id bigint references public.equipamentos_unidades (id),        -- nulo = foto padrão do equipamento
  movimento_id bigint references public.equipamentos_movimentos (id),
  tipo text not null default 'GERAL' check (tipo in ('GERAL', 'PLAQUETA', 'ACESSORIO', 'DOCUMENTO', 'DANO')),
  legenda text not null default '' check (char_length(legenda) <= 200),
  drive_file_id text not null,
  largura integer, altura integer, tamanho_bytes integer,
  criado_por uuid, criado_por_nome text, criado_em timestamptz not null default now(),
  removida_em timestamptz, removida_por uuid, removida_por_nome text
);
create index if not exists equipamentos_fotos_equipamento_idx on public.equipamentos_fotos (equipamento_id, unidade_id);

-- ------------------------------------------------------------------ leitura (RLS) - gravação só pelas funções
do $$
declare t text;
begin
  foreach t in array array['equipamentos_locais', 'equipamentos', 'equipamentos_unidades', 'equipamentos_movimentos', 'equipamentos_fotos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "equipamentos ler" on public.%I', t);
    execute format('create policy "equipamentos ler" on public.%I for select to authenticated using ((select radar_pode(''equipamentos'')))', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ funções
-- Pessoas que podem estar com uma máquina: usuários ativos do Radar (técnico não lê a tabela perfis, por isso
-- só id e nome saem daqui) e quem foi desativado mas ainda está com alguma (ativo = false, vira pendência na tela).
create or replace function public.equipamentos_pessoas()
returns table (user_id uuid, nome text, ativo boolean) language sql stable security definer set search_path = public as $$
  select p.user_id, p.nome::text, coalesce(p.ativo, false)
    from perfis p
   where radar_pode('equipamentos') and p.user_id is not null
     and (p.ativo or exists (select 1 from equipamentos_unidades u where u.pessoa_id = p.user_id))
   order by 2
$$;

create or replace function public.equipamentos_exigir(p_codigo text)
returns text language plpgsql stable security definer set search_path = public as $$
begin
  if not radar_pode(p_codigo) then raise exception 'Seu acesso não permite esta ação em Equipamentos.'; end if;
  return (select p.nome from perfis p where p.user_id = auth.uid() limit 1);
end;
$$;

-- Nome do lugar; recusa local inativo, pessoa inativa e "os dois ou nenhum".
create or replace function public.equipamentos_nome_onde(p_local bigint, p_pessoa uuid)
returns text language plpgsql stable security definer set search_path = public as $$
declare v text;
begin
  if (p_local is null) = (p_pessoa is null) then raise exception 'Escolha onde a máquina está.'; end if;
  if p_local is not null then
    select l.nome into v from equipamentos_locais l where l.id = p_local and l.ativo;
  else
    select p.nome into v from perfis p where p.user_id = p_pessoa and p.ativo limit 1;
  end if;
  if v is null then raise exception 'Este local ou pessoa não está mais ativo.'; end if;
  return v;
end;
$$;

create or replace function public.equipamentos_nome_informante(p_pessoa uuid)
returns text language plpgsql stable security definer set search_path = public as $$
declare v text;
begin
  select p.nome into v from perfis p where p.user_id = p_pessoa and p.ativo limit 1;
  if v is null then raise exception 'Escolha quem informou o local.'; end if;
  return v;
end;
$$;

-- Diz onde a unidade está. Mesmo lugar = confirmação (renova a data). p_onde: {local_id | pessoa_id, informado_por, observacao}
create or replace function public.equipamentos_informar_local(p_unidade bigint, p_onde jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_eu text := equipamentos_exigir('equipamentos.informar');
  v_local bigint := nullif(p_onde->>'local_id', '')::bigint;
  v_pessoa uuid := nullif(p_onde->>'pessoa_id', '')::uuid;
  v_inf uuid := coalesce(nullif(p_onde->>'informado_por', '')::uuid, auth.uid());
  v_para text := equipamentos_nome_onde(v_local, v_pessoa);
  v_inf_nome text := equipamentos_nome_informante(v_inf);
  v_u equipamentos_unidades;
  v_de text;
  v_mov bigint;
begin
  select * into v_u from equipamentos_unidades where id = p_unidade for update;
  if not found then raise exception 'Máquina não encontrada.'; end if;
  v_de := coalesce((select nome from equipamentos_locais where id = v_u.local_id),
                   (select nome from perfis where user_id = v_u.pessoa_id limit 1));
  update equipamentos_unidades set local_id = v_local, pessoa_id = v_pessoa, local_em = now(),
         informado_por = v_inf, informado_por_nome = v_inf_nome where id = p_unidade;
  insert into equipamentos_movimentos (unidade_id, tipo, de, para, observacao, informado_por, informado_por_nome, registrado_por, registrado_por_nome)
  values (p_unidade,
          case when v_u.local_id is not distinct from v_local and v_u.pessoa_id is not distinct from v_pessoa then 'CONFIRMACAO' else 'MUDANCA' end,
          v_de, v_para, nullif(trim(p_onde->>'observacao'), ''), v_inf, v_inf_nome, auth.uid(), v_eu)
  returning id into v_mov;
  return v_mov;
end;
$$;

-- Cadastro e edição numa transação só.
--   p_equipamento: {id} usa um existente sem mexer nele; {id, descricao, ...} edita; {descricao, ...} cria.
--   p_unidade: nulo (só editar o equipamento), {id, ...} edita, {...} cria (aí p_onde é obrigatório).
create or replace function public.equipamentos_salvar(p_equipamento jsonb, p_unidade jsonb default null, p_onde jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_eu text := equipamentos_exigir('equipamentos.editar');
  v_eq bigint := nullif(p_equipamento->>'id', '')::bigint;
  v_e equipamentos;
  v_un bigint := nullif(p_unidade->>'id', '')::bigint;
  v_antes equipamentos_unidades;
  v_serie text := nullif(trim(p_unidade->>'numero_serie'), '');
  v_plaq text := nullif(trim(p_unidade->>'plaqueta'), '');
  v_estado text := coalesce(nullif(p_unidade->>'estado', ''), 'EM_USO');
  v_local bigint; v_pessoa uuid; v_inf uuid; v_inf_nome text; v_para text;
  v_mov bigint;
  v_det text;
  v_regra text;
begin
  if v_eq is null then
    insert into equipamentos (descricao, fabricante, modelo, controla_serie, observacoes, criado_por, criado_por_nome, atualizado_por, atualizado_por_nome)
    values (trim(p_equipamento->>'descricao'), nullif(trim(p_equipamento->>'fabricante'), ''), nullif(trim(p_equipamento->>'modelo'), ''),
            coalesce((p_equipamento->>'controla_serie')::boolean, true), nullif(trim(p_equipamento->>'observacoes'), ''),
            auth.uid(), v_eu, auth.uid(), v_eu)
    returning id into v_eq;
  elsif p_equipamento ? 'descricao' then
    if coalesce((p_equipamento->>'controla_serie')::boolean, true)
       and exists (select 1 from equipamentos_unidades where equipamento_id = v_eq and numero_serie is null and id is distinct from v_un) then
      raise exception 'Há unidades sem número de série. Preencha a série delas antes de marcar "controla número de série".';
    end if;
    update equipamentos set descricao = trim(p_equipamento->>'descricao'), fabricante = nullif(trim(p_equipamento->>'fabricante'), ''),
           modelo = nullif(trim(p_equipamento->>'modelo'), ''), controla_serie = coalesce((p_equipamento->>'controla_serie')::boolean, true),
           observacoes = nullif(trim(p_equipamento->>'observacoes'), ''),
           atualizado_por = auth.uid(), atualizado_por_nome = v_eu, atualizado_em = now()
     where id = v_eq;
  end if;
  select * into v_e from equipamentos where id = v_eq;
  if not found then raise exception 'Equipamento não encontrado.'; end if;
  if p_unidade is null then return jsonb_build_object('equipamento_id', v_eq); end if;

  if v_e.controla_serie and v_serie is null then raise exception 'Informe o número de série.'; end if;

  if v_un is null then
    v_local := nullif(p_onde->>'local_id', '')::bigint;
    v_pessoa := nullif(p_onde->>'pessoa_id', '')::uuid;
    v_inf := coalesce(nullif(p_onde->>'informado_por', '')::uuid, auth.uid());
    v_para := equipamentos_nome_onde(v_local, v_pessoa);
    v_inf_nome := equipamentos_nome_informante(v_inf);
    insert into equipamentos_unidades (equipamento_id, numero_serie, plaqueta, estado, data_compra, nota_fiscal, garantia_ate, observacoes,
                                       local_id, pessoa_id, informado_por, informado_por_nome, criado_por, criado_por_nome, atualizado_por, atualizado_por_nome)
    values (v_eq, v_serie, v_plaq, v_estado, nullif(p_unidade->>'data_compra', '')::date, nullif(trim(p_unidade->>'nota_fiscal'), ''),
            nullif(p_unidade->>'garantia_ate', '')::date, nullif(trim(p_unidade->>'observacoes'), ''),
            v_local, v_pessoa, v_inf, v_inf_nome, auth.uid(), v_eu, auth.uid(), v_eu)
    returning id into v_un;
    -- sem série e sem plaqueta não haveria como saber qual é qual: o Radar numera
    if v_serie is null and v_plaq is null then
      update equipamentos_unidades set plaqueta = 'PH-' || lpad(v_un::text, greatest(4, length(v_un::text)), '0') where id = v_un;
    end if;
    insert into equipamentos_movimentos (unidade_id, tipo, para, observacao, informado_por, informado_por_nome, registrado_por, registrado_por_nome)
    values (v_un, 'CADASTRO', v_para, nullif(trim(p_onde->>'observacao'), ''), v_inf, v_inf_nome, auth.uid(), v_eu)
    returning id into v_mov;
  else
    select * into v_antes from equipamentos_unidades where id = v_un and equipamento_id = v_eq for update;
    if not found then raise exception 'Máquina não encontrada.'; end if;
    if v_serie is null and v_plaq is null then raise exception 'Informe o número de série ou a plaqueta.'; end if;
    update equipamentos_unidades set numero_serie = v_serie, plaqueta = v_plaq, estado = v_estado,
           data_compra = nullif(p_unidade->>'data_compra', '')::date, nota_fiscal = nullif(trim(p_unidade->>'nota_fiscal'), ''),
           garantia_ate = nullif(p_unidade->>'garantia_ate', '')::date, observacoes = nullif(trim(p_unidade->>'observacoes'), ''),
           atualizado_por = auth.uid(), atualizado_por_nome = v_eu, atualizado_em = now()
     where id = v_un;
    v_det := concat_ws(' · ',
      case when v_antes.numero_serie is distinct from v_serie then 'Série: ' || coalesce(v_antes.numero_serie, 'vazia') || ' → ' || coalesce(v_serie, 'vazia') end,
      case when v_antes.plaqueta is distinct from v_plaq then 'Plaqueta: ' || coalesce(v_antes.plaqueta, 'vazia') || ' → ' || coalesce(v_plaq, 'vazia') end,
      case when v_antes.estado is distinct from v_estado then case v_estado when 'MANUTENCAO' then 'Entrou em manutenção' else 'Voltou da manutenção' end end);
    if v_det <> '' then
      insert into equipamentos_movimentos (unidade_id, tipo, detalhe, registrado_por, registrado_por_nome)
      values (v_un, 'ALTERACAO', v_det, auth.uid(), v_eu) returning id into v_mov;
    end if;
  end if;
  return jsonb_build_object('equipamento_id', v_eq, 'unidade_id', v_un, 'movimento_id', v_mov);
exception
  when unique_violation then
    get stacked diagnostics v_regra = constraint_name;
    raise exception '%', case v_regra
      when 'equipamentos_unidades_serie_uk' then 'Este número de série já está cadastrado para esta máquina.'
      when 'equipamentos_unidades_plaqueta_uk' then 'Esta plaqueta já está em outra máquina.'
      when 'equipamentos_nome_uk' then 'Já existe uma máquina com este nome, fabricante e modelo. Escolha ela na lista e informe só a série.'
      else 'Registro repetido.' end;
  when check_violation or not_null_violation then
    raise exception 'Confira o nome (3 a 120 letras) e o tamanho dos campos.';
end;
$$;

-- A foto sai da ficha, mas a linha e o arquivo no Drive ficam.
create or replace function public.equipamentos_remover_foto(p_foto bigint)
returns void language plpgsql security definer set search_path = public as $$
declare v_eu text := equipamentos_exigir('equipamentos.ajustes');
begin
  update equipamentos_fotos set removida_em = now(), removida_por = auth.uid(), removida_por_nome = v_eu
   where id = p_foto and removida_em is null;
  if not found then raise exception 'Foto não encontrada.'; end if;
end;
$$;

revoke all on function public.equipamentos_pessoas(), public.equipamentos_exigir(text), public.equipamentos_nome_onde(bigint, uuid),
  public.equipamentos_nome_informante(uuid), public.equipamentos_informar_local(bigint, jsonb),
  public.equipamentos_salvar(jsonb, jsonb, jsonb), public.equipamentos_remover_foto(bigint) from public, anon, authenticated;
grant execute on function public.equipamentos_pessoas(), public.equipamentos_informar_local(bigint, jsonb),
  public.equipamentos_salvar(jsonb, jsonb, jsonb), public.equipamentos_remover_foto(bigint) to authenticated;
