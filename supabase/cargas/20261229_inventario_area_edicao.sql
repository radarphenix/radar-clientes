-- 3 peças com a área da medida anterior à edição: lotes 74, 21408488 e 21209506. Autorizado pelo usuário 29/12/2026. Idempotente.
do $carga$
declare r record; v numeric; n int := 0;
begin
  for r in select * from inv_itens where inventario_id = 1 and ativo and (id, lote) in ((3850, '74'), (1531, '21408488'), (1490, '21209506'))
            and abs(quantidade - comprimento * largura) > 0.05 for update loop
    v := round(r.comprimento * r.largura, 4);
    update inv_itens set quantidade = v, alterado_em = now() where id = r.id;
    update inv_contagens set quantidade = v, sincronizado_em = null where item_id = r.id and achou and comprimento is null and quantidade = r.quantidade;
    insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por_nome) values (r.id, 'EDICAO', 'Área: ' || r.quantidade || ' → ' || v, 'Correção 29/12/2026');
    n := n + 1;
  end loop;
  raise notice 'Áreas corrigidas: %', n;
end $carga$;
