# RAF Pauta 2.7 — Pauta online pública

Sem login ou chave solicitada ao usuário. O frontend usa somente a chave **publishable**, nunca service_role. Projeto Supabase RAF Gestor Pendências (plano Free), tabela isolada `raf_pauta_publica_v1`. Apenas um espaço compartilhado, qualquer visitante pode ler, modificar e limpar. **Apenas documentos e observações autorizados para divulgação pública.** Não enviar processos sigilosos, dados pessoais não autorizados ou documentos institucionais restritos.

- Importação PDF: confirmação explícita para publicar; cancelar mantém modo local. Uma pauta existente não é publicada automaticamente. Se houver outra online, a local é preservada.
- Até 5 MiB de PDF e aproximadamente 900 KiB de dados extraídos por pauta; arquivo e tabela ficam juntos na mesma linha. Limpeza atômica remove ambos e incrementa a revisão. A exclusão não apaga downloads, backups do serviço ou cópias feitas por terceiros.
- Consulta automática em outro PC sem pauta local; atualização a cada 5 segundos quando aba visível. Revisão condicional (compare-and-swap) impede sobrescrita acidental. Conflito mantém alterações na tela para exportação e requer abrir a versão online. Offline não confirma salvamento remoto. Não fechar aba com alterações pendentes.
- O PDF online é obtido sob demanda, não gravado no IndexedDB local. O modo local, exportação e backups protegidos continuam disponíveis.
- A tabela não contém dados reais de teste. O escopo é público intencionalmente; não constitui controle de acesso.

- Classificação 3 (vermelho): Retirado de pauta. O código numérico é preservado; registros anteriores com código 3 passam a exibir este significado.

- Classificação 5 (laranja): Pendência de regularização; a legenda antiga genérica Laranja é migrada na restauração de sessões. Legendas personalizadas continuam permitidas.


## V3.0 Premium
Identidade azul-marinho com acentos dourados, 51 recortes WebP originais, botões ilustrados, oito estados com símbolos distintos, indicadores quantitativos reais, estado vazio e acervo visual consultável. O modo expandido mantém a tabela e as classificações visíveis. Motor de sincronização, banco, PDF, certidões e atalhos existentes mantidos. As ilustrações são decorativas e não indicam situação oficial do PJe.
