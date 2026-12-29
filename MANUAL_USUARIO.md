# MANUAL DO USUARIO - RADAR CLIENTES

## 1. Objetivo do documento

Este manual descreve, por tela, as funcoes de cada botao e as regras de negocio do sistema Radar Clientes.

Status de publicacao: documento interno local (nao publicado online).

## Limite de cadastros da promoção

O formulário público Veste Phenix aceita até 60 envios por minuto a partir da mesma conexão (todos os aparelhos na mesma rede, inclusive o Wi-Fi da feira, contam juntos) e até 5 tentativas por hora para o mesmo CPF. Se aparecer a mensagem de muitos cadastros, aguarde um minuto e envie de novo. Após cada inscrição, o botão "Fazer nova inscrição" limpa o formulário para a próxima pessoa.

## 2. Perfis de acesso

1. admin

- Acessa todas as telas.
- Pode importar clientes.
- Pode criar, editar e atualizar senha de usuarios.
- Pode definir responsavel da rota.

2. tecnico

- Acessa operacao normal (clientes, proximos, rotas, dashboard, alterar senha).

3. representante

- Acessa operacao normal.
- Visualiza somente clientes vinculados ao seu codigo de representante.

4. qualidade (em teste no Radar interno, nao publicado)

- Entra direto em Qualidade > Inspecoes; o menu mostra so Qualidade e Conta.
- Nao ve clientes, rotas, comissoes nem paineis.

Desde 27/10/2026 (Radar interno) os perfis acima sao apenas o **padrao**: cada menu e uma permissao,
e o admin pode liberar ou bloquear um menu para uma pessoa especifica na tela **Administracao > Acessos**
(ver secao 26).

## 3. Tela de Login

Tela: Login inicial e fluxo de recuperacao de senha.

Botoes:

1. Entrar no Radar

- Funcao: autenticar usuario com e-mail e senha.
- Regra: exige credenciais validas e perfil ativo.

2. Esqueci minha senha

- Funcao: enviar e-mail de recuperacao.
- Regra: exige e-mail preenchido.

3. Alterar senha (no modo de recuperacao)

- Funcao: salvar nova senha via link de recuperacao.
- Regras:
- Nova senha obrigatoria.
- Confirmacao deve ser igual a nova senha.

## 4. Tela Meu Dia (pagina inicial)

Tela: resumo operacional exibido logo apos o login, com prioridade para uso
em celular e tambem adaptado ao desktop.

No celular, o botao Menu do cabecalho abre um painel lateral com todos os
atalhos (Clientes, Proximos, Rotas, Dashboard, Amostras, Promocao 30 anos e
Administracao, conforme o perfil). Ele fecha ao tocar fora do painel ou ao
escolher uma opcao. No desktop o menu lateral permanece sempre visivel e o
botao nao aparece.

Os grupos do menu (Comercial, Rotas, Gestao e Analise, Qualidade, Conta e
Administracao) abrem sempre retraidos; toque no nome do grupo para ver os
itens e toque de novo para recolher.

Regras:

- O Meu Dia usa a data prevista registrada em cada cliente da rota.
- Usuarios comuns visualizam clientes de rotas atribuidas ao proprio usuario.
- O administrador pode selecionar o proprio usuario, qualquer usuario ativo
  ou a opcao Toda a equipe.
- Registros antigos sem data continuam validos e aparecem como pendentes sem
  data.
- Clientes atrasados sao aqueles com data anterior a hoje, status pendente e
  rota ainda ativa.
- Quando o cliente tem horario previsto definido no Planejamento, o horario
  aparece junto da rota e cidade em cada card da agenda.

Areas e botoes:

1. Resumo do Meu Dia

- Mostra clientes para hoje, visitados hoje, pendentes hoje e atrasados.

2. Clientes atrasados

- Lista clientes com data anterior a hoje que ainda estao pendentes.
- Mostra cliente, rota, cidade, data e sequencia.
- Ao tocar ou clicar, abre a rota correspondente no modo Execucao.

3. Clientes agendados para hoje

- Lista separadamente todos os clientes com data prevista igual a hoje.
- O titulo explicita a origem da lista, sem classificacao generica de
  prioridade.

4. Clientes sem data

- Lista clientes pendentes de rotas ativas que ainda nao possuem data.
- Mostra cliente, rota, cidade e sequencia para facilitar o planejamento.
- Cada item abre a rota correspondente.

5. Visitas agendadas

- Lista os proximos clientes com data posterior a hoje.

6. Ver todas as rotas

- Abre o modulo completo de planejamento e execucao de rotas.

7. Clientes

- Abre a consulta completa de clientes permitidos para o perfil.

8. Proximos

- Abre clientes proximos e inicia busca com raio padrao.

9. Dashboard

- Abre os indicadores consolidados.

10. Menu lateral

- Meu Dia substitui o antigo item Inicio.
- Ordem: Meu Dia, Clientes, Proximos, Rotas, Pesquisar rotas (somente
  admin, logo abaixo de Rotas), Dashboard, Amostras, Alterar senha,
  Promocao 30 anos (somente admin) e Administracao (somente admin) -
  conforme as permissoes do perfil.

11. Sair

- Encerra a sessao e limpa os estados locais da navegacao.

12. Meu Dia de (somente administrador)

- Permite selecionar qualquer usuario ativo para acompanhar seus clientes.
- A opcao Toda a equipe consolida os clientes de todos os responsaveis.
- Ao trocar a selecao, indicadores e agenda de clientes sao
  recalculados imediatamente.
- O seletor ocupa uma linha propria no celular para preservar leitura e toque.

13. Minhas rotas

- Na visao individual, mostra as rotas ABERTA, FECHADA e EM_ANDAMENTO
  atribuidas ao usuario selecionado.
- Rotas FINALIZADAS ficam fora desta visao operacional.
- Cada rota mostra status, total de clientes e pendentes e abre diretamente
  no modo Execucao.
- Na opcao Toda a equipe, apresenta um consolidado por responsavel com
  quantidade de rotas, clientes e pendencias, alem da lista das rotas.
- No celular, consolidado e rotas sao empilhados para manter a leitura.

14. Clientes visitados por rota

- Resume os clientes ja visitados nas rotas ativas.
- Mostra o total consolidado, o responsavel, a quantidade por rota e ate tres
  clientes de cada rota.
- Ao tocar ou clicar no cabecalho, abre a rota correspondente.

15. Copiar link da agenda / Adicionar ao Google Calendar

- Dois botoes compactos lado a lado (estilo secundario, menores que o
  botao "Ver todas as rotas"), sempre da propria agenda do usuario logado
  (nao muda conforme "Meu Dia de" - e sempre a agenda de quem esta
  logado):
  - Copiar link: copia o link de assinatura (`webcal://...`) para colar
    manualmente em qualquer aplicativo de calendario (Outlook, Apple
    Calendar, etc.).
  - Agenda (icone de calendario, abre o Google Calendar numa aba nova ja
    com a tela de assinatura preenchida - um clique a mais e pronto. So
    funciona para Google Calendar).
- Os dois botoes usam o mesmo estilo do botao "Ver todas as rotas" (fundo
  azul, texto branco), so que menores e lado a lado, por serem acoes de
  configurar uma vez, nao acoes do dia a dia.
- Funciona para qualquer perfil (admin, tecnico, representante). Trocar o
  link (gerar um novo) e uma acao exclusiva do administrador (ver secao
  15, Tela Administracao, acao "Agenda" por usuario), que tambem pode
  ver/copiar o link de qualquer usuario ou de todos juntos.
- Nao existe mais opcao de "baixar o arquivo .ics" nessas telas: baixar e
  importar manualmente cria uma copia estatica que nunca se atualiza,
  podendo duplicar informacao se a pessoa tambem assinar pelo link depois
  - por isso o fluxo foi simplificado para copiar/assinar diretamente.

## 5. Tela Alterar Senha

Tela: troca de senha com usuario logado.

Botoes:

1. Alterar senha

- Funcao: atualizar senha atual do proprio usuario.
- Regras:
- Senha atual obrigatoria.
- Nova senha obrigatoria.
- Nova senha com minimo de 6 caracteres.
- Confirmacao deve ser igual a nova senha.
- Nova senha deve ser diferente da senha atual.

2. Cancelar

- Funcao: limpar formulario e voltar para Home.

## 6. Tela Clientes e Proximos

Tela: listagem de clientes, busca e proximidade.

Botoes principais:

1. Clientes proximos de mim

- Funcao: ativa modo de proximidade.
- Regras:
- Usa geolocalizacao do dispositivo.
- Considera apenas clientes com coordenadas.
- Quando o usuario informa uma cidade, a origem e o ponto central retornado
  para a cidade selecionada.
- A distancia em linha reta e usada somente como pre-filtro interno.
- O resultado final considera distancia por estrada menor ou igual ao raio
  escolhido.
- A tela mostra distancia e duracao rodoviarias estimadas, sem transito em
  tempo real.
- Durante a consulta, exibe Calculando trajetos por estrada.
- Enquanto o calculo estiver em andamento, a lista e o total ficam ocultos e
  a tela mostra Aguarde, carregando clientes proximos.
- O painel de espera possui animacao, quantidade processada e barra de
  progresso por lotes.
- Se o servico rodoviario falhar, a tela informa indisponibilidade e nao
  apresenta distancia em linha reta como resultado operacional.
- As consultas rodoviarias sao enviadas em lotes de ate 40 clientes.

2. Limpar proximidade

- Funcao: desativa filtro de proximidade e volta para listagem normal.

3. Waze (card de cliente)

- Funcao: abre navegacao ate o cliente.
- Regra: cliente precisa ter latitude e longitude.

4. WhatsApp (card de cliente)

- Funcao: abre conversa WhatsApp do cliente.
- Regra: cliente precisa ter whatsapp ou telefone cadastrado.

5. Ficha (card de cliente)

- Funcao: abre a **Ficha do cliente**, que junta o antigo botao Acomp. e o antigo botao Historico (03/12/2026).
  Abas: Visao geral, Acompanhamentos, Pedidos, Notas, Financeiro (conforme os acessos) e **Historico**.
  Cliente sem codigo abre so no Historico.
- Aba **Acompanhamentos** (somente consulta):
- Mostra a linha do tempo dos acompanhamentos lancados no CIGAM: data/hora, quem registrou, contato, assunto, texto, datas prevista/realizada e anexos.
- Filtros: **Comerciais** (padrao; esconde registros automaticos do CIGAM como remessa bancaria), **Com anexos** e **Tudo**; campo de busca no texto, usuario ou nome do anexo.
- **Visao geral** (primeira aba da Ficha CIGAM, acesso proprio "Visao geral do cliente (CIGAM)"): comprado em 12 meses (e variacao contra os 12 anteriores), valor medio por nota, ultima compra, ritmo de compra com proxima compra prevista, grafico de compras por mes, pedidos em aberto, financeiro com pontualidade (% pago em dia e atraso medio; so com acesso ao financeiro) e produtos mais comprados (quantidade, ultimo preco e data). Em **Pedidos**, toque no pedido para ver os itens. Itens e produtos mostram as medidas do configurador do CIGAM (largura x comprimento, CFM, gramatura, espessura); o mesmo produto em tamanhos diferentes aparece separado.
  - **Visitas e resultado** (12 meses): numero de visitas (rota marcada como visitado ou acompanhamento VISITA/VISITA TECNICA; mesmo dia conta uma vez), pedidos feitos, pedidos em aberto, notas faturadas e pedidos por visita. Clicar em Visitas abre a lista (data, origem, rota ou quem); pedidos e notas levam as abas Pedidos e Notas. Base para, no futuro, somar o custo das visitas (lancamentos financeiros de debito vinculados ao cliente) e ver a lucratividade do cliente.
- **Ficha CIGAM** (para quem tem acesso; no inicio so admin, liberar em Administracao -> Acessos): abas **Pedidos** (em aberto/todos, situacao, prazo de entrega e aviso de prazo vencido), **Notas** (comprado em 12 meses, ultima compra, 40 notas mais recentes) e **Financeiro** (titulos a receber em aberto, total vencido, maior atraso e dias de atraso de cada titulo). Tudo lido do CIGAM na hora, somente consulta. Acessos: "Pedidos e notas do CIGAM no cliente" e "Titulos financeiros do CIGAM no cliente".
- **Alertas na rota** (acesso "Alertas do CIGAM na rota", hoje só admin, mais o acesso da Ficha CIGAM correspondente): no Cliente Atual e nos Proximos Clientes aparecem selos vermelhos de titulo vencido (valor e maior atraso) e amarelos de "N dias sem comprar" (a partir de 90 dias) ou "Sem compras no CIGAM".
- Filtro **Titulos**: toque nos titulos que quer ver (ex.: VISITA, RECLAMACAO); pode marcar varios. A escolha fica salva no aparelho e vale para os proximos clientes; **Mostrar todos** limpa. Titulo marcado que o cliente nao tem e ignorado.
- Anexos de acompanhamentos antigos tambem baixam (podem levar ~10 s, porque o CIGAM busca nas paginas mais antigas).
- Anexo: clique para baixar. **Abrir no portal** abre a mesma pesquisa no portal do CIGAM.
- Normalmente abre em 1 a 3 segundos. O Radar mantem a conexao com o CIGAM pronta em segundo plano; so se ela tiver expirado a consulta pode levar ate 20 segundos.
- Quem ve: quem enxerga o cliente no Radar (representante so a propria carteira).
- Regra: usa codigo do cliente padronizado com 6 digitos (o mesmo codigo de empresa do CIGAM).

