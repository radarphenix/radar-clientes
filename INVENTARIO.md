# Inventário (menu Estoque → Inventário) — conferência rápida

Pedido do usuário em 23/12/2026: o conferente grita um número e o Radar acha a peça; **Conferido / Não achou**, editar endereço e
demais dados, cadastrar peça não encontrada. Irmão do desktop **MWInventario** e do sincronizador **MWInventarioSync**
(`../../01_Desktop/MWInventario/Docs/PLANO_APP_RADAR_INVENTARIO.md`). A base é a tabela do inventário no Oracle (`EX_MW_INV_*`).

## Onde fica

| O quê | Onde |
|---|---|
| Tela | `src/inventario/` (`PaginaInventario.jsx`, `busca.js`, `api.js`, `inventario.css`) |
| Banco | `supabase/migrations/20261224120000_inventario.sql`, `20261224130000_inventario_configurador.sql` |
| Sync | `01_Desktop/MWInventarioSync` (Oracle ↔ Supabase, service role) |

Tabelas: `inv_inventarios` (id = id do Oracle, `foto_em` = foto do saldo da abertura), `inv_itens` (`oracle_id`, origem
`ABERTURA` / `POS_ABERTURA` (segregada) / `RADAR`, `configurador` e `cd_carac` do CIGAM), `inv_contagens` (C1/C2/C3), `inv_alteracoes`
(histórico de → para), `inv_materiais` (catálogo do CIGAM para cadastrar).

## Regras

- Gravação do app **só pelas funções** `inv_contar`, `inv_desfazer_contagem`, `inv_editar`, `inv_cadastrar`. O sync usa a service role.
- Busca: código do material, pedido, lote, código do cliente, identificador (exato primeiro), medidas com tolerância de 1 cm
  (420 = 4,20 m), endereço e descrição. Endereço em ordem natural (P1-A-2 antes de P1-A-10), sem endereço no fim.
- Editar: endereço, lote, cliente (código e nome), pedido, comprimento, largura, observação. Material e identificador do CIGAM não mudam.
- **Definir material** (23/12/2026, migration `20261224140000`): peça sem material e sem identificador (planilhas) ganha o nome padrão do CIGAM pela `inv_editar` (`cd_material`); a descrição vira a do material e o nome antigo vai para o complemento (até 60). Pode ser trocado depois ("Trocar material"), mantendo o complemento. O sync grava `CD_MATERIAL`, `ITEM_TEXTO` e `COMPLEMENTO` no Oracle (só sem `CD_ESPECIF1`).
- Cadastrar: material da lista do CIGAM; fica só no inventário, `cadastrar_cigam = true`. O Radar **nunca** grava no CIGAM.
- Desfazer contagem: quem conferiu ou `inventario.admin`.
- Endereço editado fica só no inventário (levar ao Recebimento/Corte: ajuste posterior, decisão do usuário).

## Vários pesos no mesmo material e clientes (29/12/2026)

- Item de `tipo_contagem = 'PESO'` (fio, mola, fibra, cola): botão **Pesar**. Cada peso é uma linha em `inv_pesagens` (item, nr, peso, observação),
  gravada por `inv_pesar` e removida por `inv_remover_pesagem`; a **soma** vira a quantidade da contagem em `inv_contagens` (e "Pesagens: a + b" na
  observação dela). O sync não mudou: leva o total e o texto. `inv_contar` recusa item que já tem pesagem; `inv_desfazer_contagem` apaga as pesagens.
- "Cn desfeita" no início do histórico é o texto que o MWInventarioSync lê para apagar a contagem no Oracle: não mudar.
- **Igual à planilha**: aceita o peso de referência como contado. O peso da planilha nunca entra sozinho como contagem.
- Carga `supabase/cargas/20261229_inventario_planilha_manufatura.sql` (uma vez, depois da migration `20261229120000`): peso = coluna W ("Total") da
  planilha de 23/12/2026; fibra com **um item por material** (20 fardos -> 9); 13 fios/molas novos; 12 rolos de base no 1450150001
  FELTRO BASE BRUTO UN, 1 unidade cada. No Oracle: MWInventario **010**, antes do próximo sync (senão ele devolve os pesos e fardos antigos).
- **Base de feltro em UN = 1 unidade por cadastro** (migration `20261229140000`, função interna `inv_base_un`: unidade UN e categoria BASE_CRUA ou material
  1450150001). Cadastrar e contar gravam quantidade 1; a medida fica em comprimento/largura e a metragem dos relatórios continua comp. × larg. Antes gravava a área
  (9,40 × 1,88 = "17,672 UN"): 22 peças corrigidas por `supabase/cargas/20261229_inventario_base_unidade.sql`; no Oracle, MWInventario **011** antes do próximo sync.
- **Editar medida recalcula a área** (migration `20261229150000`): na peça e na contagem que repetia a área antiga; o histórico mostra "Área: a → b". Peça do CIGAM (com identificador), item de peso
  e base em UN não mudam. O MWInventarioSync 1.0.1 leva a quantidade editada ao Oracle (`QTD_ORIGEM`); com a versão anterior o valor antigo voltaria ao Radar.
- **Cadastrar item de peso** (migration `20261229130000`): só nome, peso e observação; sem endereço, medida nem código do CIGAM (não é necessário agora, usuário 29/12/2026; dá para ligar depois em "Definir material"). Nome repetido
  na categoria é recusado ("Use Pesar"). Depois de cadastrar, abre a janela Pesar para os próximos pesos. As demais categorias seguem exigindo o material.
