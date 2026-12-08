-- Mapa dos links de download de anexo da tela de acompanhamentos do portal do CIGAM (07/12/2026).
-- O portal só baixa um anexo pelo índice dele na lista carregada NA SESSÃO (pesquisa do cliente +
-- rolagem infinita, ~4 s por página). A função cigam-acompanhamentos guarda aqui qual cliente está
-- carregado na sessão compartilhada (cigam_sessao) e o link de cada arquivo; o clique seguinte baixa
-- direto (~40 ms no portal). Uma linha só. Sem políticas: só a service_role (a função) lê e grava.
create table if not exists public.cigam_portal_anexos (
  id smallint primary key default 1 check (id = 1),
  cliente text not null,
  mapa jsonb not null default '{}'::jsonb,      -- nome do arquivo -> caminho _DownloadAnexo
  pagina integer not null default 0,            -- última página da rolagem já carregada
  completo boolean not null default false,      -- rolagem chegou ao fim (204)
  ocupado_ate timestamptz,                      -- preparo em andamento (outra chamada espera)
  atualizado_em timestamptz not null default now()
);

alter table public.cigam_portal_anexos enable row level security;
revoke all on public.cigam_portal_anexos from anon, authenticated;

comment on table public.cigam_portal_anexos is
  'Cliente carregado na sessão do portal do CIGAM e links de download dos anexos (cigam-acompanhamentos). Só service_role.';
