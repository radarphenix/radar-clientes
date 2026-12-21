# Equipamentos (menu Patrimônio)

Controle das máquinas e equipamentos **da Phenix**: o que é, qual número de série, onde está, quem informou, fotos.
Etapa 1 publicada em 21/12/2026.

Não é o Cadastro de Máquinas (Comercial → Máquinas e medidas), que guarda as máquinas **dos clientes**.

## Decisões do usuário (21/12/2026)

- Grava **só no Radar**. O CIGAM serviu de modelo (ESMATERIAL = o que é; ESNSERIE = qual unidade); não há sync nem tabela Oracle.
- Só equipamentos da Phenix (não há "cliente" como local).
- Mandar para uma pessoa **não** pede confirmação de quem recebe.
- Técnico cadastra. Ajustes, só admin.
- **Sem grupo e subgrupo.** A mesma máquina se repete e só muda a série; por isso o cadastro sugere nomes parecidos.
- Fotos **só da máquina e só no cadastro** (Nova ou Editar). Sem foto ao informar local, sem tipo de foto e sem cobrar foto da
  plaqueta. O banco e a função ainda aceitam tipo e movimento, mas a tela não usa.

## Peças

| O quê | Onde |
|---|---|
| Tela, ficha, cadastro | `src/equipamentos/` |
| Nomes parecidos | `src/equipamentos/parecidos.js` (teste: `node --test tests/equipamentos-parecidos.test.js`) |
| Banco | `supabase/migrations/20261221120000_equipamentos.sql` |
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

2. Relatórios (local/pessoa, histórico, sem confirmação há X dias, garantia, sem foto; Excel e PDF) e ajustes (locais, baixa com motivo).
3. Etiqueta com QR Code e criação de grupos de usuários.
