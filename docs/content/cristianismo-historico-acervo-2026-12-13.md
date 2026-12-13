# Cristianismo histórico: aprofundamento pelo acervo privado

## Publicação efetiva

Ampliação da [trilha inicial](cristianismo-historico-2026-12-13.md), sobre o workspace
canônico `data/workspace/workspace.sqlite3` (schema 29). As 13 lições receberam
exposição comparativa adicional e leituras exatas das edições instaladas.

| Fonte | Recortes | Exemplos de localizadores conferidos |
| --- | ---: | --- |
| Suma Teológica | 5 | I q.23 a.5; I–II q.109 a.5, q.110 a.1, q.113 a.2–3 |
| Catecismo da Igreja Católica | 11 | §§654–655, 1023–1029, 1213–1215, 1741–1742, 1987–1990, 1996–1998, 2001–2002, 2007–2010, 2013–2015, 2111 |
| Institutas | 8 | I,15,8 em português; III,3,8–9; III,11,1–2; III,21,5; III,25,1 em inglês |
| Agostinho | 4 | Confissões X,29; A Doutrina Cristã I,36; exposição de João sobre Nicodemos e João 6 |
| **Total** | **28** | **Sete documentos/edições do acervo** |

São **27.150 caracteres de trechos originais selecionados**, recuperados das páginas
instaladas, não de snippets de busca ou de sites externos. Fonte, checksum da edição,
hash da página e offsets UTF-16 fixam cada leitura. O Git contém localizadores e
exposição editorial original; os textos integrais dos recortes continuam privados.

Foram publicadas também **25 relações bíblicas**, distribuídas por 20 capítulos e
44 endereços de versículo distintos. Isso não significa 44 comentários individuais:
há intervalos, usos doutrinários e uma exposição de contexto mais amplo.

## O que o estudante encontra

- A trilha mantém os oito assuntos pedidos: graça, justificação, santificação,
  redenção, predestinação, regeneração, livre-arbítrio e glorificação.
- As análises comparam infusão da graça e aceitação judicial, mortificação e vida
  nova, condição de Adão e vontade após a queda, regeneração sacramental e renovação
  da imagem de Deus. Não fundem essas posições num consenso fictício.
- Cada lição possui seus próprios IDs de leituras. Tanto o espaço de tema quanto
  o percurso acadêmico projetado recebem os trechos e as passagens correspondentes.
- **Leia nas fontes do seu acervo** mostra o original, orientação e ação para abrir
  a fonte. O leitor contextual permite anotar com fonte/grupo e oferece tradução
  auxiliar para os trechos ingleses, usando o componente existente.
- Quando a unidade temática está publicada, o link da Biblioteca inclui a unidade
  e realça o trecho na página física. Sem essa unidade, a indicação de página
  permanece disponível, com seleção conferida no leitor contextual.
- O serviço de leituras elimina a repetição da mesma unidade entre a curadoria e
  o índice temático. Leituras diferentes na mesma página não são fundidas.

A árvore mantém seus pré-requisitos e IDs de progresso. Esta entrega não registra
conclusões fictícias de atividades para liberar a trilha.

## Relações bíblicas e rastreabilidade

As associações usam os importadores canônicos de leituras temáticas e contextuais,
com `semantic_units`, `semantic_unit_spans`, `knowledge_proposals` e as decisões e
eventos existentes. Não foi criado outro banco ou um motor paralelo.

Exemplos publicados:

- Suma I–II q.109 a.5 → Romanos 6:23, como citação teológica sobre vida eterna.
- Catecismo §§1987–1990 → Romanos 6:8–11 e Mateus 4:17.
- Catecismo §§1213–1215 → Tito 3:5, João 3:5 e 2 Coríntios 5:17.
- Institutas III,3,8 → Salmos 34:14, Isaías 1:16–17 e Romanos 8:7.
- Institutas III,21,5 → Deuteronômio 4:37 e 7:7–8.
- Institutas III,25,1 → Colossenses 3:3–4 e Tito 2:12–13.
- Agostinho → João 3:3–5 e contexto de João 6:60–69.

