# RAF Fluxos V3 — laboratório Cinematic UX

**Ambiente em desenvolvimento.** O conteúdo público utiliza apenas os quatro exemplos sintéticos do RAF Procedimentos. Não é um manual homologado, não executa atos e não contém o inventário restrito.

## Navegação

- `fluxos/index.html`: mapa geral, 14 áreas, minimapa, zoom, arraste e procedimento guiado.
- `fluxos/editor.html`: edição local de um exemplo, criação e remoção de nós e conexões, validação estrutural, desfazer/refazer, importação e exportação JSON.
- O editor não grava na nuvem, não publica alterações e não envia conteúdo a outros módulos. Dados ficam na memória; exporte um exemplo válido antes de fechar. Não inserir dados reais ou restritos.
- Tema e modo leve são preferências locais.

## Testes reproduzíveis

A partir da raiz do repositório, com Node.js 22:

```sh
node fluxos/tests/regression.cjs
node fluxos/tests/navigation-smoke.cjs
node fluxos/tests/scale.cjs
node fluxos/tests/editor.cjs
node fluxos/tests/editor-smoke.cjs
python -m http.server 8080
```

Abra `http://localhost:8080/fluxos/` e `http://localhost:8080/fluxos/editor.html` no navegador.

## Aceite ainda pendente

- Homologação em Chromium real e em Android/iOS, incluindo exportação/importação de arquivos, foco do teclado, ícones SVG, fullscreen, arraste e minimapa.
- Auditoria visual dos temas, contraste, legibilidade, comportamento com zoom e renderização em escala; 60 FPS é meta, não resultado certificado.
- Transferência do banner WebP original e acervo restante do kit.
- Modelagem integral e revisão autorizada do inventário privado; nenhuma regra real está homologada.
- Integrações com os módulos RAF, editor com persistência protegida e versionamento administrativo, segurança, publicação autorizada.

## Controle de progresso

45% do projeto global: planejamento (10), auditoria/backup (10), inventário e esquema (10), geometria do motor (5), procedimento guiado (5), editor de rascunhos (5). Os últimos 5 pontos do motor dependem da homologação real em navegador e em escala. A implementação Cinematic completa e as demais etapas permanecem em aberto.
