-- Inspeção de Qualidade: aba "Serviços na tela" (corte, emenda e outros serviços executados pela Phenix).
-- Aditiva e idempotente. Os itens dos serviços ficam em inspecao_detalhamentos com aba = 'servicos'
-- (os existentes ficam 'recebimento'); dados, operações de corte/emenda e parecer em inspecoes.servicos.
-- Só no Radar: o desktop MWInspecaoQualidade não conhece a aba (o Exportar .zip leva só o recebimento).

alter table public.inspecao_detalhamentos
  add column if not exists aba text not null default 'recebimento';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'inspecao_detalhamentos_aba_chk') then
    alter table public.inspecao_detalhamentos
      add constraint inspecao_detalhamentos_aba_chk check (aba in ('recebimento', 'servicos'));
  end if;
end $$;

alter table public.inspecoes
  add column if not exists servicos jsonb not null default '{}'::jsonb;

comment on column public.inspecao_detalhamentos.aba is 'recebimento | servicos (aba Serviços na tela)';
comment on column public.inspecoes.servicos is 'Aba Serviços na tela: { campos: [{rotulo,valor,imprimir}], operacoes: [{tipo: corte|emenda, dimensao, unidade, antes, variacao, obs}], parecer }';
