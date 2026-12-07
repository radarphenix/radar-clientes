-- MWRecebimentoTelas (desktop, roda no GO-Global): "Do celular" pela internet.
-- Antes o programa abria um servidor na porta 8765 do próprio computador; no GO-Global o IP do QR Code
-- é o do servidor e o celular não alcança. Agora o celular manda a foto para a função
-- receb-tela-celular, que guarda no bucket privado; o desktop busca, envia ao Google Drive e apaga.
-- Aditiva e idempotente. Sem política RLS: só a função (service role) lê e grava.

create table if not exists public.receb_tela_celular_sessoes (
  token text primary key,
  destino text not null default '',
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '2 hours',
  encerrada boolean not null default false,
  recebidas integer not null default 0
);

create table if not exists public.receb_tela_celular_fotos (
  id uuid primary key default gen_random_uuid(),
  token text not null references public.receb_tela_celular_sessoes(token) on delete cascade,
  caminho text not null,
  nome text not null default 'foto.jpg',
  tamanho_bytes integer not null default 0,
  criado_em timestamptz not null default now()
);

create index if not exists receb_tela_celular_fotos_token_idx on public.receb_tela_celular_fotos(token);

alter table public.receb_tela_celular_sessoes enable row level security;
alter table public.receb_tela_celular_fotos enable row level security;

comment on table public.receb_tela_celular_sessoes is 'MWRecebimentoTelas: janela "Do celular" aberta no desktop (código do QR, vale 2 h)';
comment on table public.receb_tela_celular_fotos is 'MWRecebimentoTelas: fotos do celular aguardando o desktop buscar (apagadas depois de baixadas)';

insert into storage.buckets (id, name, public, file_size_limit)
values ('receb-tela-celular', 'receb-tela-celular', false, 20971520)
on conflict (id) do nothing;
