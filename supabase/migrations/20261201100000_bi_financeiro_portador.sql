-- BI Recebimentos por banco (01/12/2026): o banco do título é o portador do lançamento
-- (GFLANCAM.CD_PORTADOR, nome em GFPORTAD.NOME). Trazido pelo MWFaturamentoSync.
alter table public.bi_lancamentos_financeiros add column if not exists codigo_portador text not null default '';
alter table public.bi_lancamentos_financeiros add column if not exists nome_portador text not null default '';
