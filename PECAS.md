# Peças (menu Patrimônio)

Peças de reposição **da Phenix** (rotores, agulhas, correias...), controladas por **quantidade** em cada local ou pessoa: quantas há,
onde estão, quem informou, fotos e histórico. Pedido do usuário em 21/12/2026.

## Decisões do usuário (21/12/2026)

- Cadastro paralelo no mesmo menu (Patrimônio), **só no Radar** (não vai ao CIGAM).
- Mesma lógica de Equipamentos, mas **sem número de série**: a peça tem quantidade.
- **22/12/2026 (mudança pedida pelo usuário):** a peça pode **controlar número de série** (opção no cadastro). Ver "Peças com série".
- **Não se mistura** com as máquinas: tabelas, acessos, pesquisa e relatórios próprios.
- **Sem ligação com máquina.**
- Os locais são os mesmos de Equipamentos (`equipamentos_locais`, cadastrados em Equipamentos → Locais) e as pessoas são os usuários
  do Radar. Foto só da peça e só no cadastro, como nas máquinas.

## Onde fica

| O quê | Onde |
|---|---|
| Tela, ficha, cadastro, movimentação | `src/pecas/` (usa `Foto`, `EscolherOnde`, `EscolherFotos` e `parecidos` de `src/equipamentos/`) |
| Relatórios | `RelatoriosPecas.jsx` e `dadosPecas.js` (teste: `tests/pecas-relatorios.test.js`); Excel e PDF de `equipamentos/dadosRelatorios.js` |
| Banco | `supabase/migrations/20261221200000_pecas.sql` |
| Fotos (Google Drive) | função `equipamentos-arquivos` com `peca_id`; pasta `Peças Radar/<código - nome>`, tabela `pecas_fotos` |

Tabelas: `pecas` (código, nome, fabricante, referência, unidade, estoque mínimo, ativa), `pecas_saldos` (quantidade em cada local
ou pessoa; a linha some quando zera), `pecas_movimentos` (histórico), `pecas_fotos`.

## Regras

- **Gravação só pelas funções** `pecas_salvar`, `pecas_movimentar`, `pecas_ajustar`, `pecas_inativar` e `pecas_remover_foto`. As
  tabelas não aceitam gravação direta nem do admin; o histórico não pode ser alterado.
- Código único (sem diferenciar maiúscula nem espaço); vazio no cadastro, o Radar numera `PC-0001`. Nome + fabricante + referência não
  se repete; a tela sugere as parecidas e, tocando nela, abre a ficha para dar entrada.
- Movimentos, sempre em número inteiro maior que zero:
  - **Entrada** (`pecas.editar`): soma num local ou pessoa. Também no cadastro, como "quantidade inicial".
  - **Transferência** (`pecas.movimentar`): de um lugar para outro; não deixa tirar mais do que há.
  - **Saída / uso** (`pecas.movimentar`): tira de um lugar; **onde foi usada ou motivo** é obrigatório.
  - **Ajuste por contagem** (`pecas.ajustes`): a quantidade do lugar passa a ser a contada; o histórico guarda a diferença e o motivo.
- Quem informou pode ser diferente de quem registrou; os dois ficam no histórico. Nomes no histórico são os da época.
- Destino precisa estar ativo; origem não (para recolher peça de usuário desativado, que aparece como pendência).
- **Estoque mínimo** (0 = sem aviso): abaixo dele a peça ganha o aviso e entra no filtro e no relatório.
- **Inativar** (`pecas.ajustes`): motivo obrigatório e só com quantidade zero. Inativa não movimenta nem edita; **Reativar** desfaz.
- Local com peça não é desativado (`equipamentos_salvar_local` confere máquinas e peças).
- **Relatórios**: por local ou pessoa, peças e quantidade total, abaixo do mínimo, movimentações por período, sem foto, inativas.

## Peças com série (22/12/2026)

- `pecas.controla_serie`; cada série em `pecas_series` (número, onde está, ativa/saída). Migration `20261222120000_pecas_series.sql`.
- A quantidade continua em `pecas_saldos` (= séries ativas em cada lugar): relatórios, mínimo e pesquisa não mudam.
- **Entrada** (e cadastro): informa as séries novas (`series: [...]`), uma linha por série, **cada uma com suas fotos**.
- **Transferência / saída**: marca as séries que estão na origem (`serie_ids: [...]`); quantidade = contagem. Saída inativa a série.
- **Ajuste por contagem** não vale (o banco recusa): corrige-se por entrada ou saída de séries.
- Série única por peça (sem diferenciar maiúscula nem espaço), gravada em maiúsculas. O histórico guarda as séries de cada movimento.
- Mudar "controla número de série" só com a peça sem quantidade.
- Fotos: `pecas_fotos.serie_id` (nulo = foto geral da peça); pasta `Peças Radar/<código - nome>/<série>`.
- A pesquisa acha pelo número de série (3 caracteres ou mais).

## Acessos

`pecas` (ver), `pecas.movimentar`, `pecas.editar`, `pecas.ajustes`. Padrão: admin tudo; técnico tudo menos ajustes; representante
e qualidade nada. Independentes dos de Equipamentos: dá para liberar só um dos dois (Administração → Acessos).

## Implantação (nesta ordem)

1. Migration: `supabase db push --linked` (ver `ACESSO_SUPABASE_CLI.md`).
2. Função: `supabase functions deploy equipamentos-arquivos --project-ref ujrvncptcymootpyalpd` (o workflow não publica esta função).
3. Push na `main` (site).

Situação: publicado em 21/12/2026. Séries (22/12/2026): migration + função `equipamentos-arquivos` + site, nesta ordem.
