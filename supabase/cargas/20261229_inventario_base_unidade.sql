-- Bases de feltro lançadas no Radar com a área na quantidade (unidade UN): passa para 1 UN no item e na contagem. Pedido do usuário 29/12/2026.
-- Rodar depois da migration 20261229140000. Idempotente (só pega quantidade diferente de 1). A contagem volta para a fila do sync.
-- No Oracle: MWInventario 011, ANTES do próximo sync (7 dessas peças já estão lá com a área).
do $carga$
declare r record; n int := 0;
begin
  if not exists (select 1 from inv_inventarios where id = 1 and situacao = 'ABERTO') then raise exception 'Inventário 1 não está aberto.'; end if;
  for r in select id, quantidade from inv_itens
            where inventario_id = 1 and ativo and inv_base_un(categoria, cd_material, unidade) and quantidade is distinct from 1 for update loop
    update inv_itens set quantidade = 1, alterado_em = now() where id = r.id;
    update inv_contagens set quantidade = 1, sincronizado_em = null where item_id = r.id and achou and quantidade is distinct from 1;
    insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por_nome)
    values (r.id, 'EDICAO', 'Quantidade: ' || coalesce(r.quantidade::text, 'vazio') || ' (área) → 1 UN', 'Correção 29/12/2026');
    n := n + 1;
  end loop;
  raise notice 'Bases corrigidas: %', n;
end $carga$;