Texto-prova continua sendo `cites` com perspectiva explícita. A categoria
`theological-treatise` distingue Suma/Institutas de catecismo, confissão e exposição
patrística; sua apresentação é **Trecho teológico original**, sem promoção a exegese
universal. O schema JSON foi ampliado; não há alteração de tabelas ou migration SQL.

O original fica separado da explicação editorial. O recorte da Suma que relata uma
tese pelagiana inclui sua refutação e a orientação identifica a tese recusada.
A edição agostiniana contém remissões deslocadas em João 6: o vínculo usa o contexto
60–69, com a limitação registrada. Ruídos de OCR não foram corrigidos silenciosamente.

Curadoria contextual assistida não equivale à revisão teológica de especialista.
As associações permanecem identificadas como automáticas, sem aceitação humana falsa.

## Execução reproduzível

O comando específico monta pacotes nos contratos existentes, validando os metadados
fixados no catálogo. Não precisa do script privado de preparação usado na seleção.

```powershell
node node_modules/tsx/dist/cli.mjs scripts/content/deepen-historic-study.ts data/workspace/workspace.sqlite3 data/workspace/historic-study-20261213 --dry-run
# Pare os runtimes que escrevem neste workspace antes da publicação.
node node_modules/tsx/dist/cli.mjs scripts/content/deepen-historic-study.ts data/workspace/workspace.sqlite3 data/workspace/historic-study-20261213 --publish --runtime-stopped --without-full-backup
node node_modules/tsx/dist/cli.mjs scripts/content/deepen-historic-study.ts data/workspace/workspace.sqlite3 data/workspace/historic-study-20261213 --verify
```

Publicação exige lock exclusivo e uma única transação, com rollback em falha e
checagem de FKs antes do commit. O modo `--without-full-backup` é explícito para
respeitar a instrução de não criar novos snapshots de vários GB. Não substitui
uma política de recuperação contra perda de disco. Nenhuma proteção SQLite foi
desativada e não houve limpeza ou substituição do acervo.

A instalação estava sem Docker ativo e sem servidor Vite. O lock Windows de novembro
foi preservado somente após verificar que seu PID não existia. Não se roubou lock
por idade de heartbeat. A prévia de QA usa o mesmo mecanismo de exclusão mútua.

## Evidências desta entrega

- Publicação: 28 associações temáticas e 25 contextuais novas.
- Reexecução somente leitura: **0 novas / 28 reutilizadas**, **0 / 25 reutilizadas**.
- Consumidores reais: 28 leituras selecionadas, 28 estruturadas e **25/25 relações
  presentes no serviço consultado pelo leitor**, com os papéis esperados.
- Documentos: mesmos 65; hashes de identificadores/checksums/contagens de páginas,
  estudos e notas iguais antes/depois. PDFs não foram copiados ou reextraídos.
- `vitest run --testTimeout=60000 --maxWorkers=2`: **709 testes / 113 arquivos passaram**.
- `tsc --noEmit`, ESLint dos arquivos alterados e build Vite: passaram.
- QA navegador: Justificação → Leituras apresentou cinco unidades sem duplicação;
  Suma q.113 a.2 abriu seu trecho; Biblioteca abriu página 1710 com `<mark>` sobre
  o original. Nenhum erro de console capturado nesse fluxo.
- O novo nó estava bloqueado pelos pré-requisitos do perfil de QA. Não se marcou
  progresso para contornar isso; projeção dos 13 capítulos, leituras e passagens
  foi validada em teste de contrato. Não houve teste visual integral de cada lição.

Recibos, auditoria dos consumidores, evidências literais e hashes de preservação
ficam em `data/workspace/historic-study-20261213/`, fora do Git.

## Limites

Este lote aprofunda uma trilha com seleções interpretadas. Não representa leitura
integral das sete edições, contextualização completa da Suma ou cobertura da Bíblia
inteira. As quatro frentes solicitadas são predominantemente latinas/católicas e
reformadas; não foram apresentadas como substitutas de fontes ortodoxas orientais.

O tradutor não foi modificado nem teve sua qualidade linguística revalidada.
Não foi gerado APK, patch mobile ou nova cópia do pacote privado nesta etapa.
O código precisa ser reconstruído no Docker para mudar a interface do container;
o banco canônico montado já contém estas novas associações.
