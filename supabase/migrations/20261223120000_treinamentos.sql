-- Treinamentos (menu Treinamentos): material no Google Drive "Treinamentos Radar", servido pela função
-- treinamentos-arquivos. Sem tabela: o Drive é a fonte. Por enquanto só admin. Contrato: TREINAMENTOS.md.
-- Idempotente.
insert into public.radar_permissoes (codigo, nome, grupo, ordem, descricao) values
  ('treinamentos', 'Treinamentos', 'Treinamentos', 170, 'Ver manuais, fotos e vídeos de treinamento dos processos da Phenix')
on conflict (codigo) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem, descricao = excluded.descricao;

insert into public.radar_permissoes_perfil (tipo_perfil, codigo, permitido)
select t.tipo, 'treinamentos', t.tipo = 'admin'
from (values ('admin'), ('tecnico'), ('representante'), ('qualidade')) t(tipo)
on conflict (tipo_perfil, codigo) do nothing;
