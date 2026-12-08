-- Selos do CIGAM na rota (título vencido, dias sem comprar) com permissão própria (08/12/2026).
-- Pedido do usuário: rota em testes e ajustes, os selos podem confundir; só admin por enquanto, liberar
-- depois em Administração → Acessos sem precisar liberar a ficha CIGAM junto.
insert into public.radar_permissoes (codigo, nome, grupo, ordem, descricao) values
  ('rotas.alertas_cigam', 'Alertas do CIGAM na rota', 'Comercial', 40,
   'Selos de título vencido e dias sem comprar no Cliente Atual e nos Próximos Clientes da rota')
on conflict (codigo) do update set nome = excluded.nome, grupo = excluded.grupo, ordem = excluded.ordem, descricao = excluded.descricao;

insert into public.radar_permissoes_perfil (tipo_perfil, codigo, permitido)
select t.tipo, 'rotas.alertas_cigam', t.tipo = 'admin'
from (values ('admin'), ('tecnico'), ('representante'), ('qualidade')) t(tipo)
on conflict (tipo_perfil, codigo) do nothing;
