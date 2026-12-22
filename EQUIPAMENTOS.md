# Equipamentos (menu Patrimônio)

Controle das máquinas e equipamentos **da Phenix**: o que é, qual número de série, onde está, quem informou, fotos.
Etapas 1 e 2 (relatórios, baixa e locais) publicadas em 21/12/2026.

As **peças** (por quantidade, sem série) ficam em `PECAS.md`, separadas; só os locais são os mesmos.

Não é o Cadastro de Máquinas (Comercial → Máquinas e medidas), que guarda as máquinas **dos clientes**.

## Decisões do usuário (21/12/2026)

- Grava **só no Radar**. O CIGAM serviu de modelo (ESMATERIAL = o que é; ESNSERIE = qual unidade); não há sync nem tabela Oracle.
- Só equipamentos da Phenix (não há "cliente" como local).
- Mandar para uma pessoa **não** pede confirmação de quem recebe.
- Técnico cadastra. Ajustes, só admin.
- **Sem grupo e subgrupo.** A mesma máquina se repete e só muda a série; por isso o cadastro sugere nomes parecidos.
- **Câmera (22/12/2026):** "Tirar foto" abre a câmera dentro do Radar (`getUserMedia`, câmera traseira). O `capture` do input sozinho é ignorado no **Samsung** (abria a galeria; no Motorola funcionava). Sem `getUserMedia`, cai no input com `capture`. "Galeria" escolhe várias. Componente `EscolherFotos` em `src/equipamentos/Partes.jsx`, usado também por Peças.
- **Várias séries de uma vez (22/12/2026):** no cadastro, a máquina é informada uma vez e cada série é uma linha da lista ("Adicionar outra série"; Enter na última série abre outra), **cada uma com suas fotos**. Compra, nota, garantia, estado, observações e local valem para todas. Grava uma unidade por linha (`equipamentos_salvar`, sem mudança no banco); se uma falhar, as gravadas saem da lista e a máquina passa a ser a existente. Série repetida na lista é barrada antes. Editar continua uma unidade por vez. Peças não mudam: são por quantidade, sem série.
- Fotos **só da máquina e só no cadastro** (Nova ou Editar). Sem foto ao informar local, sem tipo de foto e sem cobrar foto da
  plaqueta. O banco e a função ainda aceitam tipo e movimento, mas a tela não usa.

## Peças

| O quê | Onde |
|---|---|
| Tela, ficha, cadastro | `src/equipamentos/` |
| Nomes parecidos | `src/equipamentos/parecidos.js` (teste: `node --test tests/equipamentos-parecidos.test.js`) |
| Banco | `supabase/migrations/20261221120000_equipamentos.sql` |
| Etapa 2 no banco | `supabase/migrations/20261221180000_equipamentos_ajustes.sql` |
| Relatórios | `Relatorios.jsx` (tela) e `dadosRelatorios.js` (contas, Excel, PDF; teste: `tests/equipamentos-relatorios.test.js`) |
| Fotos (Google Drive) | função `equipamentos-arquivos`; usa `_shared/inspecao.ts` e os mesmos segredos da Inspeção |

Tabelas: `equipamentos` (nome, fabricante, modelo, controla série), `equipamentos_unidades` (série, plaqueta, estado, compra,
onde está agora), `equipamentos_movimentos` (histórico), `equipamentos_fotos`, `equipamentos_locais`.

## Regras

- **Gravação só pelas funções** `equipamentos_salvar`, `equipamentos_informar_local` e `equipamentos_remover_foto`. As tabelas não
  aceitam gravação direta nem do admin: nenhuma mudança de lugar fica sem histórico, e o histórico não pode ser alterado.
- Série única por equipamento, sem diferenciar maiúscula nem espaço. Plaqueta única em tudo. Sem série e sem plaqueta, o Radar
  numera `PH-0001`.
- Nome + fabricante + modelo não se repete (sem acento nem maiúscula). A tela pede confirmação quando é quase igual.
- A unidade está num local **ou** com uma pessoa. As pessoas são os usuários ativos do Radar, pela função `equipamentos_pessoas`
  (técnico não lê `perfis`; dela saem só id, nome e ativo). Usuário desativado que ainda está com máquina aparece como pendência.
- Quem informou pode ser diferente de quem registrou; os dois ficam no histórico. Mesmo lugar = "confirmação" e renova a data.
- Os nomes no histórico são os da época: renomear local ou pessoa não reescreve o passado.
- Foto: reduzida no navegador (1600 px, JPEG), pasta `Equipamentos Radar/<nº - nome>/<série ou plaqueta>`. Se o Drive falhar, o
  cadastro é salvo e a tela avisa. Remover (admin) só tira da ficha; a linha e o arquivo ficam.
- **Baixa e reativação** (`equipamentos_baixar`, só ajustes): motivo obrigatório, tudo no histórico. Baixada sai da pesquisa e dos
  relatórios (menos o Baixadas), não muda de lugar nem é editada; um gatilho no banco impede dar baixa por outro caminho.
- **Locais** (`equipamentos_salvar_local`, só ajustes): incluir, renomear, desativar. Local com máquina ou peça não é desativado.
- **Relatórios** (quem vê a tela): por local ou pessoa, movimentações por período, sem confirmação há X dias, garantia a vencer, sem
  foto, baixadas. Dias contados pelo calendário. A tela mostra 200 linhas; Excel e PDF, todas.
- Precisa de internet (não tem a fila offline do Cadastro de Máquinas).

## Acessos

`equipamentos` (ver), `equipamentos.informar`, `equipamentos.editar`, `equipamentos.ajustes`. Padrão: admin tudo; técnico tudo menos
ajustes; representante e qualidade nada. Outros perfis ou pessoas: Administração → Acessos.

## Implantação (nesta ordem)

1. Migration: `supabase db push --linked` (ver `ACESSO_SUPABASE_CLI.md`).
2. Função: `supabase functions deploy equipamentos-arquivos --project-ref ujrvncptcymootpyalpd`.
3. Publicar o Radar (commit e push).
4. Testar com usuário real: cadastrar, foto, informar local; rodar `npm run testar:acessos`.

## Como foi testado (21/12/2026)

- Banco: a migration rodou duas vezes num Postgres embutido (PGlite) e 25 regras foram conferidas.
- Tela: navegador real nas larguras 1920, 1366 e 390, 19 verificações em cada, com o banco embutido e o Drive simulado.
- Produção: com o usuário demo, cadastro, informar local, foto no Google Drive (enviar, ler, remover) e bloqueio do histórico; registro
  de teste apagado do banco. `npm run testar:acessos`: 12 usuários, 0 falhas.

## Próximas etapas

3. Etiqueta com QR Code e criação de grupos de usuários.
