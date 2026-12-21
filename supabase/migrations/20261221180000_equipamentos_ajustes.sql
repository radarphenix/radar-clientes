-- Equipamentos, etapa 2: baixa e reativação de máquina, cadastro de locais. Contrato: EQUIPAMENTOS.md. Idempotente.

update public.radar_permissoes set descricao = 'Dar baixa e reativar máquinas, cadastrar locais e remover fotos' where codigo = 'equipamentos.ajustes';

alter table public.equipamentos_unidades drop constraint if exists equipamentos_unidades_estado_check;
alter table public.equipamentos_unidades add constraint equipamentos_unidades_estado_check check (estado in ('EM_USO', 'MANUTENCAO', 'BAIXADO'));
alter table public.equipamentos_unidades add column if not exists baixa_em timestamptz;
alter table public.equipamentos_unidades add column if not exists baixa_motivo text;
alter table public.equipamentos_unidades add column if not exists baixa_por_nome text;
alter table public.equipamentos_movimentos drop constraint if exists equipamentos_movimentos_tipo_check;
alter table public.equipamentos_movimentos add constraint equipamentos_movimentos_tipo_check
  check (tipo in ('CADASTRO', 'MUDANCA', 'CONFIRMACAO', 'ALTERACAO', 'BAIXA', 'REATIVACAO'));
create index if not exists equipamentos_movimentos_data_idx on public.equipamentos_movimentos (registrado_em);

-- Baixada fica parada: ninguém edita nem muda de lugar, e só as funções de baixa/reativação entram ou saem desse estado
-- (senão quem só cadastra daria baixa mandando estado = BAIXADO em equipamentos_salvar).
create or replace function public.equipamentos_trava_baixa()
returns trigger language plpgsql set search_path = public as $$
begin
  if (new.estado = 'BAIXADO' or (tg_op = 'UPDATE' and old.estado = 'BAIXADO'))
     and coalesce(current_setting('equipamentos.baixa', true), '') <> 'sim' then
    raise exception 'Máquina baixada: só um administrador pode dar baixa ou reativar.';
  end if;
  return new;
end;
$$;
drop trigger if exists equipamentos_trava_baixa on public.equipamentos_unidades;
create trigger equipamentos_trava_baixa before insert or update on public.equipamentos_unidades
  for each row execute function public.equipamentos_trava_baixa();

create or replace function public.equipamentos_baixar(p_unidade bigint, p_baixar boolean, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_eu text := equipamentos_exigir('equipamentos.ajustes');
  v_motivo text := left(trim(coalesce(p_motivo, '')), 500);
  v_estado text;
begin
  if char_length(v_motivo) < 3 then raise exception 'Informe o motivo.'; end if;
  select estado into v_estado from equipamentos_unidades where id = p_unidade for update;
  if not found then raise exception 'Máquina não encontrada.'; end if;
  if (v_estado = 'BAIXADO') = p_baixar then
    raise exception '%', case when p_baixar then 'Esta máquina já está baixada.' else 'Esta máquina não está baixada.' end;
  end if;
  perform set_config('equipamentos.baixa', 'sim', true);
  update equipamentos_unidades
     set estado = case when p_baixar then 'BAIXADO' else 'EM_USO' end,
         baixa_em = case when p_baixar then now() end, baixa_motivo = case when p_baixar then v_motivo end,
         baixa_por_nome = case when p_baixar then v_eu end,
         atualizado_por = auth.uid(), atualizado_por_nome = v_eu, atualizado_em = now()
   where id = p_unidade;
  perform set_config('equipamentos.baixa', '', true);
  insert into equipamentos_movimentos (unidade_id, tipo, detalhe, registrado_por, registrado_por_nome)
  values (p_unidade, case when p_baixar then 'BAIXA' else 'REATIVACAO' end, v_motivo, auth.uid(), v_eu);
end;
$$;

-- p_local: {nome} cria; {id, nome, ativo} altera. Local com máquina não é desativado.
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
    update equipamentos_locais set nome = v_nome, ativo = v_ativo where id = v_id;
  end if;
  return v_id;
exception
  when unique_violation then raise exception 'Já existe um local com este nome.';
  when check_violation then raise exception 'O nome do local precisa ter de 2 a 60 letras.';
end;
$$;

revoke all on function public.equipamentos_trava_baixa(), public.equipamentos_baixar(bigint, boolean, text),
  public.equipamentos_salvar_local(jsonb) from public, anon, authenticated;
grant execute on function public.equipamentos_baixar(bigint, boolean, text), public.equipamentos_salvar_local(jsonb) to authenticated;