- **Cliente pelo código**: `carregar` liga `cliente_codigo` ao cadastro `clientes` (6 dígitos) em `item.cli`; cartão, busca e os dois Excel usam nome,
  cidade, UF e representante. O nome anotado na peça tem preferência. Nada é gravado na peça. Código escrito no campo do nome (planilhas, ex. "2271") vale como código (`codigoCliente` em `busca.js`).
  Código fora do cadastro sai só com o código digitado, sem aviso (decisão do usuário, 29/12/2026).
- Botões de Excel ficam fora dos filtros, sempre à vista.

## Acessos

`inventario` (ver), `inventario.contar`, `inventario.admin`. Padrão: **só admin** (decisão do usuário, 23/12/2026).

## Endereço pela regra do Recebimento/Corte (23/12/2026)

`src/inventario/endereco.js` é cópia da regra do `MWRecebimentoTelas/Services/EnderecamentoEngine.cs` (irmãos: mudou lá, muda aqui).
O operador digita só o 1º vão (P1-G-1); o Radar completa os vizinhos pela largura (largura ÷ vão, para cima), na mesma prateleira e
andar, e mostra "Vai gravar" antes de salvar. Erros bloqueiam (fora do layout, prateleira/andar diferente, vãos pulados, peça estreita
em andar alto, menos vãos fora da ponta); peça para fora da ponta grava a nota na observação; GENERICO exige observação.
P4 e P5 (28/12/2026, `ENDERECO_SEM_METRAGEM`, padrão "P4,P5"): sem avaliação por metragem - não completa vizinhos nem confere largura/piso.
Layout em `inv_inventarios.layout_endereco` (EX_MW_PARAMETROS ENDERECO_*, levado pelo MWInventarioSync; sem ele, o padrão do Recebimento).
Endereço já gravado (inclusive o das planilhas, ex. 5,6M/MAR/AS/7º) fica como está até ser editado (decisão do usuário).
Peças do CIGAM trazem a lista inteira de vãos (até 400) e, no GENERICO, a observação da EX_MW_ENDERECO_PECA: "GENERICO (onde está)".
O cartão mostra a lista resumida "P1-A-1... P1-D-1".

## Cadastro conferido, duplicadas e Excel (28/12/2026)

- Peça cadastrada no Radar **já nasce conferida** na contagem em uso (C1/C2/C3), pelo `inv_contar` logo após o `inv_cadastrar`.
- Filtro **Possíveis duplicadas** (`src/inventario/relatorio.js`): peça **não conferida e sem informação** (sem lote e sem identificador)
  com a mesma medida (±1 cm; sem medida usa a característica do CIGAM) de outra já lançada - peça dobrada pode ter sido lançada duas vezes.
  Vale para a conferência daqui em diante; o que já foi cadastrado fica como está (usuário, 28/12/2026). O cartão mostra o nº do grupo.
- **Gramatura e CFM** em campo próprio (`inv_itens.gramatura`, `cfm`; migration `20261228120000`), editáveis em Editar e Cadastrar;
  carga inicial pelo texto da observação. Vão ao Oracle (`EX_MW_INV_ITEM`, script MWInventario 009) pelo sync, para montar o identificador.
- **Exportar Excel**: exporta o que está filtrado na tela, com C1/C2/C3, grupo de duplicada e as colunas **Gramatura** ("111 gr", "1400gr")
- **Antes x depois e metragem (28/12/2026)**: o Excel lê `inv_alteracoes` do inventário e traz Situação do registro (Original/Alterada/Nova no Radar), colunas `ANTES:` (valor anterior à 1ª edição, tirado do texto "Campo: a → b" gravado por `inv_editar`) e a aba **Alterações**. Metragem total (m²): unidade M2 ou quantidade ≈ comp × larg (±5%) = a própria quantidade; UN com quantidade inteira ≤ 50 = área × peças; KG = uma peça. Se mudar o texto do histórico em `inv_editar`, ajustar `CAMPOS_HIST` em `relatorio.js`.
- **Exportações separadas**: botões **Não contadas** (sem C1, em ordem de endereço) e **Possíveis duplicadas** (ordem de grupo), independentes do filtro da tela.
- **Relatório por endereço** (`exportarPorEndereco` em `relatorio.js`, v2 com exceljs: cores e faixas): tudo pelo endereço ATUAL; uma situação por peça (Conferida / Nova (Radar) / Falta conferir / Não achada). Abas Resumo (prateleira x andar + subtotais), Por endereço, Faltam conferir, Possíveis duplicadas. Ordem: P1..P5, endereço antigo da planilha ("5,6M/SERRA/CENTRO/7º" -> "5,6M SERRA", andar 7), locais livres/genérico, sem endereço. A 1ª versão (esperado x encontrado, saíram/chegaram) ficou confusa para o usuário e foi trocada.
- **Local livre** (`calcular` em `endereco.js`): texto que não começa por `P<n>-` nem é o genérico grava como escrito (até 100 caracteres, maiúsculo), sem vão/andar - telas, fios e molas em processo. O banco não valida endereço; no Oracle cai no mesmo campo (até 400).
  e **CFM** ("261,1 cfm") lidas da observação/complemento/descrição.

