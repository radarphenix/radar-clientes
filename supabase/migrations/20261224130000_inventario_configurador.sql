-- Inventário: configurador do CIGAM em cada peça (pedido do usuário 23/12/2026: "se formos realizar ajustes ele precisa
-- entender o configurador"). Preenchido pelo MWInventarioSync a partir de ESMATERI.CAMPO82 e PPIDENT.CD_CARAC (formato exato).
-- O Radar não grava no CIGAM; ajuste futuro segue formato_identificador_ppident.md. Idempotente.
alter table public.inv_itens add column if not exists configurador text;
alter table public.inv_itens add column if not exists cd_carac text;
