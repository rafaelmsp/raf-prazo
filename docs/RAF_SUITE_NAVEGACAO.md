# RAF Suite — navegação integrada
Implementação de 17/12/2026, baseada no protótipo aprovado.

## Entrada e uso
- `suite.html`: catálogo de 18 destinos (8 internos, 6 públicos, 4 externos), busca por palavras sem distinção de acentos, favoritos, recentes e tema.
- `index.html`, incluindo seus hashes, permanece compatível. A Visão Geral anterior oferece um botão para a nova central.
- Cada módulo apresenta um seletor RAF Suite, acessível por clique ou Ctrl/Cmd+K; o seletor mostra os atalhos relacionados, favoritos e categorias. Atalhos contextuais existentes são recolhidos em "Atalhos deste módulo" onde havia uma faixa de navegação transversal.
- Rotas RAF abrem na mesma aba; externos, em outra. O histórico de conferências abre pela Agenda, que permite escolher a pauta arquivada, em vez de abrir um arquivo sem parâmetros.
- Portal PJe: acesso de primeiro grau descrito na Carta de Serviços do TJRJ, https://portaltj.tjrj.jus.br/documents/10136/0/carta-de-servicos-rev.-31-03-2023.pdf#page=4. Teams e demais portais são entradas gerais.

## Manutenção
`assets/raf-navigation.js` é o catálogo comum da nova central e do seletor. Preserve os links legados para compatibilidade. `raf-suite.js` renderiza o catálogo, e `raf-suite.css` e `raf-navigation.css` isolam o estilo. O login existente permite retorno a `suite.html`. Nenhuma API, RLS, banco de dados ou regra operacional mudou. Os indicadores de acesso referem-se ao roteamento atual, não a uma nova auditoria de segurança. Identificadores de favoritos e de recentes, e tema, são preferências do navegador; não são registros processuais.

## Validação
- Node: `node --test tests/test_raf_navigation.cjs` e testes regressivos dos módulos existentes.
- Browser: sessão temporária anônima do Chrome, 1366×900 e 390×844; pesquisa, favoritos, persistência, histórico, tema, filtros, seletor compartilhado, links locais, abertura externa e redirecionamento de acesso restrito à Pauta Pro.
- Não foram usadas credenciais reais; confirmação de login com conta válida continua sendo teste de homologação.
- Comparação visual com protótipo HTML: cores, largura do menu, tipografia, grade de cards, ordem das seções e estilo dos botões conferidos. Removidos rótulos de demonstração e filtros duplicados no desktop. Ícones por categoria substituem siglas decorativas. Corrigido alinhamento do ícone "Abrir"; filtros exibidos diretamente no celular. A Central nova é a entrada recomendada, sem redirecionamento automático do endereço anterior.