6. Amostras (card de cliente)

- Funcao: abre a tela Amostras com filtro inicial do cliente.
- Regra: aparece somente para perfis liberados no painel administrativo.

7. Historico (aba da Ficha do cliente; o botao Historico do card saiu em 03/12/2026)

- Linha do tempo do cliente, mais recente primeiro, agrupada por mes: visitas de rota (de qualquer
  rota do cliente, nao so as da pessoa), visitas registradas em acompanhamento (VISITA / VISITA TECNICA),
  amostras e, para quem tem acesso, as inspecoes de qualidade.
- Resumo: **Visitas realizadas** (mesma regra da Visao geral: rota marcada como visitado ou acompanhamento
  de visita, o mesmo dia conta uma vez; aqui sem limite de periodo), **Ultima visita** (so visita feita,
  nunca cancelamento), **Agendadas** (de hoje em diante), **Cancelamentos** e **Amostras enviadas**.
- Visita feita aparece na data em que foi visitada; agendada e cancelada, na data prevista. Amostra aparece
  na data em que foi criada (editar nao muda a posicao).
- Regra: amostras so para perfis com Amostras liberado; inspecoes so para quem tem acesso as Inspecoes.

## 7. Tela Amostras

Tela: consulta da tabela amostras_phenix.

Botoes e filtros:

1. Filtros por cliente, produto, fornecedor, maquina e tipo de amostra

- Funcao: restringir a busca das amostras exibidas.

2. Aplicar filtros

- Funcao: buscar dados da tabela amostras_phenix com ordenacao por updated_at desc e id_amostra_oracle desc.

3. Limpar filtros

- Funcao: remover filtros e recarregar a lista.

4. Card de amostra

- Funcao: exibir em linha os principais dados da amostra.
- Dados visiveis: codigo/empresa, codigo/produto, numero da amostra, tipo, maquina, fornecedor, papel, duracao e gramatura.
- Organizacao: empresa em uma unica linha (nome com reticencias somente se exceder o espaco), produto na linha 2, apenas `#numero` no canto superior direito e demais dados em grade alinhada de tres colunas por duas linhas.
- Acao Ver detalhes: expande no proprio card observacoes e dados complementares de auditoria.
- Nos detalhes, a origem aparece como `ACOMPANHAMENTO` quando a amostra veio da GEACOMP e como `MANUAL` nos demais cadastros.
- Amostras de acompanhamento exibem tambem chave/ID de origem, sequencia, status, comprimento, largura e modelo concorrente quando informados.

Regras:

- Exibe total encontrado.
- Trata carregamento, erro e lista vazia.
- Acesso depende da configuracao por grupo feita pelo administrador.
- A consulta comum exibe cadastros manuais e acompanhamentos com status `CONCLUIDO`.
- Acompanhamentos `EM_ANALISE` e `IGNORADO` nao aparecem na lista nem no total encontrado.

## 7.1 Adicionar clientes pelo mapa (Rotas → Planejar)

No planejamento da rota (lista de Rotas → botao **Planejar** da rota), o botao **Adicionar pelo mapa** abre o mapa da carteira (cor por ultima visita; sem a visao financeira de valor de compra, que fica so no Dashboard). Clique nos pontos para selecionar (ou dê zoom e use "Selecionar o que esta na tela", ate 60; cores escondidas na legenda nao entram; clientes que ja estao na rota nao aparecem). O painel mostra os escolhidos na ordem sugerida de menor trajeto, cada um com o seu campo de **data da visita** (opcional; "Mesma data para todos" + **Aplicar** preenche todos e depois ajusta-se so os diferentes; sem data, entra sem data prevista); **Adicionar a rota** inclui todos no fim da rota, como pendentes (quem estava em pauta passa para "em rota"). Depois, **Ordenar por distancia** reorganiza a rota inteira.

## 8. Tela Dashboard

Tela: indicadores de negocio e produtividade.

**Carteira (topo, desde 24/11/2026)** - representante ve so a carteira dele; quem tem "Rotas de todos" (admin) ve tudo e pode filtrar por representante:
- **Cobertura**: clientes na carteira, % visitados em 30, 60 e 90 dias e quantos nunca foram visitados pelo Radar. Visita = rota marcada como "visitado" no Radar (data gravada automaticamente desde 24/11/2026; as antigas receberam a data da rota) **ou** acompanhamento do CIGAM com titulo VISITA ou VISITA TECNICA (acompanhamentos atualizados às 7h, 12h e 17h). Vale a mais recente. **Clique nos cards** para ver a lista: quem foi visitado, quando, por quem e a origem (Radar ou CIGAM); no card "Clientes na carteira", os nunca visitados. Clientes do exterior mostram o pais.
- **Compram e nao sao visitados ha +90 dias** (com acesso a Visao geral ou a Pedidos e notas do CIGAM): clientes que compraram nos ultimos 12 meses, ordenados pelo valor.
- **Sem visita ha +90 dias**: os demais clientes sem visita recente.
- **Oportunidades de compra** (abas): **Pararam de comprar** (cliente frequente, com 4 ou mais compras e uma a cada 60 dias ou menos, que esta sem comprar ha mais que o dobro do seu ritmo, no minimo 45 dias: alerta antes de virar parado), **Resultado da visita** (clientes visitados nos ultimos 90 dias, separados pela ultima visita em: **Sem pedido nem nota** (15 dias ou mais, nenhum pedido nem nota depois da visita; e o numero da aba), **Pedido em aberto** (pedido feito depois da visita e ainda nao faturado, com o valor para quem ve valores), **Faturou** (nota depois da visita) e **Visita recente** (menos de 15 dias, ainda sem resultado)), **Compra atrasada** (cliente com 3 ou mais compras, que comprou nos ultimos 90 dias e ja passou da proxima compra prevista pelo ritmo dele), **Parados +90 dias** e **Queda vs ano anterior** (quando houver 2 anos de notas).
- **O que conta como compra** (Dashboard, alertas da rota e Ficha CIGAM): so nota com faturamento (valor faturado maior que zero e nota de saida, mesmo criterio do BI de Faturamento). Remessa, amostra/demonstracao, retorno de conserto, outras saidas sem faturamento, nota cancelada, venda de ativo imobilizado e notas de entrada nao contam. Na aba Notas da ficha elas continuam na lista, com o selo **Sem faturamento**.
- **Mapa da carteira**: segue o filtro de Representante do topo e tem o filtro **Regiao (UF)** (inclui Exterior).
- Clientes do **exterior** aparecem no pais e na cidade corretos (localizacao pesquisada no cadastro e nos sites das empresas). Quando so foi possivel achar a cidade ou o pais, o balao do ponto avisa "local aproximado". Com Regiao = Exterior o mapa mostra o mundo.
- **Filtros salvos**: Representante, aba escolhida e UF do mapa ficam guardados neste navegador e voltam ao reabrir o Dashboard.
- **Valores (R$)** no Dashboard so aparecem para quem tem o acesso **Dashboard: mostrar valores** (Administracao → Acessos; padrao so admin). Sem ele, as listas continuam, sem os valores, e o mapa nao tem a opcao Valor de compra.
- Cada cliente tem os botoes **Ficha** (abre a ficha; o Voltar retorna ao Dashboard), **Rota** (escolhe uma rota aberta e inclui o cliente no fim da fila, como pendente) e **Pauta** (abre o cadastro de Clientes em Pauta com o cliente preenchido).
- **Mapa da carteira**: pontos coloridos pela ultima visita (verde ate 30 dias, amarelo ate 90, vermelho acima de 90 ou nunca). Clique na legenda para esconder/mostrar uma cor; clique num ponto para ver o cliente com os botoes Ficha, Rota e Pauta. O mapa abre enquadrado no Brasil; marque "enquadrar exterior" para incluir os clientes de fora.
  - **Cor por**: "Ultima visita" ou "Valor de compra" (roxo; ponto maior = comprou mais em 12 meses; cinza = sem compra).
  - No Dashboard o mapa e so para consulta. Para montar rota pelo mapa, use **Rotas → Planejar → Adicionar pelo mapa** (abaixo).
- **Atividade da equipe**: visitas por semana (12 semanas, pelas rotas marcadas como visitado), conclusao das rotas finalizadas (visitados / incluidos), cancelamentos, tabela por pessoa (visitas em 30 e 90 dias, cancelamentos, conclusao) e motivos de cancelamento. **Todo numero e clicavel** (cards, barras das semanas, celulas da tabela e motivos): abre a lista de clientes e rotas que gerou aquele valor (data, cliente, rota, pessoa, situacao e motivo) numa janela igual a dos paineis BI: ordena por coluna, exporta para Excel e fecha no X, clicando fora ou com Esc.

- Indicadores organizados em cards horizontais compactos, com icone, rotulo e valor.
- No desktop, os indicadores sao distribuidos em ate cinco colunas; no mobile, em duas colunas.
- Ranking por responsavel e rotas com pendencias aparecem em listas compactas na area inferior.

Acoes clicaveis:

1. Cartoes de status (Abertas, Fechadas, Em andamento, Finalizadas)

- Funcao: filtrar/abrir lista de rotas por status.

2. Rotas com pendencias (lista)

- Funcao: abrir diretamente a rota selecionada.

Também tem um grupo **Clientes em Pauta** com: cadastrados (total desde sempre), aguardando (ativos ou já numa rota esperando visita), atendidos, descartados, e o tempo médio até resolver um cadastro (em dias, contando da data do cadastro até ele ser atendido ou descartado).

## 9. Tela Rotas - Lista de rotas

Tela: listagem inicial e criacao de rotas.

Botoes e filtros:

1. - Criar rota

- Funcao: criar nova rota.
- Regras:
- Nome da rota obrigatorio.
- Para admin, responsavel pode ser selecionado.
- Para nao-admin, responsavel padrao e o proprio usuario.

2. Filtro responsavel (admin)

- Funcao: filtrar rotas por responsavel.

3. Filtro status

- Funcao: filtrar rotas por status.

4. Executar

- Funcao: abre rota na tela de execucao.

5. Planejar

- Funcao: abre rota na tela de planejamento.

6. Mapa

- Funcao: abre rota completa no Google Maps com waypoints.
- Regra: exige clientes na rota com coordenadas.

7. Excluir

- Funcao: remove rota e itens da rota.
- Regra: exige confirmacao.

## 10. Tela Rotas - Topo da rota aberta

Tela: cabecalho da rota selecionada.

Botoes:

1. Voltar para rotas

- Funcao: fecha rota atual e volta para lista.

## 11. Tela Rotas - Comunicacao WhatsApp

Tela: painel de aviso dentro da rota aberta.

Botoes:

1. Avisar proximo cliente

- Funcao: abre WhatsApp do proximo cliente pendente sem aviso registrado.
- Regras:
- Rota deve estar aberta na tela.
- Busca somente clientes pendentes sem aviso.
- Exige ao menos um contato sincronizado da empresa com celular ou telefone valido; antes do envio, o usuario escolhe o contato.
- Registro de envio considera abertura do WhatsApp como envio.

2. Ver historico

- Funcao: abre popup com historico de envios da rota.
- Regras:
- Mostra registros da tabela de historico da rota.
- Se nao houver registros, informa lista vazia.
- Se o grupo do usuario estiver com envio desativado, o botao de aviso fica bloqueado.

## 12. Tela Rotas - Execucao (aba Operacao)

Tela: andamento da rota e proximos clientes.

Barra superior de acoes:

1. Buscar cliente para adicionar

- Funcao: localizar cliente para adicionar na rota.

2. Fechar rota (status ABERTA)

- Funcao: fecha rota.
- Regra:
- Se nao houver pendentes, finaliza automaticamente.

3. Finalizar rota (status FECHADA ou EM_ANDAMENTO)

- Funcao: finalizar rota manualmente.
- Regra:
- Nao pode haver clientes pendentes.

4. Reabrir rota (status FINALIZADA)

- Funcao: reabrir rota finalizada.
- Regra:
- Reabre como FECHADA.

5. Reordenar rota

- Funcao: habilita/encerra modo de ajuste manual da sequencia.

6. Operacao / Manutencao

- Funcao: troca de aba da rota.

Painel Cliente Atual:

- Quando o cliente tem horario previsto definido no Planejamento, o painel
  exibe "Horario previsto" junto dos demais dados (endereco, cidade,
  telefone).

1. Marcar visitado

- Funcao: altera status do cliente para VISITADO.

2. Abrir Waze

- Funcao: abrir navegacao para cliente atual.

3. Acompanhamento

- Funcao: botao **Ficha**: abre a Ficha do cliente atual (mesma do botao Ficha do card). O Voltar retorna para a rota.

4. Cancelar

- Funcao: altera status do cliente para CANCELADO.
- Pede o motivo do cancelamento em texto livre (obrigatorio); sem motivo,
  o cancelamento nao e confirmado.
- O motivo fica visivel na Manutencao da Rota e tambem aparece na
  descricao do evento na agenda (Google Calendar/ICS).

Lista de Proximos Clientes:

