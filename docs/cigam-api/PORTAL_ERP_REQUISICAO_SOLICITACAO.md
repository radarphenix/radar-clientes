# Portal ERP: Requisição e Solicitação de Compras (rotas reais)

Mapeado em 22/12/2026 a partir de duas gravações de navegação (arquivos HAR) feitas pelo usuário MARCELOW (A22) no
Portal ERP (`https://phenixportais.cigam.cloud/portalerp/`).

**Por que não estava no catálogo:** a ajuda pública da API (`/API/Help`, 495 rotas) só tem **leitura** de Solicitação
(`api/suprimentos/co/Solicitacao/Buscar`, `ItemSolicitacao/Buscar` etc.). Testado em 22/12/2026, sem login: os nomes
prováveis de gravação em `/API` (`Solicitacao/Salvar`, `Requisicao/Salvar`, `ItemSolicitacao/Salvar`,
`es/Movimento/Salvar`...) respondem **404**, e as rotas que existem respondem 401. A gravação do Portal ERP
**não passa pela API**: são rotas MVC do próprio portal (`/portalerp/co/...`), com cookie de sessão e
`__RequestVerificationToken`. É o mesmo mecanismo dos anexos do Portal Representante já usado no Radar
(`supabase/functions/cigam-acompanhamentos`).

## Acesso

- Login pelo portal, como o navegador faz (ver `INTEGRACAO_CIGAM_ESTUDO.md`, seção 2), trocando `portalrepresentante` por `portalerp`.
- Direitos do usuário: `MNPERP` (entrar no Portal ERP), `MNGE` (Solicitação de Compras, segundo a wiki), `COSOLIC_P`/`COSOLIC_M`.
  O usuário técnico do Radar hoje só tem o Portal Representante: **precisa receber esses direitos**.
- Todo POST leva `__RequestVerificationToken` (vem no HTML da tela, campo oculto do formulário) e
  `X-Requested-With=XMLHttpRequest`. Corpo `application/x-www-form-urlencoded`.
- Os campos `Query*` são só o texto exibido ao lado do código (o portal manda, mas o que vale é o código).

## Requisição de Materiais (`/portalerp/co/requisicao`)

A requisição usa a mesma tabela da solicitação (`COSOLICI`/`COISOLIC`); o que a diferencia é o tipo de operação
**90000 "REQUISICAO DE MATERIAIS"**. A numeração é a mesma (teste: requisição **28**, solicitação **29**).

### 1. Cabeçalho
`POST /portalerp/co/requisicao/cadastro`

| Campo | Exemplo | Observação |
|---|---|---|
| `acao` | `c` | criar |
| `UnidadeNegocio.CodigoUnidadeNegocio` | `001` | PHENIX |
| `DataSolicitacao` | `22/12/2026` | dd/mm/aaaa |
| `TipoOperacao.CodigoTipoOperacao` | `90000` | REQUISICAO DE MATERIAIS |
| `Controle.CodigoControle` | `20` | "APROVADO / Aberta" (ver zoom ControleSolicitacao) |
| `UsuarioAutorizado.CodigoUsuario` | `A22` | código do usuário CIGAM |
| `Setor`, `Cliente.CodigoEmpresa`, `DescricaoCondicaoPagamento`, `CodigoSolicitacao` | vazio | |

Resposta (texto JS): `window.location = '/portalerp/co/requisicao/cadastro/m/28'` → **o número criado vem na URL**.

### 2. Item
Abrir `GET /portalerp/co/requisicao/cadastroitem/C/28` (traz o token do formulário) e enviar:

`POST /portalerp/CO/requisicao/cadastroitem/M/28`

| Campo | Exemplo | Observação |
|---|---|---|
| `userAction` / `mode` / `viewMod` | `save` / `C` / `True` | |
| `Solicitacao.UnidadeNegocio.CodigoUnidadeNegocio` | `001` | |
| `Material.CodigoMaterial` | `9000100010` | CANETA PERSONALIZADA |
| `Sequencia` | `0` | novo item |
| `Identificador.Codigo`, `CodigoEspecif1`, `CodigoEspecif2` | vazio | preencher se o material usa identificador (`VerificaUtilizaIdentEspecif`) |
| `CentroArmazenagem.CodigoCentroArmazenagem` | `010` | ESTOQUE / MATERIA PRIMA |
| `QuantidadeItem` | `1` | máscara em `BuscaMascaraQuantidade` |
| `Solicitante.CodigoEmpresa`, `PrazoEntrega`, `Documento` | vazio | |
| `CodigoContaGerencial` | **obrigatório** | o teste falhou aqui |

Resposta JSON: `{"Success":false,"Messages":["toastr('error')('Conta gerencial deve ser informada.')"]}`.
No teste, `_QueryContaGerencialMaterial?value=9000100010` voltou vazio: o material não tem conta padrão, então a
conta precisa vir do usuário/setor. **Pendente: gravar um item com conta gerencial para ver o formato.**

