# Leitura e referências com divulgação progressiva

## Alterações

- As lições históricas mantêm a explicação principal aberta. O aprofundamento
  comparativo foi separado em **Comparar interpretações**, inicialmente recolhido.
  Todos os parágrafos e referências continuam disponíveis, sem mudança nos IDs
  das lições, no progresso ou nas associações do banco.
- A projeção dos guias acadêmicos preserva essa separação; suas quatro seções
  principais permanecem, com uma seção comparativa opcional.
- **Fontes do acervo** apresenta uma linha por localizador, sem repetir título
  grande, página, trecho e justificativa ao mesmo tempo. **Conferir na fonte**
  expande o original e permite abrir o contexto/anotar. O botão de tradução
  mantém o componente existente e só é montado após expandir a referência.
- A justificativa da associação fica em **Por que esta leitura foi ligada**.
- No leitor bíblico, citações doutrinárias (`proof-text`) começam recolhidas em
  **Conferir referência teológica**. Comentários diretos continuam legíveis.
  Perspectiva/estado ficam compactos; proveniência, limites e link ao Rastro
  continuam nos detalhes. O painel detalhado também recolhe seus critérios.
- A exportação editorial mantém os parágrafos completos para leitores Android
  anteriores que ainda não reconhecem a separação de comparações. Não houve
  geração ou instalação de APK nesta tarefa.

## Validação

- Suíte completa: **709 testes / 113 arquivos passaram**.
- Após acrescentar verificação de renderização: **11 testes / quatro arquivos
  passaram**, incluindo a nova verificação das 13 seções comparativas, fechadas
  por padrão e com todos os seus parágrafos e links preservados.
- O teste estrutural anterior exigia exatamente quatro seções por aula; foi
  atualizado para exigir as quatro seções principais, permitindo a comparação
  recolhida. A confirmação de preservação cobre também a projeção Android.
- Typecheck, ESLint dos arquivos alterados e build Vite passaram.
- Requisição ao leitor de Romanos 6: HTTP 200.
- **QA visual/interativo não executado:** a ferramenta de navegador retornou
  “Local browser access is unavailable for this chat”. HTTP e renderização SSR
  não equivalem à conferência visual em navegador. Responsividade e interação
  real de expansão ainda precisam dessa conferência.

Sem migrations, alterações de SQL, reimportação de livros ou backups do acervo.
Mantida a identidade visual, usando os componentes, classes e disclosures nativos.