- Quando o cliente tem horario previsto definido no Planejamento, a linha
  exibe um selo com o horario ao lado do status.

1. Primeiro aviso / Reenviar aviso

- Funcao: abrir WhatsApp para envio ao cliente da linha.
- Regra:
- Se cliente ainda nao possui aviso, o botao aparece como Primeiro aviso.
- Se cliente ja possui aviso na rota, o botao aparece como Reenviar aviso.
- Em ambos os casos, ao abrir WhatsApp o sistema registra evento no historico e atualiza dados de aviso da rota.
- Se o grupo do usuario estiver com envio desativado, o botao fica desabilitado.

## 13. Tela Rotas - Planejamento

Tela: preparacao da rota antes da execucao.

Botoes principais:

1. Reordenar rota

- Funcao: habilita/encerra ajuste manual de sequencia.
- Regras:
- Somente clientes pendentes podem ser reordenados.
- Clientes visitados ou cancelados mantem suas posicoes.
- Cada cliente pendente passa a exibir um seletor com as posicoes disponiveis
  na fila pendente.
- Ao escolher uma posicao ocupada, o cliente e movido para ela e os demais
  pendentes sao deslocados automaticamente.
- A fila pendente e normalizada sem duplicidades ou lacunas, iniciando depois
  dos itens que ja nao estao pendentes.
- O mesmo recurso esta disponivel no Planejamento, Operacao e Manutencao.

2. Ordenar por distancia

- Funcao: recalcula sequencia por distancia.
- Regras:
- Usuario escolhe origem numa janela com tres botoes: Usar minha localizacao atual, Buscar cidade ou cliente (nome ou codigo; cliente usa a coordenada dele). Vale tambem para Ordenar por distancia da rota.
- Exige clientes com coordenadas.
- Registra evento no historico textual da rota.

3. Fechar rota (status ABERTA)

- Funcao: fecha rota.

4. Finalizar rota (status FECHADA ou EM_ANDAMENTO)

- Funcao: finalizar rota.
- Regra: sem clientes pendentes.

5. Reabrir rota (status FINALIZADA)

- Funcao: reabrir rota conforme regra de status.

6. Adicionar (resultado da busca)

- Funcao: inclui cliente na rota.
- Regras:
- Permite incluir o mesmo cliente mais de uma vez na mesma rota.
- Cada inclusao representa uma visita independente e pode receber uma data
  prevista diferente, como uma visita hoje e outra amanha.
- O mesmo cliente nao pode ter duas visitas com a mesma data na mesma rota.
- Sequencia nova vai para o final.

7. Primeiro aviso / Reenviar aviso (por cliente da lista)

- Funcao: envio de WhatsApp por linha.
- Regras iguais a tela de Operacao.
- Se o grupo do usuario estiver com envio desativado, o botao fica desabilitado.

8. Remover

- Funcao: remove cliente da rota.
- Regra: exige confirmacao.

9. Data prevista

- Funcao: definir o dia planejado para visitar cada cliente da rota.
- A data pertence ao cliente dentro da rota, nao a rota inteira.
- O campo e opcional para manter compatibilidade com rotas antigas.
- Rotas finalizadas exibem a data sem permitir alteracao.
- Ao alterar a data, o sistema impede que o mesmo cliente fique agendado duas
  vezes para o mesmo dia na mesma rota.
- A data alimenta as secoes Hoje, Atrasados, Proximos dias e Sem data do
  Meu Dia.

10. Horario previsto

- Funcao: definir o horario estimado de chegada do tecnico em cada cliente
  da rota.
- Fica ao lado do campo Data prevista, na mesma linha do cliente.
- O campo e opcional e independente da data.
- Rotas finalizadas exibem o horario sem permitir alteracao.
- O horario definido aparece como selo na lista de clientes da rota.

11. Responsavel pela rota (admin)

- Funcao: trocar responsavel da rota.
- Regra: lista apenas usuarios ativos.

## 14. Tela Rotas - Manutencao

Tela: manutencao de itens da rota com foco em status e sequencia.

O status de cada cliente aparece como um selo colorido (verde = Visitado,
vermelho = Cancelado, laranja = Pendente), o mesmo padrao usado no
Planejamento. A troca de cor confirma visualmente a alteracao assim que o
botao e clicado, sem precisar recarregar a pagina.

Botoes por cliente:

1. Pendente
2. Visitado
3. Cancelado

- Funcao: alterar status do item da rota.
- Regras:
- Nao permite alterar cliente com rota ABERTA (deve fechar antes).
- Rota FINALIZADA exige reabertura para alteracoes.
- Sistema recalcula status da rota automaticamente:
- Sem pendentes: FINALIZADA.
- Com pendentes e com movimento: EM_ANDAMENTO.
- Com pendentes sem movimento: FECHADA.

4. Waze

- Funcao: abrir rota para cliente.

5. Remover (apenas rota ABERTA)

- Funcao: remover cliente da rota.

## 15. Tela Administracao (somente admin)

### 15.1 Importacao de clientes

Botoes:

1. Baixar modelo

- Funcao: baixar planilha modelo oficial de importacao.

2. Importar planilha

- Funcao: importar base completa de clientes.
- Regras:
- Processo substitui a base atual de clientes.
- Requer confirmacao explicita.
- Processa vinculos em clientes_representantes.
- Registra importacao na tabela de importacoes.

3. Atualizar coordenadas pendentes

- Funcao: processar geocodificacao dos clientes sem coordenadas.

### 15.2 Usuarios do sistema

Botoes:

1. Criar usuario / Atualizar perfil

- Funcao: criar ou editar perfil.
- Regras:
- Nome obrigatorio.
- E-mail obrigatorio e valido.
- Representante exige codigo_representante.
- Novo usuario exige senha provisoria com minimo 6.

2. Limpar

- Funcao: limpar formulario.

3. Atualizar lista

- Funcao: recarregar usuarios cadastrados.

4. Editar (na lista)

- Funcao: carregar dados do usuario no formulario. A tela sobe sozinha ate o formulario (com o
  nome em destaque "Editando ...") e o card fica marcado; ao salvar ou clicar em **Cancelar edição** (descarta sem gravar), volta para o card.
- Cada card mostra o **ultimo acesso** do usuario ("Nunca entrou" se ainda nao entrou) e quando a
  **senha foi definida** pela ultima vez (registrado a partir de 29/10/2026; antes aparece "—").
  Perfil sem conta de login aparece como "Sem login no Radar".
- Trocar o e-mail e salvar troca tambem o e-mail de login (o usuario passa a entrar com o novo e o
  "Atualizar senha" vai para ele).

5. Atualizar senha (na lista)

- Funcao: enviar e-mail de redefinicao de senha ao usuario.

6. Agenda (na lista)

- Funcao: abre um menu suspenso com acoes rapidas sobre o link pessoal de
  agenda (.ics) daquele usuario especifico:
  - Copiar link (copia o link `webcal://` e fecha sozinho);
  - Adicionar ao Google Calendar (abre o Google Calendar numa aba nova ja
    com a tela de "assinar esta agenda" preenchida - funciona so para
    Google Calendar; Outlook/Apple Calendar continuam exigindo colar o
    link manualmente);
  - Gerar novo link (invalida o anterior imediatamente, com confirmacao).
- Clicar em qualquer lugar fora do menu fecha ele sem executar nada.
- Nao ha opcao de "baixar o arquivo .ics" nem painel explicativo aqui -
  baixar/importar manualmente cria uma copia estatica que nunca se
  atualiza sozinha e pode duplicar eventos se a pessoa tambem assinar
  pelo link depois (o Google trata as duas formas como fontes diferentes,
  sem nenhuma relacao entre si); por isso o menu foi simplificado para so
  oferecer as duas acoes que resultam numa assinatura de verdade.
- Regra: gerenciar o link de agenda e uma funcao exclusiva do
  administrador; usuarios comuns nao tem acesso a essa tela, apenas aos
  botoes "Copiar link da agenda"/"Adicionar ao Google Calendar" no Meu
  Dia (secao 4, item 15), sempre da propria agenda.
- Uso tipico: o admin copia o link de um usuario (ex.: um tecnico) e
  envia por fora (WhatsApp, por exemplo) para a pessoa assinar no proprio
  calendario; o admin tambem pode assinar o link de qualquer usuario na
  propria conta Google/Outlook, como agenda adicional, para acompanhar a
  agenda de outra pessoa (ex.: acompanhar onde um tecnico especifico vai
  estar em cada dia).
- O link e baseado em um token secreto por usuario
  (`perfis.calendario_token`), sem exigir login do Google - funciona com
  qualquer email/calendario. O feed inclui todo o historico de visitas com
  data prevista definida (sem limite de data para tras ou para frente), de
  todas as rotas (qualquer status) em que aquele usuario e o responsavel.
  A descricao de cada evento traz a rota e o nome do tecnico responsavel,
  util quando o admin assina agendas de mais de um usuario no proprio
  calendario.
