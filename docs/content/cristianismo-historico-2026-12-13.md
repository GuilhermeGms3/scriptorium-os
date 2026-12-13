# Cristianismo histórico e discernimento

## Conteúdo entregue

Nova trilha em Estudos, ligada à árvore como **Fundamentos cristãos**. O guia
**Cristianismo histórico e discernimento** reúne quatro módulos e 13 lições:

1. Critérios históricos, bíblicos e confessionais.
2. Graça.
3. Justificação.
4. Santificação.
5. Redenção.
6. Predestinação.
7. Regeneração.
8. Liberdade e vontade humana.
9. Glorificação.
10. Finney e o avivamento como objeto de crítica.
11. Sincretismo e discernimento de práticas.
12. Prosperidade, mérito e instrumentalização religiosa.
13. Escatologia e especulação dispensacionalista.

Cada lição tem exposição em português, passagens bíblicas navegáveis,
aprofundamento, caso de leitura, exercício de síntese e fundamentação localizada.
O guia usa obras primárias já instaladas, incluindo credos, Didaquê e Suma.
As 16 referências acrescentadas são bibliografia pública externa; a interface
identifica traduções históricas inglesas quando a fonte não está em português.

## Critérios editoriais

Catolicismo, Ortodoxia oriental e protestantismo confessional são apresentados
com suas diferenças reais. Acordos cristológicos históricos não tornam idênticas
suas doutrinas de justificação, eleição, vontade, sacramentos e santificação.
Ortodoxia doutrinária e pertencimento à Igreja Ortodoxa são conceitos distintos.

As recomendações gerais de fundamentos antes apoiadas em Wesley foram substituídas
por fontes patrísticas, escolásticas e confessionais. A posição wesleyana permanece
consultável como tradição histórica. PDFs, comentários bíblicos existentes, registros
de progresso e vínculos do usuário não foram apagados nem reclassificados em massa.

Finney é examinado por afirmações identificáveis de sua própria obra, distinguindo
as teses que relata ou rejeita daquelas que defende. O estudo de sincretismo exige
examinar culto, mediação, poder, finalidade e evidência histórica. Semelhanças culturais
isoladas não demonstram dependência religiosa. A crítica de práticas não é uma
condenação indistinta de pessoas, denominações ou religiões afro-brasileiras.

Estas lições são exposição editorial original, acompanhada de bibliografia temática.
Não são transcrições dos PDFs, interpretações universalmente consensuais ou conteúdo
declarado como revisado por especialista humano.

## Fontes principais

- [Suma I–II q.109](https://www.newadvent.org/summa/2109.htm),
  [q.110](https://www.newadvent.org/summa/2110.htm),
  [q.113](https://www.newadvent.org/summa/2113.htm) e
  [I q.23](https://www.newadvent.org/summa/1023.htm).
- Agostinho: [A graça e o livre-arbítrio](https://www.newadvent.org/fathers/1510.htm)
  e [O espírito e a letra](https://www.newadvent.org/fathers/1502.htm).
- Catecismo em português: [graça e justificação](https://www.vatican.va/archive/cathechism_po/index_new/p3s1cap3_1949-2051_po.html),
  [liberdade](https://www.vatican.va/archive/cathechism_po/index_new/p3s1cap1_1699-1876_po.html)
  e [culto e superstição](https://www.vatican.va/archive/cathechism_po/index_new/p3s2cap1_2083-2195_po.html).
- Confissão de Augsburgo: [justificação](https://bookofconcord.org/augsburg-confession/of-justification/),
  [nova obediência](https://bookofconcord.org/augsburg-confession/of-new-obedience/)
  e [livre-arbítrio](https://bookofconcord.org/augsburg-confession/of-free-will/).
- Orthodox Church in America: [redenção](https://www.oca.org/orthodoxy/the-orthodox-faith/doctrine-scripture/the-symbol-of-faith/redemption)
  e [vida eterna](https://www.oca.org/orthodoxy/the-orthodox-faith/doctrine-scripture/the-symbol-of-faith/eternal-life).
- Finney, como fonte a ser criticamente examinada: [aula XXVIII](https://www.ccel.org/ccel/finney/theology.iv.xxvii.html)
  e [aula XXIX](https://www.ccel.org/ccel/finney/theology.iv.xxviii.html).

## Integração e limites

- O guia é gerado a partir do catálogo real, com IDs estáveis e relações com a árvore.
  Respeita os pré-requisitos existentes; um perfil novo pode mostrar o nó bloqueado.
- Android 0.6.17/code29 inclui guia e lições no conteúdo editorial do APK. O catálogo
  aceita esses guias mesmo quando o pacote privado instalado é anterior; não exige
  copiar novamente PDFs ou reconstruir todo o acervo. A precedência editorial atualiza
  o guia, mantendo os identificadores dos capítulos anteriores para preservar progresso.
- Esta entrega não extrai novos livros, não executa OCR, não publica ligações
  automáticas adicionais por versículo e não remove fontes do banco do usuário.
- Não altera leitor compacto, áudio pelo Menu, tradutor ou infraestrutura de produção.
- Não foi instalada nem testada em aparelho físico nesta entrega.
- O kit existente na Área de Trabalho recebeu somente o APK 0.6.17, seu checksum
  em delivery.json e a indicação de versão no LEIA-ME. O pacote de 2.389.199.361
  bytes permaneceu intacto, sem nova cópia ou backup. SHA-256 do APK:
  `7cf02fe6f69341105f34f3956d0847543b29120e3ac2b5a6720b03e3c13ada81`.

## Verificação executada

- Vitest completo: **704 testes em 112 arquivos passaram**.
- Após o ajuste de projeção móvel: **14 testes em quatro arquivos passaram**.
- `tsc --noEmit`, ESLint dos arquivos TypeScript alterados e build Vite passaram.
- Android: assembleDebug, testDebugUnitTest e lintDebug passaram; **100 testes JVM**,
  **zero erros e 49 avisos de lint**. APK 0.6.17 gerado.
- Navegador sobre o build de produção: novo nó presente na árvore; estudo de
  justificação atualizado, aprofundamento e fontes localizadas visíveis; nenhum
  erro de console capturado nesse fluxo. O novo nó estava bloqueado pelos
  pré-requisitos do perfil de QA; não se simulou progresso para contorná-los.
- A sessão Vite de desenvolvimento não respondeu ao QA inicial; a verificação
  ocorreu no servidor do build de produção. Não foi teste do acervo privado inteiro.

Os testes verificam contratos, projeção, preservação de IDs e referências. Não
substituem uma revisão teológica especializada das interpretações editoriais.
