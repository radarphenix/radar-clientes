-- Carga da planilha "Estoque de Produtos para Manufatura" (23/12/2026) no inventário 1. Pedido do usuário 29/12/2026.
-- Fios/molas/cola: referência = coluna W ("Total"). Fibra: um item por material (os 20 fardos viram 9 materiais; os demais ficam inativos).
-- Base: só os rolos 6 a 17 da aba, no material 1450150001 FELTRO BASE BRUTO UN, 1 unidade cada. Nada entra como contado: é só referência.
-- Rodar DEPOIS da migration 20261229120000 e UMA vez (trava abaixo). No Oracle: MWInventario 010, antes do próximo sync.
do $carga$
declare n int;
begin
  if not exists (select 1 from inv_inventarios where id = 1 and situacao = 'ABERTO') then raise exception 'Inventário 1 não está aberto.'; end if;
  if exists (select 1 from inv_itens where inventario_id = 1 and criado_por_nome = 'Planilha 23/12/2026') then raise exception 'Carga já aplicada.'; end if;
  if exists (select 1 from inv_contagens where item_id in (1394, 1395, 1397, 1398, 1399, 1400, 1401, 1402, 1404, 1406, 1408)) then raise exception 'Há fardo de fibra já contado: rever antes.'; end if;
  create temp table c_upd (id bigint, qtd numeric, obs text, tipo text) on commit drop;
  insert into c_upd values
  (1352, 10.0, 'Planilha 23/12/2026: 10 kg', null),
  (1385, null, 'Planilha 23/12/2026: sem peso', null),
  (1353, 40.0, 'Planilha 23/12/2026: 40 kg', null),
  (1354, null, 'Planilha 23/12/2026: sem peso', null),
  (1357, 159.0, 'Planilha 23/12/2026: 159 kg - MOLA NÃO FICA BOA PARA PINAR 23/12/26', null),
  (1387, 16.8, 'Planilha 23/12/2026: 16,8 kg', null),
  (1355, 852.18, 'Planilha 23/12/2026: 852,18 kg', null),
  (1356, null, 'Planilha 23/12/2026: sem peso', null),
  (1386, 54.996, 'Planilha 23/12/2026: 54,996 kg - 43,512 KG APROVEITAVEL', null),
  (1358, null, 'Planilha 23/12/2026: sem peso', null),
  (1388, null, 'Planilha 23/12/2026: sem peso', null),
  (1359, null, 'Planilha 23/12/2026: sem peso', null),
  (1389, 24.0, 'Planilha 23/12/2026: 24 kg', null),
  (1360, 157.52, 'Planilha 23/12/2026: 157,52 kg', null),
  (1390, 14.652, 'Planilha 23/12/2026: 14,652 kg', null),
  (1361, 45.02, 'Planilha 23/12/2026: 45,02 kg', null),
  (1391, 123.49, 'Planilha 23/12/2026: 123,49 kg - -> ESTES 123,49 KG NÃO É POSSIVEL PASSAR PINO .', null),
  (1362, 48.336, 'Planilha 23/12/2026: 48,336 kg', null),
  (1392, null, 'Planilha 23/12/2026: sem peso - (48.34 KG NÃO É POSSIVEL A MONTAGEM )COMPRAR', null),
  (1363, 113.35, 'Planilha 23/12/2026: 113,35 kg', null),
  (1364, 15.0, 'Planilha 23/12/2026: 15 kg', null),
  (1365, 391.3, 'Planilha 23/12/2026: 391,3 kg', null),
  (1366, 42.782, 'Planilha 23/12/2026: 42,782 kg', null),
  (1367, null, 'Planilha 23/12/2026: sem peso', null),
  (1368, 60.0, 'Planilha 23/12/2026: 60 kg', null),
  (1369, 167.07, 'Planilha 23/12/2026: 167,07 kg', null),
  (1370, 5.8, 'Planilha 23/12/2026: 5,8 kg', null),
  (1371, 7.598, 'Planilha 23/12/2026: 7,598 kg', null),
  (1372, 9.57, 'Planilha 23/12/2026: 9,57 kg', null),
  (1373, 32.51, 'Planilha 23/12/2026: 32,51 kg', null),
  (1374, 12.0, 'Planilha 23/12/2026: 12 kg', null),
  (1375, 18.76, 'Planilha 23/12/2026: 18,76 kg', null),
  (1376, 20.0, 'Planilha 23/12/2026: 20 kg - APROXIMADAMENTE 37GRS /M²', null),
  (1377, 3.8, 'Planilha 23/12/2026: 3,8 kg', null),
  (1378, 40.0, 'Planilha 23/12/2026: 40 kg', null),
  (1379, null, 'Planilha 23/12/2026: sem peso', null),
  (1380, 78.861, 'Planilha 23/12/2026: 78,861 kg - 35 CARRETÉIS DE APROXIMADAMENTE 2,200 KG LÍQUIDO.', null),
  (1381, 155.0, 'Planilha 23/12/2026: 155 kg - 119 CARRETÉIS', null),
  (1382, 229.67, 'Planilha 23/12/2026: 229,67 kg - ESPERANDO DEFINIÇÃO PARA BASE PICK UP.', null),
  (1383, 671.0, 'Planilha 23/12/2026: 671 kg - CHEGARAM 734 CARRETÉS DIA 07/11/26 COM O PESO DE 1.146,91=1,561 CADA', null),
  (1384, 62.15, 'Planilha 23/12/2026: 62,15 kg - 104 CARRETÉIS', null),
  (1413, 50.0, 'Planilha 23/12/2026: 50 kg - COMPRAR COLA', null),
  (1393, 1027.8, 'Planilha 23/12/2026: 276,6 + 280,4 + 250,8 + 220 em uso = 1027,8 kg (44 dtex VAR mm TYPE 881 40 Den VAR in)', 'FIBRA'),
  (1396, 762.4, 'Planilha 23/12/2026: 274,6 + 277,8 + 210 em uso = 762,4 kg (22 dtex VAR mm TYPE 881 20 Den VAR in) - PESO DESPROPORCIONAL EM RELAÇÃO A 44', 'FIBRA'),
  (1403, 190.0, 'Planilha 23/12/2026: 190 em uso = 190 kg (17 dtex 75mm)', 'FIBRA'),
  (1405, 150.0, 'Planilha 23/12/2026: 150 em uso = 150 kg (6,7 dtex 75mm)', 'FIBRA'),
  (1407, 388.0, 'Planilha 23/12/2026: 388 = 388 kg (3,3 dtex 75mm)', 'FIBRA'),
  (1409, 191.3, 'Planilha 23/12/2026: 191,3 = 191,3 kg (30 dtx 80mm Grilon)', 'FIBRA'),
  (1410, 195.0, 'Planilha 23/12/2026: 195 = 195 kg (22dtx vario 4 Grilon) - NÃO FUNCIONA', 'FIBRA'),
  (1411, 168.0, 'Planilha 23/12/2026: 168 = 168 kg (17 detex 75 mm sovay) - NÃO FUNCIONA', 'FIBRA'),
  (1412, 41.0, 'Planilha 23/12/2026: 41 = 41 kg (44 dtex + 23 detex ten pow) - NÃO FUNCIONA', 'FIBRA');
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por_nome)
  select i.id, 'EDICAO', 'Peso da planilha: ' || coalesce(trim_scale(i.quantidade)::text, 'vazio') || ' → ' || coalesce(trim_scale(c.qtd)::text, 'vazio')
         || case when i.observacao is distinct from c.obs then ' · Obs. alterada' else '' end, 'Planilha 23/12/2026'
    from c_upd c join inv_itens i on i.id = c.id;
  update inv_itens i set quantidade = c.qtd, observacao = left(concat_ws(' | ', c.obs, i.observacao), 500),
         complemento = case when c.tipo = 'FIBRA' then null else i.complemento end, alterado_em = now()
    from c_upd c where c.id = i.id and i.inventario_id = 1 and i.ativo and i.tipo_contagem = 'PESO';
  get diagnostics n = row_count;
  if n <> 51 then raise exception 'Esperava 51 itens, achei %.', n; end if;
  update inv_itens set ativo = false where inventario_id = 1 and categoria = 'FIBRA' and id in (1394, 1395, 1397, 1398, 1399, 1400, 1401, 1402, 1404, 1406, 1408);
  get diagnostics n = row_count;
  if n <> 11 then raise exception 'Esperava 11 fardos, achei %.', n; end if;
  update inv_itens set desc_categoria = 'Fibra' where inventario_id = 1 and categoria = 'FIBRA';
  with novos (ordem, categoria, descricao, qtd, obs, material, cliente, co, la, gr) as (values
  (0, 'MOLA', 'MOLA MONOSUISSE 20-70 H 0,70MM-MÉDIA', 193.7::numeric, 'Planilha 23/12/2026: 193,7 kg', null, null::text, null::numeric, null::numeric, null::numeric),
  (1, 'MOLA', 'MOLA MONOSUISSE 20-70 HF2 0,70MM-MÉDIA', 17.34::numeric, 'Planilha 23/12/2026: 17,34 kg', null, null::text, null::numeric, null::numeric, null::numeric),
  (2, 'MOLA', 'MOLA MONOSUISSE 20-70 H 0,60MM-FINA', null::numeric, 'Planilha 23/12/2026: sem peso', null, null::text, null::numeric, null::numeric, null::numeric),
  (3, 'FIO', 'FIO MONOSUISSE 20-70 HF2 0,60MM', 426.0::numeric, 'Planilha 23/12/2026: 426 kg', null, null::text, null::numeric, null::numeric, null::numeric),
  (4, 'MOLA', 'MOLA MONOSUISSE 20-70 HF2 0,60MM-FINA', 17.348::numeric, 'Planilha 23/12/2026: 17,348 kg - SOBRA PARA 2 TECIDOS IGUAIS AOS ULTIMOS 23/12/26', null, null::text, null::numeric, null::numeric, null::numeric),
  (5, 'FIO', 'MONOSUISSE 20-16 H 0,90MM WHITE', 88.14::numeric, 'Planilha 23/12/2026: 88,14 kg - RENDIMENTO ATÉ 68KG 23/12/26', null, null::text, null::numeric, null::numeric, null::numeric),
  (6, 'FIO', '20-19 H 0,61X2,40MM MONOSUISSE (WHITE)', 202.1::numeric, 'Planilha 23/12/2026: 202,1 kg - CFM PARA MOLA FINA 426', null, null::text, null::numeric, null::numeric, null::numeric),
  (7, 'FIO', '20-19 H 0,71X1,74MM MONOSUISSE(WHITE)', 239.5::numeric, 'Planilha 23/12/2026: 239,5 kg', null, null::text, null::numeric, null::numeric, null::numeric),
  (8, 'FIO', '20-19 H 0,55X2,00MM MONOSUISE(WHITE)', 323.0::numeric, 'Planilha 23/12/2026: 323 kg', null, null::text, null::numeric, null::numeric, null::numeric),
  (9, 'FIO', '20-19 H 0,65X1,55MM MONOSUISSE(WHITE)', null::numeric, 'Planilha 23/12/2026: sem peso', null, null::text, null::numeric, null::numeric, null::numeric),
  (10, 'FIO', 'T900CR 0,68X1,80MM ( T 900 CR PRETO)', 50.28::numeric, 'Planilha 23/12/2026: 50,28 kg', null, null::text, null::numeric, null::numeric, null::numeric),
  (11, 'FIO', 'FIO PA 6/10 340f1 0,20mm H11610 FB 200 MONOSUISSE', 54.2::numeric, 'Planilha 23/12/2026: 54,2 kg - 28 CARRETÉIS CHEGADA 07/11/26', null, null::text, null::numeric, null::numeric, null::numeric),
  (12, 'FIO', 'FIO PA 6/10 1370 f1 0,40mm H11410 FB250j MONOSUISSE', 279.85::numeric, 'Planilha 23/12/2026: 279,85 kg - 68 CARRETÉIS CHEGADA 07/11/26', null, null::text, null::numeric, null::numeric, null::numeric),
  (13, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026 - crua', '1450150001', null::text, 25.22::numeric, 4.24::numeric, 357.0::numeric),
  (14, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026', '1450150001', null::text, null::numeric, 2.13::numeric, 357.0::numeric),
  (15, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026', '1450150001', null::text, null::numeric, 1.9::numeric, 357.0::numeric),
  (16, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026', '1450150001', null::text, null::numeric, 2.05::numeric, 350.0::numeric),
  (17, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026', '1450150001', null::text, null::numeric, 3.07::numeric, 350.0::numeric),
  (18, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026', '1450150001', null::text, null::numeric, 1.77::numeric, 357.0::numeric),
  (19, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026', '1450150001', null::text, null::numeric, 3.1::numeric, 350.0::numeric),
  (20, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026', '1450150001', null::text, null::numeric, 2.04::numeric, 357.0::numeric),
  (21, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 03/09/2026', '1450150001', null::text, null::numeric, 2.02::numeric, 357.0::numeric),
  (22, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 20/10/2026 - EMENDADA', '1450150001', null::text, 31.5::numeric, 4.15::numeric, 510.0::numeric),
  (23, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 20/10/2026 - EMENDADA', '1450150001', null::text, 32.6::numeric, 2.82::numeric, 540.0::numeric),
  (24, 'BASE_CRUA', 'FELTRO BASE BRUTO UN', 1::numeric, 'Planilha 23/12/2026: rolo de 20/10/2026 - CLIENTE 2182 - na planilha largura e comprimento estavam trocados', '1450150001', '2182'::text, 17.8::numeric, 1.9::numeric, 357.0::numeric)),
  ins as (
    insert into inv_itens (inventario_id, categoria, desc_categoria, tipo_contagem, secao, cd_material, cliente_codigo, descricao, comprimento, largura, gramatura,
                           quantidade, unidade, observacao, origem, cadastrar_cigam, criado_por_nome, alterado_em)
    select 1, x.categoria, d.desc_categoria, d.tipo_contagem, 'CADASTRADO NO RADAR', x.material, x.cliente, x.descricao, x.co, x.la, x.gr, x.qtd,
           case when x.categoria = 'BASE_CRUA' then 'UN' else 'KG' end, x.obs, 'RADAR', true, 'Planilha 23/12/2026', now()
      from novos x cross join lateral (select desc_categoria, tipo_contagem from inv_itens where inventario_id = 1 and categoria = x.categoria and ativo limit 1) d
     order by x.ordem
    returning id, descricao, observacao)
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por_nome)
  select id, 'CADASTRO', 'Cadastrada pela planilha: ' || descricao, 'Planilha 23/12/2026' from ins;
  get diagnostics n = row_count;
  if n <> 25 then raise exception 'Esperava 25 novos, gravei %.', n; end if;
  -- Rolos 1 a 4 (usuário, 29/12/2026: existem): desfaz o "não achou" da C1, voltam a "falta conferir", no material da base em unidade.
  if (select count(*) from inv_itens where id between 1414 and 1417 and inventario_id = 1 and ativo and categoria = 'BASE_CRUA' and complemento like 'ROLO _') <> 4
    then raise exception 'Rolos 1 a 4 não estão como esperado.'; end if;
  with d as (delete from inv_contagens where item_id between 1414 and 1417 and nr = 1 and not achou returning item_id)
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por_nome)
  select item_id, 'DESFEITA', 'C1 desfeita: o rolo existe (confirmado em 29/12/2026)', 'Planilha 23/12/2026' from d;
  insert into inv_alteracoes (item_id, tipo, detalhe, registrado_por_nome)
  select id, 'EDICAO', 'Material: sem material (' || descricao || ') → 1450150001 FELTRO BASE BRUTO UN · Gramatura: ' || coalesce(gramatura::text, 'vazio') || ' → '
         || case when id <= 1415 then '350' else '357' end, 'Planilha 23/12/2026' from inv_itens where id between 1414 and 1417;
  update inv_itens set cd_material = '1450150001', complemento = left(concat_ws(' · ', descricao, complemento), 60), descricao = 'FELTRO BASE BRUTO UN',
         gramatura = case when id <= 1415 then 350 else 357 end, quantidade = 1, unidade = 'UN', alterado_em = now()
   where id between 1414 and 1417;
end $carga$;