## Solicitação de Compras (`/portalerp/co/solicitacao`)

### 1. Cabeçalho
`POST /portalerp/co/solicitacao/cadastro/C/`

`userAction=save`, `mode=C`, `viewMod=True`, `UnidadeNegocio.CodigoUnidadeNegocio=001`, `DataSolicitacao=22/12/2026`,
`TipoOperacao.CodigoTipoOperacao=1101A` (COMPRA P/INDUSTRIALIZACAO C/ICMS C/IPI), `UsuarioAutorizado.CodigoUsuario=A22`,
`Controle.CodigoControle=25`, `Sessao=0`; vazios: `Projeto`, `SetorOrganograma`, `LocalEntrega`, `Prioridade`,
`CodigoSolicitacao`, `Setor`, `Cliente.CodigoEmpresa`.

Resposta: `{"Success":true,"Url":"/portalerp/co/solicitacao/cadastro/M/29",...}` → número **29**.

### 2. Passar para os itens
`POST /portalerp/co/solicitacao/cadastro/M/` com `userAction=itens`, `mode=M`, `CodigoSolicitacao=29`,
`Sessao=28865` (vem no HTML da tela M/29), `Prioridade=3` e os demais campos do cabeçalho.
Resposta: `{"Success":true,"Url":"/portalerp/co/solicitacao/cadastroitem/P/29"}`.
(Provavelmente dispensável numa integração: ir direto ao GET do item.)

### 3. Item
`GET /portalerp/co/solicitacao/cadastroitem/C/29` (token) e
`POST /portalerp/CO/solicitacao/cadastroitem/M/29`:

`userAction=save`, `mode=C`, `viewMod=True`, `Material.CodigoMaterial=7109990002` (ALICATE), `Sequencia=0`,
`Quantidade=1,000000` (**vírgula decimal**), vazios: `Material.ComplementoMaterial.DescricaoAlternativa`, `Descricao`,
`CentroArmazenagem.CodigoCentroArmazenagem`, `Solicitante.CodigoEmpresa`, `DataPrazoEntrega`, `Documento`,
`CodigoContaGerencial` (aqui **não** foi exigida).

Resposta: `{"Success":true,"Url":"/portalerp/co/solicitacao/cadastroitem/M/29?seq=1",...}` → item gravado, sequência 1.

## Consultas de apoio (GET, devolvem HTML/JSON da tela)

| Rota | Uso |
|---|---|
| `/portalerp/Home/_Zoom?zoom=Material&search=<texto>&in=;001&out=MaterialCodigoMaterial&order=1&descriptionColumn=6&page=0` | pesquisa de material |
| `/portalerp/Home/_Zoom?zoom=CentroArmazenagem&...` | centros de armazenagem |
| `/portalerp/Home/_Zoom?zoom=ControleSolicitacao&...` | controles (situação) |
| `/portalerp/Home/_Zoom?zoom=TipoOperacao&...` | tipos de operação |
| `/portalerp/co/requisicao/_QueryContaGerencialMaterial/?value=<material>` | conta gerencial padrão do material |
| `/portalerp/co/requisicao/_QueryNomeContaGerencialMaterial/?value=<material>` | nome da conta |
| `/portalerp/co/requisicao/_QuerySituacao/?value=<controle>` | situação do controle |
| `/portalerp/co/solicitacao/_QueryDescricaoAlternativa/?value=<material>` | descrição alternativa |
| `POST /portalerp/co/requisicao/BuscaMascaraQuantidade/` (`codigoMaterial`) | `{"inteiros":8,"decimais":0,"negativo":true}` |
| `POST /portalerp/co/requisicao/VerificaUtilizaIdentEspecif/` (`codigoMaterial`) | se exige identificador/especificação |

Para acompanhar depois (cotação, OC, entrada), a **API** de leitura serve: `co/Solicitacao/Buscar`,
`co/ItemSolicitacao/Buscar`, `CotacaoCompra`, `OrdemCompra`, `ItemOrdem`, `Entrada` (ver `CATALOGO_API_CIGAM.md`).

## Registros de teste criados (cancelar no CIGAM)

- Requisição **28** (cabeçalho, sem item: o item falhou por falta de conta gerencial).
- Solicitação **29**, item 1: ALICATE (7109990002), quantidade 1.

## Pendências

1. Gravar um item de requisição **com conta gerencial** e capturar (formato do campo e da resposta).
2. Capturar o **atendimento** da requisição (baixa de estoque) e a **aprovação**, se o Portal ERP tiver essas telas.
3. Liberar os direitos do Portal ERP ao usuário técnico do Radar e testar o login automático em `/portalerp/`.
4. Confirmar na wiki da CIGAM se existe rota de cancelamento/exclusão (para desfazer pelo Radar).