- Status da visita (Pendente/Visitado/Cancelado) aparece de forma
  explicita e legivel em cada evento - visitas pendentes ficam sem
  marcacao (titulo normal), mas visitas visitadas ou canceladas ganham um
  prefixo no proprio titulo do evento (ex.: "[Cancelado] Visita: Cliente
  X") e uma linha "Status: ..." na descricao. Isso atualiza sozinho a
  cada sincronizacao - se o tecnico marcar uma visita como cancelada ou
  visitada no Radar, o evento na agenda reflete isso na proxima
  atualizacao, sem precisar remover ou recriar o evento.
- Quando uma visita e cancelada, o evento nunca usa o campo estruturado
  `STATUS:CANCELLED` do padrao do calendario - varios apps (incluindo o
  Google Calendar) ocultam esses eventos por completo em vez de mostrar
  riscado, entao o Radar mantem o evento sempre visivel e usa o texto
  ("[Cancelado]" no titulo) para comunicar isso. Quando o tecnico informa
  um motivo ao cancelar, a descricao do evento ganha tambem a linha
  "Motivo do cancelamento: ...".
- O Google Calendar nao tem um botao de "atualizar agora" para agendas
  assinadas por link - ele busca a atualizacao sozinho, em um intervalo
  proprio (normalmente algumas horas, sem garantia). Clicar de novo no
  link "Adicionar ao Google Calendar" so forca uma busca imediata se a
  agenda ainda nao estiver na lista da pessoa; se ja estava assinada, e
  preciso remover e adicionar de novo para contar como assinatura nova.
- Cada visita vira um evento estavel (mesmo identificador sempre) -
  reimportar o arquivo atualiza o evento existente no calendario em vez
  de duplicar.

7. Agenda geral (todos os tecnicos)

- Botao ao lado do titulo "Usuarios cadastrados", abre o mesmo menu
  suspenso do item 6 (Copiar link, Adicionar ao Google Calendar, Gerar
  novo link), mas para um unico link que junta as visitas de **todos os
  tecnicos** (nao filtra por responsavel) - pensado para diretores/gestores
  acompanharem tudo num lugar so, sem precisar assinar um link por pessoa.
- Cada evento mostra a rota e o nome do tecnico responsavel na descricao,
  para identificar de quem e a visita ao ver o cliente.
- O link nao usa o token de nenhum usuario especifico - fica guardado
  numa configuracao propria (`configuracoes_agenda_geral`), justamente
  para que gerar um novo link pessoal de um usuario (item 6) nunca quebre
  o link geral, e vice-versa.
- Mesmas regras do link individual: historico completo sem limite de
  data, visitas canceladas aparecem marcadas como canceladas, e reimportar
  atualiza os eventos existentes em vez de duplicar.
- Gerenciar (ver, copiar, baixar, gerar novo) tambem e exclusivo do
  administrador.

### 15.3 Configuracao de WhatsApp por grupo

Botoes:

1. Habilitar/desabilitar por grupo (admin, tecnico, representante)

- Funcao: definir se o grupo pode enviar aviso de visita por WhatsApp nas rotas.

2. Salvar configuracao de grupos

- Funcao: persistir as permissoes de envio no banco.

3. Atualizar configuracao

- Funcao: recarregar as regras atuais salvas no banco.

### 15.4 Configuracao de Amostras por grupo

Botoes:

1. Habilitar/desabilitar por grupo (admin, tecnico, representante)

- Funcao: definir se o grupo visualiza o menu Amostras e o atalho nos cards de clientes.

2. Salvar acesso a Amostras

- Funcao: persistir as permissoes de acesso no banco.
- Regra: depende da migration de configuracao de Amostras estar aplicada no banco remoto.

3. Atualizar acesso

- Funcao: recarregar as regras atuais salvas no banco.

### 15.5 Promocao Veste Phenix - 30 anos (somente admin)

Tela acessada pelo item "Promocao 30 anos" do menu, visivel apenas para o
perfil admin.

A inscricao dos participantes acontece fora do Radar, em pagina publica sem
login, hospedada no mesmo dominio; o Supabase do projeto e usado apenas para
gravar os cadastros (via Edge Function dedicada) e nao aplica as regras de
acesso por perfil do restante do sistema.

A tela tem duas abas no topo: **Promocao** (descrita nesta secao) e
**Cadastros de produtos** (relatorio da feira, ver 15.6).

A aba Promocao segue a ordem: apuracao e manutencao de testes no topo,
resumo e tabela de inscricoes na sequencia.

Areas e botoes:

1. Apuracao pela Loteria Federal

- Campos: numero apurado e data da extracao.
- Funcao: registra oficialmente o resultado do sorteio.
- Regra: seleciona a inscricao valida com menor diferenca absoluta para o
  numero apurado; em caso de empate, vence a inscricao valida mais antiga.
  A inscricao vencedora passa para o status contemplada e o resultado fica
  registrado para auditoria.
- So pode existir um contemplado por vez: se ja houver uma inscricao
  contemplada ativa, a apuracao e recusada ate que ela seja revertida.
- Exige confirmacao explicita antes de executar, pois a apuracao e definitiva.
- O card de resultado mostra numero, diferenca e, somente quando houve
  empate na diferenca, a data/hora de inscricao da vencedora e quantas
  inscricoes empataram (assim fica claro ate qual criterio foi necessario
  para decidir).

2. Reverter apuracao (teste)

- Aparece junto do card de resultado logo apos uma apuracao.
- Funcao: devolve a inscricao contemplada para o status valida.
- Regra: so reverte apuracao cujo vencedor seja uma inscricao de teste;
  inscricoes reais nunca podem ser revertidas por aqui. A apuracao nunca e
  apagada, apenas marcada como revertida (data e usuario) para auditoria.

3. Reverter todos os contemplados de teste

- Bloco "Manutencao de testes".
- Funcao: reverte de uma vez todos os contemplados de teste ainda ativos,
  mesmo que o resultado nao esteja mais na tela (por exemplo apos atualizar
  a pagina ou apos varios cliques acidentais em Realizar apuracao).
- Regra: mesma protecao do item anterior (nunca afeta inscricoes reais;
  mantem o historico de apuracoes para auditoria).

4. Limpar inscricoes de teste

- Bloco "Limpeza de inscricoes de teste".
- Funcao: remove definitivamente as inscricoes feitas em modo teste.
- Regra: nunca afeta inscricoes reais; cada remocao fica registrada na
  auditoria automaticamente (trigger da tabela).

5. Resumo de inscricoes

- Mostra o total de inscricoes e o total com status valida.

6. Exportar Excel

- Funcao: baixa planilha com todas as inscricoes (numero da sorte, dados do
  participante, status e datas de auditoria).

### 15.6 Cadastros de produtos da feira (somente admin)

Aba **Cadastros de produtos** dentro do item "Promocao 30 anos" do menu.
Mostra as necessidades de maquinas registradas pelos representantes no app
da feira (ver secao 24). So administradores ativos enxergam esses dados;
para os demais perfis a lista vem vazia, por regra do proprio banco de dados.

Areas e botoes:

1. Indicadores: total de cadastros, quantidade de empresas diferentes e
   quantos cadastros estao sem comprimento ou largura (fica amarelo quando
   ha algum).
2. Busca: procura por empresa, contato, maquina, representante, e-mail ou
   telefone.
3. Filtros: tipo de papel (Tissue/Marrom) e produto (a lista de produtos se
   ajusta ao papel escolhido).
4. Tabela: data, empresa com contato e telefone, maquina, produto (com
   papel, modelo e posicao), comprimento x largura ("nao informado" quando
   falta) e quem cadastrou. Clicar numa linha abre os detalhes: e-mail,
   todas as medidas, durabilidade, velocidade da maquina e informacoes
   adicionais.
5. Atualizar: recarrega a lista (cadastros feitos na feira aparecem na hora).
6. Exportar Excel: baixa planilha com todos os campos dos cadastros
   **filtrados** na tela.

## 16. Regras de negocio consolidadas

1. Regra de visibilidade por perfil

- admin: acesso amplo.
- representante: clientes filtrados por vinculo de representante.

2. Regra de status da rota

- ABERTA: fase de montagem.
- FECHADA: rota travada para iniciar execucao.
- EM_ANDAMENTO: existe movimento (visitado/cancelado) e ainda ha pendentes.
- FINALIZADA: sem pendentes.

3. Regra de finalizacao

- Nao finaliza manualmente com pendentes.
- Pode finalizar automaticamente ao fechar rota sem pendentes.

4. Regra de comunicacao WhatsApp

- Primeiro aviso e reenvio abrem WhatsApp e registram evento.
- Historico por evento e mantido por rota.
- Consideracao operacional atual: abrir WhatsApp conta como envio.
- O envio pode ser habilitado ou desabilitado por grupo de usuario no painel administrativo.

5. Regra de acesso a Amostras

- Menu Amostras e atalho no card de cliente dependem da permissao do grupo no painel administrativo.
- O atalho do card de cliente abre Amostras com filtro inicial pelo cliente.

6. Regra de proximidade

- Busca por geolocalizacao e raio configuravel.
- Somente clientes com coordenadas entram no calculo.

7. Regra de importacao administrativa

- Importacao e do tipo completa (substitui base atual).
- Modelo padrao deve ser usado para reduzir erros.

8. Regra de legibilidade visual

- Titulos e campos de busca nas telas internas usam contraste escuro para facilitar a leitura.

9. Regra de cabecalho de contexto

- As telas internas principais exibem um cabecalho com icone, titulo e descricao no mesmo padrao visual da tela Rotas.

## 17. Tela Pesquisa de Rotas (somente admin)

Tela: busca de clientes dentro de qualquer rota, uma linha por
cliente-agendado (nao por rota inteira). Complementa a tela Rotas, que so
lista rotas completas.

Acesso: somente administrador. Item "Pesquisar rotas" no menu lateral,
logo abaixo de "Rotas".

Busca rapida (sempre visivel, no topo):

1. Buscar

- Texto livre: nome do cliente, codigo, cidade ou nome da rota.

2. Atalhos de periodo

- Botoes "Hoje", "Esta semana" e "Este mes" preenchem sozinhos o
  intervalo de data prevista (equivalente a preencher "Data prevista
  de/ate" manualmente dentro de "Mais filtros").

3. Imprimir lista

- Gera um relatorio com cabecalho da marca Phenix (abre o dialogo de
  impressao do navegador, de onde da para escolher uma impressora ou
  "Salvar como PDF") com todos os resultados que estao sendo exibidos no
  momento, respeitando todos os filtros aplicados (inclusive os de "Mais
  filtros"). O relatorio mostra data/hora de geracao, um resumo dos
  filtros aplicados e uma tabela com cliente, codigo, cidade/UF, rota,
  responsavel, status (colorido), data prevista e quem incluiu.

"Mais filtros" (painel recolhivel - clique para abrir/fechar; mostra um
numero ao lado quando ha algum destes filtros aplicado, mesmo fechado):

4. Status do cliente

- Todos / Pendente / Visitado / Cancelado.

5. Status da rota

- Todas / Aberta / Fechada / Em andamento / Finalizada.

6. Responsavel pela rota

- Lista todos os usuarios ativos.

7. Incluido por

- Lista todos os usuarios ativos. Mostra quem adicionou aquele cliente na
  rota - pode ser diferente do responsavel pela rota (ex.: admin incluindo
  cliente na rota de um tecnico).

8. Cidade/UF

- Texto livre, busca na cidade e na UF do cliente (separado do campo
  "Buscar" para filtrar so por localidade sem precisar saber o nome do
  cliente).

9. Nome da rota

- Texto livre, busca so pelo nome/apelido da rota. Ao digitar, sugere os
  nomes de rota ja existentes (autocomplete nativo do navegador).

10. Data prevista de / ate

- Filtra pelo intervalo da data prevista de visita. Os atalhos de periodo
  (item 2) preenchem estes dois campos automaticamente.

11. Limpar filtros

- Volta todos os filtros ao padrao (sem nenhum aplicado), inclusive os da
  busca rapida.

Cada resultado aparece como um cartao resumido (cliente, rota, cidade,
selo de status, data e horario previstos). Ao tocar no cartao ("Detalhes"),
expande mostrando status da rota, responsavel, sequencia, quem incluiu o
cliente e quando, o botao "Abrir rota" (leva direto para a rota) e o botao
"Imprimir roteiro" - gera, tambem com o cabecalho da marca Phenix, uma
folha de roteiro so daquela rota (sequencia numerada, cliente, endereco
completo, telefone, data/horario previstos e, se cancelado, o motivo),
pensada para o tecnico levar impressa ou salvar como PDF.

## 18. Instalacao como aplicativo (PWA)

O Radar de Clientes pode ser instalado no celular como um aplicativo -
ganha um icone na tela inicial e abre em tela cheia, sem barra de
endereco do navegador, sem precisar digitar a URL toda vez.

Como instalar:

1. Android (Chrome): abra o Radar pelo navegador, toque no menu (tres
   pontinhos) e escolha "Instalar aplicativo" (ou "Adicionar a tela
   inicial") - as vezes o Chrome ja sugere isso sozinho com um banner.
2. iPhone/iPad (Safari): abra o Radar no Safari, toque no icone de
   compartilhar (quadrado com seta para cima) e escolha "Adicionar a
   Tela de Inicio". Precisa ser pelo Safari - outros navegadores no iOS
   nao suportam essa instalacao.
3. Depois de instalado, o icone do Radar aparece normalmente entre os
   outros aplicativos do celular. Abrir por ali entra direto, sem passar
   pelo navegador.

Regras:

- Atualiza sozinho: sempre que o app for aberto com internet, ele busca a
  versao mais nova automaticamente - nao precisa desinstalar/reinstalar
  para pegar atualizacoes.
- O login continua sendo o mesmo (e-mail e senha cadastrados) - instalar
  como aplicativo nao muda nada sobre contas de acesso.
- Nao funciona totalmente offline: o aplicativo abre rapido mesmo sem
  internet, mas as informacoes de clientes, rotas etc. continuam
  precisando de conexao (vem do banco de dados na hora).

Dois aplicativos no mesmo site (desde 2026-09-25):

| Aplicativo | Endereco para instalar | Icone |
| --- | --- | --- |
| Radar Clientes | `radarphenix.pages.dev/radar/` | azul claro com a marca Phenix |
| Veste Phenix (feira) | `radarphenix.pages.dev/feira/veste-phenix` | azul-escuro com "VESTE" |

- Os dois podem ser instalados no mesmo aparelho, cada um com seu icone.
  Entrar por `radarphenix.pages.dev` leva automaticamente ao Radar.
- Na janela de instalacao aparece so o nome do site
  (`radarphenix.pages.dev`), nao o endereco completo; o que importa e o
  nome e o icone do app mostrados na janela.
- Computador: instalar pelo Chrome ou pelo Edge (icone de instalar na barra
  de endereco). O Firefox nao instala dois apps do mesmo site.
- Problemas comuns:
  - Android parado em "Instalando...": a instalacao passa pela Play Store,
    que pode estar configurada para baixar so no Wi-Fi. Ligue o Wi-Fi ou,
    na Play Store, Configuracoes -> Preferencias de rede -> Preferencia de
    download de apps -> Qualquer rede.
  - Aparece "Abrir no app" em vez de "Instalar": ficou uma instalacao
    antiga. Remova os apps, apague os dados do site no navegador
    (Configuracoes do site -> radarphenix.pages.dev -> Limpar e redefinir),
    feche o navegador e instale de novo, primeiro o Veste Phenix e depois o
    Radar.
  - Alternativa que sempre funciona no celular: menu do Chrome ->
    Adicionar a tela inicial -> Criar atalho.

## 19. Governanca de documentacao

1. Este manual deve ser atualizado sempre que houver alteracao funcional aprovada no sistema.
2. O arquivo de contexto do projeto tambem deve ser atualizado no mesmo bloco de entrega.
3. O backup local pre-alteracao deve ser mantido conforme regra operacional.

## 20. Devoluções na consulta de comissões

O Radar é somente consultivo. Ele recebe apenas devoluções já analisadas e aceitas no MW Comissões. **Estorno pago** mostra o valor efetivamente descontado de comissões já pagas; **Futuro cancelado** mostra comissões que deixaram de ser devidas antes do pagamento. Devoluções pendentes ou com cobrança mantida não geram desconto no Radar.

## 21. Acesso à aba Comissões (status: em revisão, não publicado)

O menu "Comissões" só aparece para dois perfis:

- **Administrador**: sempre vê, com o seletor "ver como representante" dentro da própria tela de Comissões.
- **Representante marcado como piloto**: um administrador ativa a caixa "Piloto do menu Comissões" na edição do usuário (Administração > Usuários do sistema). Só esse representante específico vê o menu quando loga com a própria conta - não é simulação, é acesso real e individual, liberado com cautela enquanto a funcionalidade está em avaliação.

Outros representantes não veem o menu nem a aba, mesmo que tenham código de representante configurado.

### Lista "a receber/pago"

O filtro de mês nessa lista segue a mesma regra da tela "Lançamentos financeiros" do MWComissoes: título **em aberto** aparece no mês do **vencimento**; título **já pago pelo cliente** aparece no mês em que foi **liquidado**, mesmo que o vencimento seja de outro mês (nesse caso a linha mostra "Liquidado em" abaixo do vencimento). Não é o que foi vendido naquele mês. A coluna "Mês origem" mostra separadamente em que mês a nota foi emitida.

Quando o cliente paga um título com atraso, os **juros e a multa recebidos** também geram comissão. Eles aparecem como uma linha à parte da mesma nota, com o aviso "Juros e multa recebidos do cliente" abaixo do nome do cliente, no mês em que foram recebidos. Essa linha entra na comissão do mês e na "Base de comissão" da lista, igual ao rodapé "Base da comissão" do MWComissoes. O que os juros e a multa **não** alteram é a base de vendas que define a faixa/percentual do mês (metas e histórico anual), que continua só com o faturamento das notas.

Quando a base de uma parcela tiver sido reduzida manualmente no MW
Comissões para compensar um adiantamento antigo, a nota continua aparecendo
como uma comissão normal. Abaixo do cliente aparece o **Motivo** informado
pelo financeiro e, abaixo do valor da comissão, aparecem o valor **Antes**
da redução e o **ajuste** negativo aplicado. Essa redução afeta somente a
parcela indicada; não reduz as vendas usadas para determinar a faixa/meta
mensal do representante.

### Histórico anual

Aqui sim a competência é pela **emissão** da nota, porque é o que define a faixa de comissão do mês. Quando uma devolução posterior reduz a base de vendas de um mês já fechado, aparece a linha "Base válida após devoluções posteriores".

Desde 19/11/2026, **cada card mostra só o que as notas daquele mês geraram** (vendas, faixa, comissão, fixo e "Total comissão + fixo", que também fica no topo do card). A devolução não é mais subtraída do card: ela muda o que ele recebe nos vencimentos, não o que as vendas do mês renderam. No mês em que uma devolução foi descontada, o card traz só um aviso: "Devolução descontada nos vencimentos deste mês: R$ X ... veja o Resumo do ano".

No fim do histórico fica o **Resumo do ano**:

- Faturado no ano e Comissão + fixo gerados pelas vendas (a soma dos cards);
- **(−) Devoluções ocorridas no ano**, uma por linha, numeradas: nota de origem e cliente, mês da venda de origem, data e nota da devolução, quanto foi recuperado de comissão já paga (e em que mês foi descontado), quanto foi reduzido de lançamentos pendentes e, se a venda de origem caiu de faixa, o aviso de que o valor inclui o ajuste nas demais notas daquele mês;
- Total de devoluções e **(=) Comissão total do ano**.

A devolução entra no resumo do **ano em que aconteceu**, mesmo que a venda seja do ano anterior (a linha mostra "Venda de dezembro/2025").

Na visão **Toda a equipe** (administrador), "Vendas emitidas" e "Vendas líquidas" usam o total da empresa: uma nota com dois representantes conta uma vez só, igual ao Painel BI e ao MW Comissões. Na visão de um representante a nota compartilhada continua contando inteira para ele, porque vale para a meta de cada um (07/10/2026).

### Parcelas retidas ("Pagar" desmarcado no MW Comissões)

Regra de 07/10/2026 - visão micro (representante) x macro (gestor):

- **Representante**: a parcela retida não existe para ele - não aparece na lista, não soma nos totais, não aparece no card do Meu Dia, e a comissão dela também não entra no "Total comissão" do Histórico nem no Resumo do ano. O banco nem envia essa linha para a conta dele.
- **Administrador** (aba Comissões): a parcela aparece em cinza com a situação **Retida** e a comissão **riscada** (a comissão que ela teria), fora dos totais, com o total retido destacado acima da lista. No Histórico aparece a linha "Retida no MW Comissões (já fora do total, oculta ao representante)".

Desmarcar o Pagar depois de revisado também tira a parcela da tela do representante na próxima sincronização, sem aviso.

### Card de comissão no Meu Dia

Representante-piloto vê, no topo da tela Meu Dia, três gráficos lado a lado dos últimos 6 meses: **Sua comissão** (prevista, com barra de progresso até a próxima faixa quando aplicável), **Faturamento** (vendas líquidas) e **Comissões a receber** (lançamentos do mês - pelo vencimento, ou pela liquidação quando o título já foi pago - com comissão ainda não paga - mesma regra da lista "a receber", não é a diferença entre previsto e pago da competência). Passar o mouse (ou navegar por teclado) numa barra mostra o valor daquele mês.

Quando um **administrador** usa o seletor "Meu Dia de" para ver o dia de outro usuário, esse card também passa a mostrar os gráficos da pessoa selecionada (se ela for representante-piloto) - é a única tela do sistema em que escolher outro usuário no Meu Dia também troca o conteúdo financeiro exibido. Em qualquer outra tela (Clientes, Rotas, Administração), o admin continua vendo com seus próprios direitos, independentemente de quem estiver selecionado no Meu Dia.

## 22. Clientes em Pauta

Lista compartilhada de clientes sinalizados manualmente por quem precisa de atenção (qualquer perfil pode cadastrar - representante só dentro da própria carteira). Cada cliente entra com um nível de criticidade, do mais urgente pro mais oportunístico:

1. **Urgente**
2. **Crítico**
3. **Importante**
4. **Aproveitamento de rota** - não é urgência, é "vale a pena visitar se a rota passar perto"

### Como cadastrar

- Na tela **Clientes**, cada cartão tem um botão **Pauta** (fica **Em Pauta**, em destaque, quando já cadastrado). Clicar abre uma janela pedindo o nível de criticidade e uma observação opcional. Se o cliente já estiver em pauta, o mesmo botão abre a janela em **modo edição**, já com os dados atuais preenchidos.
- Na tela **Meu Dia**, o painel "Clientes em Pauta" (coluna da direita) tem um botão **Cadastrar** que leva direto pra tela Clientes para escolher o cliente, e um botão **Ver todos** que abre a tela de gestão completa.

### Tela "Clientes em Pauta" (ver e gerenciar)

Um item novo no menu lateral (com um contador vermelho mostrando quantos estão aguardando) abre a lista completa:

- **Busca** por nome, código, cidade ou UF, e **filtro por nível** de criticidade.
- Cada card mostra o cliente, o nível, a observação (se houver) e **quem cadastrou e há quantos dias** - fica com um destaque visual quando passa de 15 dias aguardando, pra não ser esquecido.
- Botão **Editar** abre a mesma janela de cadastro, já preenchida, para trocar o nível ou a observação.
- Botão **Remover** tira o cliente da pauta sem precisar de rota:
  - se foi **você quem cadastrou**, só pede uma confirmação simples;
  - se foi **outro usuário**, exige uma **justificativa por escrito** antes de remover - fica registrada no histórico.
- Checkbox **Mostrar histórico** revela os clientes já atendidos ou removidos, com a data e (quando for o caso) o motivo da remoção.

### Como a lista se comporta sozinha

- Um cliente em pauta some da lista assim que é **incluído numa rota** - ele não fica sendo sugerido de novo enquanto já está esperando visita em outra rota.
- Se ele for **removido da rota** antes de ser visitado (por engano, por exemplo), volta pra lista automaticamente, sem perguntar nada.
- Quando a visita é **concluída** (status Visitado), o cliente é dado como atendido e sai da lista em definitivo.
- Quando a visita é **cancelada**, além do motivo do cancelamento (já obrigatório), o sistema pergunta se o cliente deve voltar pra lista de pauta - responder "sim" o devolve como aguardando; "não" encerra esse ciclo (fica registrado no histórico, mas não volta a ser sugerido).

### Sugestões ao montar uma rota

Ao adicionar um cliente na rota (telas de Planejamento e Execução), aparece acima da busca um painel **"Clientes em pauta próximos"** com:

- os clientes em pauta do **mesmo estado** do cliente que acabou de ser adicionado, ordenados por criticidade;
- logo abaixo, clientes em pauta de **outros estados dentro de 300 km**, também ordenados por criticidade.

O painel sempre mostra uma linha dizendo **com base em qual cliente** as distâncias foram calculadas: normalmente é o último cliente que você adicionou; se você remover um cliente da rota, a base passa a ser o cliente mais recente que ainda restou nela. Quando não há nenhuma sugestão por perto, o painel mostra essa mensagem em vez de simplesmente sumir.

Cada sugestão tem um botão **Adicionar** que já inclui o cliente na rota que está sendo montada, sem precisar buscar manualmente.

### Consultar toda a pauta na tela de Planejamento

Enquanto o painel automático de sugestões não tem nada pra mostrar (por exemplo: antes de adicionar o primeiro cliente à rota), aparece na linha de ações do Planejamento (ao lado de "Reordenar rota"/"Ordenar por distância"/"Fechar rota") o botão **Clientes em Pauta** - abre uma lista com **todos** os clientes em pauta ativos, ordenados por criticidade, sem depender de estar perto de algum cliente já adicionado. Cada um tem seu botão **Adicionar**. Clicar de novo no botão ("Ocultar clientes em pauta") fecha a lista. Assim que o painel automático tiver alguma sugestão pra mostrar, esse botão desaparece - ele é só um substituto pra quando não há nenhuma sugestão automática.

### Alerta de cliente preso numa rota que não fecha

Se um cliente entra numa rota (status **Em rota**) e essa rota fica **15 dias ou mais** sem ser finalizada, a tela "Clientes em Pauta" mostra um aviso no topo com a quantidade de clientes nessa situação, e cada card afetado mostra "rota parada há X dias, ainda não finalizada" junto com o nome da rota - um jeito de perceber quando uma visita programada foi esquecida numa rota que nunca foi fechada.

## 23. Painel BI (somente admin)

Tela nova no menu lateral ("Painel BI", visível só para administrador), com uma visão consolidada de toda a equipe de vendas a partir dos dados de comissões - diferente da tela **Comissões**, que mostra o detalhe de um representante por vez, o Painel BI sempre soma a equipe inteira.

### Filtro

Um único filtro de **Mês/Ano** no topo, que atualiza todos os indicadores e gráficos da tela ao mesmo tempo.

### O que a tela mostra

- **Indicadores do mês**: vendas líquidas, comissão prevista, custo de comissão (comissão dividida pelas vendas, em %) e quantidade de representantes ativos - cada um comparado com o mês anterior (seta verde para cima quando é uma variação boa, vermelha para baixo quando não é; no custo de comissão, "bom" é o percentual cair, não subir).
- **Tendência de vendas líquidas** e **tendência de custo de comissão** - dois gráficos de linha lado a lado, sempre mostrando os últimos 12 meses até o período selecionado.
- **Ranking de representantes** - gráfico de barras com todos os representantes do mês, com botão para ordenar por vendas líquidas ou por comissão.
- **Distribuição por faixa de meta** - quantos representantes estão em cada faixa de comissão no momento.
- **Devoluções por mês** - valor devolvido, mês a mês, nos últimos 12 meses.
- **Top 10 clientes por comissão** - os clientes que mais geraram comissão no mês selecionado.
- **Comissão retida** (indicador) e **Parcelas retidas** (tabela, quando houver): comissão das parcelas com "Pagar" desmarcado no MW Comissões, pelo mês de emissão da nota - representante, NF/parcela, cliente, vencimento, situação do título, base, % e comissão retida. Esse valor já está fora da "Comissão prevista" do mês (07/10/2026) e o representante não o vê.

Passar o mouse (ou navegar com Tab e as setas do teclado, nos gráficos de linha) sobre qualquer ponto ou barra mostra o valor exato numa caixinha. Todo gráfico tem um botão **Ver como tabela**, que troca o desenho por uma tabela com os mesmos números - útil para conferência ou para quem prefere números a gráfico.

### Ver o detalhe de cada número (09/10/2026)

Clicar num indicador ou numa barra abre uma janela com o que forma aquele número (mesma janela do Painel BI - Faturamento: ordena por coluna, **Exportar Excel**, fecha com Esc ou X):

- **Vendas líquidas**, **Comissão prevista**, **Custo de comissão** e **Representantes ativos**: tabela por representante (modalidade, vendas brutas, devoluções, vendas líquidas, % de comissão, comissão prevista, custo em % das vendas, retida). O total da janela é o do indicador. Se uma nota tiver mais de um representante, ela conta para cada um, e a janela avisa que o total da empresa desconta a repetição.
- **Comissão retida**: as parcelas com "Pagar" desmarcado.
- **Barra do ranking**: as parcelas das notas do representante no mês. A comissão prevista do resumo inclui também valor fixo e ajustes de faixa, por isso pode ser maior que a soma das parcelas.
- **Barra da faixa de meta**: os representantes daquela faixa.
- **Barra de devoluções**: as parcelas de devolução daquele mês.
- **Barra do Top 10 clientes**: as parcelas do cliente que formam o valor da barra.
- Clicar num mês dos gráficos de tendência muda o filtro para aquele mês.

### Impressão

Botão **Imprimir painel** no topo gera uma versão para impressão/PDF só com os indicadores e gráficos, sem o menu nem os filtros.

## 24. Painel BI - Faturamento, Recebimentos e Pagamentos

No grupo **Gestão e Análise**, o submenu **Painel BI** reúne **Comissões**, **Faturamento**, **Recebimentos** e **Pagamentos** (desde 24/11/2026 separados; cada um com seu acesso em Administração → Acessos, no início só admin).

- **Faturamento**: parte comercial (previsão × faturado, etapas, rankings, pedidos e notas do período).
- **Recebimentos**: contas a receber (previsto × recebido por vencimento, a receber por semana fechada de segunda a domingo nas próximas 8 semanas, começando na semana atual, títulos do período, carteira vencida por faixa, maiores devedores; a opção **Não exibir vencidos do exterior**, nos filtros do topo, vem marcada e tira de toda a tela (cards, previsão, gráficos, carteira vencida, devedores, exportação e alertas) os títulos vencidos de clientes com UF EX) e **Pontualidade e alertas**: % pago em dia, atraso médio, prazo médio de recebimento (emissão até a baixa), **vencidos há mais de 90 dias sem baixa** (conferir com o financeiro) e pontualidade por cliente. **Recebimentos por representante** (representante da nota do título): em aberto, vencido, % vencido, atraso medio dos vencidos, % pago em dia e atraso ao pagar no periodo; clique na linha para ver os titulos vencidos. Quadro **Por banco (portador)**, logo abaixo dos cards de Caixa: para cada banco (portador do lançamento no financeiro), previsto, recebido, % recebido e **falta receber** (vencido + a vencer) dos títulos que vencem no período; clique na linha para ver os títulos. A lista de títulos ganhou a coluna **Banco (portador)**. Botão **Exportar vencidos** (inclui a aba Por banco).
- **Pagamentos** (dados ao vivo do CIGAM, botão **Atualizar**): a pagar no período, pago no período, vencido em aberto, vence nos próximos 30 dias, pontualidade, **fluxo de caixa projetado** em 12 semanas fechadas de segunda a domingo (a semana atual soma de hoje em diante; o que já venceu aparece à parte) (a receber × a pagar em aberto, saldo da semana e acumulado; opção de incluir ou não as previsões lançadas no CIGAM), maiores fornecedores em aberto e gasto por conta financeira. No fluxo de caixa, **Exportar Excel** gera as abas Fluxo (semanas e vencidos fora da conta) e Lançamentos (o que compõe cada semana). Filtro por fornecedor, histórico ou conta.
- Atenção: pontualidade e "pago/recebido" usam a **data da baixa no CIGAM**. Pagamento ou recebimento ainda não baixado aparece como vencido.

### Ver os documentos de cada número

Clique em qualquer card (Previsão, Faturado bruto, Devoluções, Faturado líquido, Atingimento, etapas, Caixa), numa barra dos rankings ou das faixas de atraso, ou num cliente da tabela de maiores saldos vencidos. Abre uma janela com as notas, os pedidos ou os títulos que formam aquele número. O total da janela é sempre igual ao número clicado. Na janela, clique no título de uma coluna para ordenar, e use **Exportar Excel** para levar a lista. Para fechar, use **Esc**, o **X** ou clique fora da janela.

### Filtros

Os filtros ficam em duas linhas:

- **Período**: atalhos **Mês atual**, **Mês anterior**, **Trimestre**, **Semestre** e **Ano** (pegam o período inteiro, para a previsão aparecer completa), ou datas livres em **De/Até**. Clicar num mês do gráfico anual também seleciona aquele mês.
- **Recortes**: cliente, representante e situação na lista (detalhados abaixo). **Limpar recortes** volta tudo.
- **Cliente**: digite parte do nome ou o código.
- **Representante**: representante do pedido (para pedidos) e da nota fiscal (para notas). "Sem representante" é a venda sem representante (código 000000). Para contas a receber, vale o representante da nota do título.
- **Situação na lista**: filtra a lista de documentos (Em negociação, Aguardando aprovação, Carteira aprovada, Faturado, Não previsto, Devolução, Suspenso/cancelado).
- Cliente e representante valem para todo o painel: cards, gráficos, rankings, contas a receber e lista.
- Abaixo dos filtros aparece **"Dados do CIGAM sincronizados em ..."**, a data da última carga do `MWFaturamentoSync`. Os números refletem o CIGAM naquele momento.

### Comercial

O controle do item de pedido no CIGAM define a etapa:

| Etapa | Controles | Entra na previsão? |
| --- | --- | --- |
| Em negociação | 10 Prospect/contato, 20 Orçamento | Sim |
| Aguardando aprovação | 15 Pendente | Sim |
| Carteira aprovada | 30 Aprovado, 34/35/36 Produção, 38 Liberado p/ faturamento, 40 Faturado parcial | Sim |
| Faturado | 50 | Sim |
| Suspenso/cancelado | 85, 90, 95 | Não |

- **Previsão de faturamento**: itens de pedido (valor com IPI) com data de previsão no período, em todas as etapas menos suspenso/cancelado. Os cards de **Previsão por etapa** mostram quanto dela já foi faturado (**Previsto já faturado**, controle 50), quanto está aprovado, aguardando aprovação ou em negociação. A soma dos quatro é igual à previsão.
- **Previsto já faturado** e **Faturado bruto** são números diferentes. O primeiro é o valor dos pedidos **previstos no período** que já estão no controle 50. O segundo é o valor das **notas emitidas no período**, que inclui notas sem pedido e notas de pedidos previstos em outros meses.
- **Faturado bruto**: notas de saída do período, pelo total da nota com IPI (o mesmo valor do CIGAM, dos títulos a receber e da base de comissão).
- **Devoluções**: notas de devolução de venda do período (entrada com CFOP 1201, 2201 ou 3201, mesma regra do MWComissoes), com IPI, pela data da devolução.
- **Faturado líquido** = bruto − devoluções. É o número principal. Logo abaixo, a comparação com o período anterior e com o mesmo período do ano anterior, ambos no líquido. A comparação vai só até hoje nos dois lados: em 09/10, compara 01 a 09/10 com 01 a 09/09.
- Notas e pedidos cancelados ou excluídos no CIGAM somem do painel no sync seguinte, porque ao cancelar uma nota o CIGAM apaga o movimento dela. Pedidos com controle 85, 90 ou 95 ficam fora da previsão.
- **Atingimento da previsão**: quanto da previsão do período já está faturado (controle 50).
- **Ticket médio por nota** (na linha abaixo dos cards): faturado bruto ÷ número de notas.
- **Faturado de previsão de outros períodos**: nota emitida no período cujo pedido estava previsto para outro período, seja atrasado (ex.: previsto em agosto, faturado em outubro) ou adiantado. Ao clicar, a lista mostra a **previsão do pedido** de cada nota. Essa nota não entra no **Previsto já faturado** do período, que conta o pedido pela data de previsão.
- **Faturado não previsto**: nota sem pedido + item correspondente.
- Só entram operações que faturam no CIGAM: remessa, retorno de conserto, demonstração, amostra grátis, ajuste de inventário e outras saídas sem faturamento ficam fora.

Rankings: **Top 10 clientes por faturado líquido**, **Top 10 clientes por carteira a faturar** (tudo o que está previsto e ainda não foi faturado) e **Faturado líquido por representante** (some quando um representante está filtrado). Nos rankings, a devolução desconta do cliente e do representante da nota original. Todos têm "Ver como tabela".

**Análise da carteira** (abaixo dos rankings, no faturado líquido do período e com os mesmos filtros; todo número abre a lista com exportação para Excel):
- **Concentração (curva ABC)**: quantos clientes fazem 80% do faturado (classe A; B até 95%, C o resto), peso dos 5 maiores e do maior cliente, e a curva completa.
- **Ganhos e perdidos**: clientes novos ou recuperados (compraram agora e não antes), que não compraram neste período (compraram antes e não agora), que compraram mais e que compraram menos. O título mostra as duas faixas de datas comparadas.
  - **Período anterior** = o período de mesmo tamanho logo antes do filtrado, cortado até hoje (para não comparar um período inteiro com um que ainda não terminou). É a mesma regra do "vs período anterior" do card Faturado líquido. Exemplos com hoje = 25/11/2026:

    | Filtro | Atual | Anterior |
    |---|---|---|
    | Mês atual | 01/11 a 25/11 | 01/10 a 25/10 |
    | Mês anterior | 01/10 a 31/10 | 01/09 a 30/09 |
    | Trimestre | 01/10 a 25/11 | 01/07 a 25/08 |
    | Semestre | 01/07 a 25/11 | 01/01 a 25/05 |
    | Ano | 01/01 a 25/11/2026 | 01/01 a 25/11/2025 |
    | Datas à mão | o intervalo | o mesmo número de dias, imediatamente antes |

  - Cuidado com o filtro **Ano** até 2027: o histórico de notas começa em 17/12/2025, então quase todo cliente aparece como "novo ou recuperado".
- **Faturado por família de produto** (grupo do material: Feltro, Tela formadora, Telas secadoras, Camisa encolhível, Outras aplicações; também aparece Ativo imobilizado quando há venda de bem). Clique na barra para ver as notas.
- **Faturado por estado / exterior** (clique para ver os clientes) e **mapa do faturamento**: cada cliente é um círculo do tamanho do que faturou; clique para ver as notas.
- O gráfico anual ganha a linha do **ano anterior** quando houver notas daquele ano (o histórico de notas começa em 17/12/2025).

### Caixa

- **Títulos com vencimento no período**: **Previsão de recebimento** = **Recebido** + **Vencido em aberto** + **A vencer**, sempre sobre os mesmos títulos (R01 que vencem no período). Vencido e a vencer são separados pela data de referência: o fim do filtro, ou hoje se o filtro termina no futuro. Não existem pagamentos parciais.
- **Entradas de caixa no período** (na linha abaixo dos cards): todas as liquidações do período, inclusive de títulos que venciam em outros meses. Por isso pode ser maior ou menor que o "Recebido".
- O gráfico anual de Caixa usa a mesma base dos cards: previsto e recebido pelo mês de vencimento.
- **Carteira vencida**: estoque de títulos vencidos e não pagos, independente do período. Escolha o recorte pelo vencimento: **Do mês**, **Do trimestre**, **Do semestre**, **Do ano** ou **Todos**. O padrão é **Do mês**, para o atraso antigo, de quando a baixa não era controlada no CIGAM, não dominar a leitura. O recorte vale para o card **Vencido em aberto**, para as **faixas de atraso** (1–30, 31–60, 61–90, mais de 90 dias), para os **Maiores saldos vencidos** e para a aba de vencidos do Excel.
- **Em validação:** o saldo vem do CIGAM. Títulos baixados por outro meio, fora do CIGAM, ainda aparecem como vencidos.

### Pedidos, notas e devoluções do período

Cada pedido aparece uma vez, com o número das notas que o faturaram. Clique para abrir os itens: controle de cada item e em qual nota (data e valor) ele foi faturado. Notas sem pedido (**Não previsto**) e notas de pedido previsto em outro período aparecem como documento próprio. Devoluções aparecem com valor negativo e o selo **Devolução da NF** (nota original). A lista mostra 40 por vez (**Mostrar mais**). **Exportar Excel** gera duas abas: os itens da lista filtrada e os vencidos por cliente.

## 24.1 Painel BI - Funil e entregas, Desempenho comercial e Crédito e caixa

Três painéis próprios no submenu **Painel BI** (desde 25/11/2026), para não carregar os que já existem. Cada um tem seu acesso em Administração → Acessos (no início só admin). Todos têm os atalhos de período (Mês atual, Trimestre, Semestre, Ano, Últimos 12 meses ou datas à mão), e todo número abre a lista com **Exportar Excel**.

**Funil e entregas**
- **Funil de pedidos** (pela data do pedido): lançado no período, quanto virou venda (aprovado ou faturado), quanto segue em aberto (negociação + aguardando aprovação) e a **conversão = venda ÷ lançado**; valor por situação atual e conversão por representante.
- **Entrega no prazo** (pela data da nota): % dos itens faturados até a data de previsão do pedido, atraso médio dos que atrasaram, % no prazo por família e os aprovados com previsão vencida ainda não faturados.
- **Devoluções**: devolvido no período, devolvido ÷ faturado, por família e por cliente.
- Limites: o ERP guarda só a situação atual de cada item (não dá para medir o tempo de cada etapa) e itens cancelados não chegam ao Radar, por isso não há "perdido". O tempo do pedido até a nota não aparece porque a maioria dos pedidos é digitada no dia do faturamento.

**Desempenho comercial** (visitas × compras da carteira de cada representante; representante = o do cadastro do cliente)
- Carteira visitada, visitados que compraram depois da visita, faturado por visita (faturado dos visitados ÷ visitas), carteira parada (sem visita e sem compra), visitados que não compraram e compraram sem visita.
- Tabela por representante (clique na linha para ver os clientes) e gráficos de % visitada e faturado por visita.
- Visita = rota marcada como visitado ou acompanhamento VISITA / VISITA TÉCNICA (mesmo dia conta uma vez). Os acompanhamentos dos últimos 12 meses são atualizados às 7h, 12h e 17h.

**Crédito e caixa**
- **Matriz valor × pagamento** (no período): Proteger (grandes que pagam bem), Atenção (grandes que pagam mal), Crescer (menores que pagam bem) e Revisar crédito (menores que pagam mal). Grande = classe A da curva ABC. Paga bem = pagou em dia, com até 5 dias de tolerância pela compensação bancária, pelo menos 80% dos títulos que venceram no período, e nenhum título do período vencido há mais de 30 dias. Cuidado com períodos que incluam o início de 2026: há títulos daquela época ainda em aberto por falta de baixa no ERP.
- **Caixa futuro** (sempre a partir de hoje, 6 meses): títulos emitidos a vencer + pedidos aprovados ainda não faturados, projetados para a data de previsão (vencida = hoje) mais o prazo médio do cliente (vencimento − emissão dos títulos dele; sem histórico, a média geral). Vencidos em aberto ficam num card à parte.

## 25. App da feira Veste Phenix (atendimento sem login)

Endereco: `radarphenix.pages.dev/feira/veste-phenix` (pode ser instalado como
aplicativo, ver secao 18). Nao pede login: e usado pelos representantes no
estande da feira.

### Menu

- **Veste Phenix**: abre o formulario de inscricao da promocao (o mesmo da
  pagina publica). O botao "Voltar ao menu" fica no canto inferior.
- **Cadastro de Produtos**: registra a necessidade de produto de cada
  maquina do cliente.
- **Instalar Veste Phenix**: aparece quando o navegador permite instalar o
  app direto pelo menu.

### Cadastro de Produtos

1. Contato e responsavel: **Empresa**, **Contato**, **Telefone** e **Quem fez
   o cadastro** sao os unicos campos obrigatorios (marcados com *). O
   telefone aceita fixo ou celular com DDD; o e-mail e opcional, mas se for
   digitado precisa estar correto.
2. Maquina e produto: nome da maquina (opcional), depois toque no tipo de
   papel (Tissue ou Marrom) e no produto. Conforme o produto aparecem
   modelo e posicao (opcionais). Tocar de novo numa opcao marcada desmarca.
   As medidas (comprimento, largura, espessura, CFM, gramatura e, para
   Secadora Espiral, Teflonada) so aparecem depois de escolher papel e
   produto. Cada toque num produto inclui mais uma unidade dele: Tela
   Formadora/Formadora ate 5, Secadora Espiral ate 14 e os demais ate 3. Para
   um produto fora da lista, use **Outros** e digite o **Nome do produto** (tambem tem posicao, medidas e
   durabilidade).
3. Condicoes de operacao: durabilidade, velocidade da maquina e
   informacoes adicionais (opcionais), tambem liberadas apos escolher o
   produto.
4. Salvar (botoes sempre visiveis no rodape da tela):
   - **Salvar e cadastrar outra maquina**: grava, limpa os dados da maquina e
     mantem os do contato, para registrar varias maquinas do mesmo cliente.
     Aparece a confirmacao em verde.
   - **Salvar e voltar ao menu**.
   - **Limpar formulario** e **Cancelar** (links abaixo dos botoes).
5. Se faltar comprimento e/ou largura (ou o produto), o sistema avisa e
   pergunta: **Salvar mesmo assim** ou **Informar medidas**. O cadastro nao
   e bloqueado.
6. Campos obrigatorios vazios ou telefone/e-mail invalidos ficam em
   vermelho, com a explicacao embaixo, e a tela rola ate o primeiro.

Os cadastros podem ser consultados pelos administradores no Radar (secao
15.6).

## 26. Acessos e Inspecoes de Qualidade

### Administracao > Acessos (somente quem tem a permissao Administracao)

1. **Padrao por perfil:** uma linha por menu e uma coluna por perfil (Admin, Tecnico, Representante,
   Qualidade). Marcar ou desmarcar muda o acesso de todos daquele perfil. No celular as colunas
   aparecem abreviadas (Adm., Tec., Rep., Qual.).
2. **Excecoes por pessoa:** escolher a pessoa e, em cada menu, "Seguir o perfil", "Liberar" ou
   "Bloquear". Substitui a marca "piloto de comissoes" e o ajuste de Amostras por grupo.
3. **Ultimas mudancas:** quem mudou, quando e o que.

O servidor confere as mesmas permissoes: esconder o menu nao e a unica protecao.

### Qualidade > Inspecoes

- **Lista:** um cartao por inspecao (faixa laranja = rascunho, verde = finalizada, vermelha = alguem
  editando). Selos no cartao: **Entrada** (verde, ja tem informacoes tecnicas de entrada) e **Saida**
  (laranja, ja tem servico cadastrado na aba Servicos na tela ou informacoes tecnicas de saida). Busca por cliente, codigo, NF, produto ou numero e filtros Todas / Rascunho / Paradas +24h /
  Finalizadas / Em edicao. "Nova inspecao" cria e ja abre.
- **Paradas +24h:** rascunho sem nenhuma alteracao ha mais de 24 horas mostra no cartao "Parada ha X h/dias
  sem alteracao" (em laranja) e aparece no filtro Paradas +24h. Serve para achar inspecao aberta e esquecida. Clicar no menu Inspecoes sempre volta para esta lista,
  mesmo com uma inspecao aberta (o que estava digitado e salvo antes de sair).
- **Checklist (para imprimir):** botao "Checklist" na lista abre um PDF em branco para levar na
  conferencia: identificacao, campos tecnicos nos mesmos grupos da tela (medidas informadas e aferidas)
  e os itens de detalhamento na ordem padrao, cada um com OK / Nao conforme / N.A. / Foto e linhas para
  anotar, mais conclusao e assinatura. Depois de conferir, lance os dados na inspecao do Radar.
- **Inspecao aberta:** cabecalho com cliente, numero, revisao e situacao; atalhos para as secoes
  (Identificacao, Tecnicas, Saida, Detalhamento, Conclusao), que no computador acompanham a rolagem.
  "Inspecoes" (seta no topo) volta para a lista.
- **Abas Recebimento / Servicos na tela:** a inspecao tem duas abas. **Recebimento** e o que ja existia.
  **Servicos na tela** registra o que a Phenix fez na tela: dados do servico (ordem de servico, data,
  executado por, local, outros campos), **Corte e emenda** (botoes "Corte (diminui)" e "Emenda
  (aumenta)": informe dimensao, unidade, medida antes e quanto saiu/entrou; a medida final e calculada e
  a operacao seguinte ja comeca da final da anterior), detalhamento com pre-titulos proprios (Condicao
  antes do servico, Corte, Emenda, Acabamento, Medicao final, Embalagem) e fotos, e o parecer dos
  servicos. Assinaturas continuam na aba Recebimento. Cartao da lista mostra o selo "Servicos".
- **Imprimir (Completa / Recebimento / Servicos na tela):** seletor ao lado dos botoes PDF, PDF interno
  e Word. Completa = recebimento + servicos; Servicos sai como "Relatorio de Servicos" com a
  identificacao, o quadro de corte e emenda, os itens e o parecer. O e-mail e o Historico tem o mesmo
  seletor "Parte do relatorio" (ja vem com a parte escolhida em Imprimir); no e-mail de Servicos o assunto
  sai como "Relatorio de Servicos".
- **Campos ja no formato:** datas (entrada, inspecao e data do servico) abrem o calendario e ficam
  gravadas como dd/mm/aaaa; nota fiscal, pedido, codigos e ordem de servico abrem o teclado numerico no
  celular; metragens e medidas abrem o teclado com virgula. No corte/emenda, as medidas aceitam so
  numeros e ficam padronizadas ao sair do campo (ex.: 25.5 vira 25,5).
  O Exportar para o programa desktop leva so o recebimento.
- **Tecnicas (recebimento):** as medidas ficam em dois grupos - **Medidas informadas** (o que veio do
  cliente, da etiqueta ou da nota) e **Medidas aferidas (Phenix)** (o que foi medido aqui). Os dois
  grupos tem CFM, Espessura, Gramatura, Largura, Comprimento e Largura da emenda. A saida tem so as
  medidas da Phenix.
- **Saida:** ligar "A Phenix forneceu esta tela" so quando a tela saiu da Phenix; o Fabricante vira
  "Phenix" sozinho e a saida vai primeiro no relatorio.
- **Detalhamento:** cada item e um cartao; os vazios ficam recolhidos (toque para abrir) e nao saem no
  relatorio. Fotos no proprio item; tocar numa foto abre ampliada para legenda, ordem, mover de item ou
  tirar do relatorio. "Adicionar item" traz os titulos padrao e sugeridos.
- **Marcar o defeito na foto:** na foto ampliada, escolha Circulo, Seta ou Destaque e arraste sobre a
  foto. A cor padrao e o azul da Phenix; se a foto ja for azul, toque em vermelho, amarelo ou branco.
  Desfazer tira a ultima marca, Limpar tira todas. A foto original nao muda: as marcas aparecem por
  cima e saem no PDF/Word. Toque na ferramenta de novo para voltar a navegar entre as fotos.
- **Resumo:** gera uma folha so com os dados da inspecao (sem fotos), para uso interno: imprimir e
  guardar junto com a tela. Tem um campo "Guardado em" para anotar o local/etiqueta.
- **Fotos:** no celular, botao Camera; no computador, "Adicionar fotos", arrastar arquivos para o item
  ou "Do celular" (QR Code: no celular, "Tirar foto" abre a camera e "Escolher da galeria" pega varias de uma vez; as fotos
  aparecem no computador; fechar invalida o codigo).
- **Salvar:** e automatico, alguns segundos depois de cada alteracao (barra de baixo mostra "Salvo as ...").
  Abrir para ver nao trava. A inspecao so fica presa para uma pessoa quando ela cria a inspecao, clica em\r
  **Reabrir** ou comeca a alterar um rascunho livre; os outros veem quem esta editando e acompanham ao vivo.\r
  Ao clicar em **Finalizar**, a inspecao libera na hora para todos (sem esperar a pessoa sair da tela).
- **Finalizar** bloqueia a edicao; **Reabrir** (aprovador) libera e a proxima alteracao abre nova revisao.
- **Cliente:** digite parte do nome ou o codigo e escolha na lista do cadastro: Cliente e Codigo cliente
  se preenchem sozinhos. Se o cliente tem **modelo proprio** e nenhum item foi preenchido ainda, os itens do
  detalhamento trocam para os do modelo; cliente sem modelo fica com os itens padrao. Item com descricao ou
  foto nunca e apagado (nesse caso nada muda). Um aviso verde no topo diz o que aconteceu.
- **Cabecalho da inspecao:** PDF, PDF interno, Word, E-mail (so finalizada), Historico (PDF/Word de qualquer
  revisao e "O que mudou") e Exportar (arquivo para o programa desktop).
- **Outros campos - Imprimir:** cada campo adicional tem a caixa "Imprimir". Marcado, sai no relatorio do
  cliente; desmarcado, sai so no **PDF interno** (versao completa, com a faixa "VERSAO INTERNA - NAO ENVIAR AO
  CLIENTE"). PDF, Word e E-mail sao sempre a versao do cliente. Campo novo vem desmarcado (marque o que o cliente
  deve ver); os que ja existiam antes de 29/10/2026 tambem ficaram desmarcados. Na impressao, os campos
  adicionais saem separados, no bloco "Informacoes adicionais" de cada secao.
- **Impressao das informacoes tecnicas do recebimento:** em duas partes, "Informacoes do cliente"
  (equipamento, medidas informadas, material) e "Medicoes internas (Phenix)" (medidas aferidas), mais "Informacoes adicionais".
- **Corrigir texto:** na descricao de cada item e na conclusao; mostra as correcoes para marcar/desmarcar.
- **Lista > Mais:** enviar varias inspecoes por e-mail, importar do programa desktop (escolher a pasta das
  inspecoes ou um .zip) e, para aprovadores, os Tipos de detalhamento (itens padrao de toda inspecao nova
  e os outros que aparecem em "Adicionar item") e os **Modelos por cliente**: buscar o cliente, montar a
  lista de itens (adicionar, subir/descer, tirar) e Salvar modelo; Excluir faz o cliente voltar ao padrao.
- **Lixeira** (aprovador): filtro na lista; Restaurar devolve a inspecao.
- **Alerta do Google Drive** (aprovador): se a autorizacao das fotos cair, a lista mostra um aviso vermelho.
  Avise o administrador para refazer a autorizacao (passos no INSPECAO_QUALIDADE.md).
- **No historico do cliente** (Comercial > Clientes > Ficha > aba Historico): quem tem acesso as Inspecoes ve a secao
  "Inspecoes de qualidade" com as 10 mais recentes daquele cliente; tocar abre a inspecao e o voltar do
  navegador retorna ao historico. So aparecem inspecoes em que o cliente foi escolhido pela busca (com codigo).
- **Voltar:** o botao/gesto de voltar do navegador ou do celular volta da inspecao para a lista.

## 27. Máquinas e medidas (Comercial)

Cadastro das máquinas e dos tamanhos de cada cliente ou prospect, inclusive onde ainda não temos produto, e
as vendas que fizemos para cada um. Menu **Comercial → Máquinas e medidas**, ou o botão **Máquinas e
medidas** na ficha do cliente (abre já filtrado nele).

- **Ao abrir**, a tela mostra só a busca (e quantas máquinas há cadastradas): as máquinas e as vendas
  aparecem depois que você pesquisa ou usa um filtro.
- **Pesquisa (uma tela só):** busca por empresa, código, cidade, máquina ou produto; período das vendas
  (12 meses, 24 meses ou vida toda); em **Filtros**, produto, posição, faixas de largura, comprimento e CFM,
  "sem venda nossa no período" e "mostrar desativadas". Primeiro aparecem as **máquinas**; abaixo, as
  **vendas** das empresas encontradas. A busca também procura direto nas vendas: empresa que ainda não
  tem máquina cadastrada aparece só na lista de vendas (útil para ver o que vendemos antes de cadastrar).
  **Enquanto você digita**, aparece a lista de empresas (clientes e prospects): escolha uma com o clique
  ou com ↓ e Enter, e a pesquisa passa a mostrar só as máquinas e as vendas dela. Digitar de novo volta à
  busca livre.
- **Clicar numa máquina** concentra as vendas na empresa dela e mostra, para cada venda, o item da máquina
  com medida mais próxima e a diferença (C e L). Se a máquina tem o **nº no pedido** (o mesmo número
  digitado no campo Detalhe do item de pedido no CIGAM), as vendas dessa máquina ficam destacadas em
  amarelo. As vendas ficam em ordem: primeiro as com o nº da máquina, depois as de medida mais parecida
  com algum item da máquina, e as sem medida por último. Clicar de novo, ou em "Todas as empresas", volta para todas.
- **NF cancelada** no CIGAM sai da lista de vendas na sincronização seguinte.
- **Cartão com muitos itens:** mostra os 4 primeiros; clique em **"+ N item(ns)"** para ver todos e em
  **"Mostrar menos"** para recolher (isso não muda as vendas).
- **Medida com "≈":** em vendas antigas, sem a característica cadastrada no CIGAM, a medida foi lida do texto
  do item ou da **observação da nota** (ex.: "MED: 7,85 x 5,50"). É uma estimativa: passe o mouse para ver a explicação.
- **Nova máquina / lápis (editar):** só a empresa é obrigatória. Escolha um **Cliente** da base ou marque
  **Prospect** e digite só o nome. Os demais campos e os itens são livres: dá para cadastrar um item só com
  a largura. Números com vírgula (4,250). Prospect que virou cliente: abra a máquina, clique em Cliente e
  escolha-o. **Desativar** tira a máquina da pesquisa sem apagar (reativa em "Mostrar desativadas").
  Para sair do cadastro, use o **Voltar** do Radar (ou o voltar do navegador/celular): se houver alteração
  sem salvar, ele pergunta antes de sair. A mesma pergunta aparece ao trocar de tela pelo menu (Clientes, Rotas, ☰ no celular...).
- **Quem vê:** representante vê os clientes da carteira e os prospects que ele mesmo cadastrou; admin e
  técnico veem tudo. Liberação por pessoa na tela **Acessos** (Máquinas e medidas, editar, botão no cliente).
- **CIGAM:** o cadastro também existirá no CIGAM. A linha pequena abaixo do título mostra a última
  sincronização e quantas máquinas estão "pendentes de envio"; ela só fica laranja quando a última
  sincronização deu erro (passe o mouse para ver a mensagem). **Sincronizar agora** só fica ativo quando o
  sincronismo está rodando. Enquanto ele não for ativado, a linha avisa "ainda não ativada" e as vendas aparecem vazias.
- **Admin:** em **Mais → Trazer cadastros da feira**, as máquinas da feira Veste Phenix entram com origem
  "feira" (sem repetir as já trazidas).
- **Sem internet (visita, feira):** com o Radar instalado e tendo entrado nele uma vez com internet, dá
  para abrir o app, pesquisar as máquinas (cópia guardada no aparelho, com a data dela no aviso laranja) e
  **cadastrar ou alterar**. O cadastro fica **guardado no aparelho** (aviso azul "Aguardando envio" e selo no
  cartão) e **sobe sozinho** quando a internet volta; também dá para tocar em **Enviar agora**. Sem internet
  o Radar abre direto em Máquinas; as vendas e as outras telas só funcionam com internet. Não desinstale o
  app nem limpe os dados do navegador com cadastro aguardando envio. Se o servidor recusar um cadastro,
  aparece um aviso vermelho com **Corrigir** ou **Descartar**. Ao clicar em Sair com cadastro pendente, o
  Radar avisa (o cadastro continua guardado e sobe quando você entrar de novo no mesmo aparelho).

## 28. Equipamentos (Patrimônio)

Controle das máquinas da Phenix: onde estão, quem informou, número de série e fotos. Aparece para administradores e técnicos; outras
pessoas podem ser liberadas em Administração > Acessos. As máquinas dos clientes continuam em Comercial > Máquinas e medidas.

### Pesquisar

Digite nome, fabricante, modelo, série ou plaqueta (aceita pequenos erros de digitação) ou filtre pelo local. Os botões ao lado mostram as
que estão em manutenção, sem foto ou com um usuário desativado.

### Cadastrar

1. **Nova** e digite o nome. Se a máquina já existir, toque nela na lista de parecidas: só falta o número de série.
2. Informe a série, tire a foto da máquina e escolha onde está e quem informou.
3. **Salvar**, ou **Salvar e informar outra série** para cadastrar várias iguais em seguida.

Máquina sem série: desmarque **Controla número de série**. Se a plaqueta ficar vazia, o Radar numera.

### Informar local

Toque em **Informar local**, escolha Almoxarifado, Produção ou a pessoa e confirme. Se nada mudou, use **Continua em...**, que renova a
data. **Quem informou** vem com o seu nome e pode ser trocado.

### Ficha

Mostra o local atual, as fotos, os dados e o histórico completo. O histórico não pode ser alterado. Só administradores removem fotos.
Se uma foto não subir, a máquina fica salva e o Radar avisa: toque em **Editar** e envie a foto de novo. Também é por **Editar** que se
inclui foto numa máquina já cadastrada.

### Relatórios

Botão **Relatórios**: por local ou pessoa, movimentações de um período, máquinas sem confirmação do local há mais de X dias, garantia a
vencer, sem foto e baixadas. **Excel** e **PDF** saem com o que está na tela, todas as linhas.

### Baixa e locais (administradores)

- **Dar baixa**, na ficha: máquina vendida, perdida ou sucateada. O motivo é obrigatório. Ela sai da pesquisa, mas o histórico fica; o
  filtro **Baixadas** a encontra, e **Reativar** desfaz.
- **Locais**, na pesquisa: incluir, renomear ou desativar. Um local só é desativado quando não há mais máquinas nem peças nele.

## 29. Peças (Patrimônio)

Peças de reposição da Phenix (rotores, agulhas, correias...) contadas por **quantidade**: quantas há, onde estão e quem informou. Ficam
separadas das máquinas e não têm número de série. Aparece para administradores e técnicos; outras pessoas podem ser liberadas em
Administração > Acessos. Os locais são os mesmos de Equipamentos.

### Pesquisar

Digite nome, código, fabricante ou referência, ou filtre pelo local. O cartão mostra o total e onde estão. Os botões ao lado mostram as
peças abaixo do mínimo, sem quantidade, sem foto, com usuário desativado e as inativas.

### Cadastrar

1. **Nova** e digite o nome. Se a peça já existir, toque nela na lista de parecidas: abre a ficha dela, e é só dar **Entrada**.
2. Código (vazio, o Radar numera), fabricante, referência ou medida, unidade e **estoque mínimo** (0 = sem aviso). Tire a foto da peça.
3. **Quantidade inicial**, se já houver, e onde ela está. **Salvar**.

### Movimentar

Na ficha, cada lugar tem três botões: **Transferir**, **Saída / uso** e **Ajuste**. O botão **Entrada** fica no total. Na lista, o botão
**Movimentar** abre a mesma janela.

- **Entrada**: chegaram peças. Escolha a quantidade e onde entram.
- **Transferir**: escolha de onde sai, a quantidade (**Todas** preenche o total) e para onde vai. **Quem informou** vem com o seu nome.
- **Saída / uso**: a peça foi usada ou descartada. Informe onde foi usada ou o motivo.
- **Ajuste** (administradores): contagem. Informe a quantidade contada e o motivo; o histórico guarda a diferença.

O Radar não deixa tirar mais do que há no lugar.

### Ficha e relatórios

A ficha mostra o total, onde estão, fotos, dados e o histórico completo, que não pode ser alterado. **Relatórios**: por local ou pessoa,
peças e quantidade total, abaixo do mínimo, movimentações de um período, sem foto e inativas, em **Excel** ou **PDF**.

### Inativar (administradores)

Peça que não se usa mais: zere a quantidade (saída ou ajuste), toque em **Inativar** e informe o motivo. O filtro **Inativas** a encontra, e
**Reativar** desfaz.

## 30. Treinamentos

Menu **Treinamentos → Materiais** (por enquanto só administrador). Escolha a aba **Documentos**, **Fotos** ou **Vídeos** e toque no item para abrir; **Baixar** guarda uma cópia. Primeiro treinamento: Feltro com Emenda. POP-PCP-003.

## Estoque → Inventário (conferência rápida)

Só para administradores. Escolha **Contagem 1, 2 ou C3** e quem está contando. No campo grande, digite o número que o conferente
falar (material, pedido, lote, código do cliente, medida como 4,20 ou 420, ou endereço P1-A-1): a peça aparece na hora.
- **Conferido**: achou com a medida da foto. **Medir**: achou e informa a medida real. **Não achou**. **Desfazer** volta atrás.
- **Pesar** (fios, molas, fibra, cola): digite o peso e Enter; repita para cada fardo, caixa ou carretel do mesmo material. O total é a soma e aparece no cartão (ex. "C1 ✓ 557 kg (2 pesos)"). Peso errado: abra **Pesos** e use a lixeira. **Igual à planilha** aceita o peso da planilha sem pesar.
- Peça com código de cliente mostra o nome do cadastro; os Excel trazem também cidade, UF e representante. Código que não está no cadastro sai só com o número digitado.
- Os botões de Excel ficam sempre à vista, abaixo dos filtros. O colorido é o **Relatório por endereço**.
- **Definir material** (peças das planilhas, sem identificador do CIGAM): escolhe o nome padrão do CIGAM; o nome antigo (ex. P.D) fica ao lado. Depois o botão vira **Trocar material**, para corrigir a escolha.
- Peça cadastrada no Radar já fica conferida na contagem em uso (item de peso só fica conferida com o peso lançado).
- **Cadastrar fio, mola, fibra ou cola**: em Cadastrar peça, escolha a categoria e preencha o nome e o peso. Não pede endereço, medidas nem código do CIGAM. Em seguida abre o Pesar para lançar os outros pesos.
- **Base de feltro** (FELTRO BASE BRUTO UN): cada cadastro vale **1 unidade**. Informe comprimento e largura; o cartão mostra a medida e "1 un". Duas bases iguais: cadastre duas vezes.
- Filtro "Possíveis duplicadas": peças com a mesma medida, uma conferida e outra não (peça dobrada lançada duas vezes). Confira e marque a repetida como não achada.
- Gramatura (g/m²) e CFM têm campo próprio em Editar e em Cadastrar (o que já estava anotado na observação, ex. "111 gr", "261,1 cfm", foi copiado para os campos).
- "Exportar Excel" baixa o que está filtrado, com C1/C2/C3, gramatura, CFM, configurador e a característica do identificador (GR1/GRA, CF1/CFM). Traz também a metragem total (m²) e os metros lineares de cada peça, a situação (Original, Alterada ou Nova no Radar), as colunas "ANTES:" com o valor de antes da alteração e a aba "Alterações" com todo o histórico. Os botões "Não contadas" (sem C1, em ordem de endereço, para a conferência do que ficou para trás) e "Possíveis duplicadas" (por grupo) exportam cada lista separada, sem depender do filtro. No endereço dá para escrever um local livre (ex.: TELAS EM PROCESSO, FIOS EM PROCESSO, MOLAS EM PROCESSO): o que não começa por prateleira (P1-, P4-...) grava como escrito, sem regra de vão e andar, e aparece como um grupo próprio no filtro de prateleira. O botão "Relatório por endereço" baixa um Excel organizado pelo endereço atual da peça: aba Resumo (prateleira x andar, com total por prateleira e geral: peças, conferidas, faltam conferir, não achadas, novas, possíveis duplicadas, m² e % pronto), aba Por endereço (lista para percorrer o estoque, com faixa por prateleira e andar e a situação colorida: verde conferida, amarelo falta conferir, vermelho não achada, azul nova), aba Faltam conferir e aba Possíveis duplicadas (por grupo). A coluna "Estava em (carga)" mostra o endereço da carga quando a peça mudou de lugar.
- Endereço: digite só o primeiro vão (ex. P1-G-1); o Radar completa os vãos pela largura da peça e mostra o que vai gravar. Nas prateleiras P4 e P5 não há conta por metragem: grava só o vão digitado (para vários, separe por vírgula). GENERICO pede observação. Endereço antigo fica como está até você alterar.
- Lápis: corrige endereço, lote, cliente, pedido, medidas e observação (fica no histórico, ícone do relógio). Ao mudar comprimento ou largura, a área é recalculada.
  Para trocar o endereço de uma peça ainda não conferida, use **Salvar e conferir**: grava o endereço novo e confere na mesma hora.
- Peça do CIGAM: as medidas (CO/LA das características) aparecem no cartão e entram na busca (ex. 4,50).
- Filtro de **andar**: escolha a prateleira (ex. P3) e o andar (ex. 1) para ver tudo da P3 andar 1.
- Cadastro de peça: materiais do grupo 400 a 499 inativos no CIGAM não aparecem na lista (peças já lançadas não mudam).
- Nada encontrado: **Cadastrar peça não encontrada**, escolhendo o material do CIGAM pelo código ou nome.
- **Filtros** (no celular, botão Filtros): categoria, endereço, situação (falta, conferidas, não achadas, divergentes C1 × C2,
  chegaram após a abertura, cadastradas no Radar).
Os dados vêm do inventário do Oracle pelo MWInventarioSync (de hora em hora); o que for conferido aqui aparece no MWInventario
depois do sync.
