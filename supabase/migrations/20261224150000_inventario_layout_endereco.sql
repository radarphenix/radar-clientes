-- Inventário: layout das prateleiras para o cálculo de vãos no Radar (pedido do usuário 23/12/2026).
-- O MWInventarioSync grava aqui os parâmetros ENDERECO_* da EX_MW_PARAMETROS (os mesmos do MWRecebimentoTelas e do MWCorteTecido);
-- a tela (src/inventario/endereco.js) usa a mesma regra do EnderecamentoEngine. Endereços já gravados não mudam até serem editados.
alter table public.inv_inventarios add column if not exists layout_endereco jsonb;
