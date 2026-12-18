/* Raf-Prazo | Balcão Virtual — Atendimento
   Biblioteca de modelos, sem integração com sistemas do tribunal. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const phrases=[
 ["Andamentos","Digitação de mandado — aguardando expedição","Peço, por gentileza, que continue acompanhando os autos, pois o processo já se encontra na fila de digitação de mandados. A expedição será realizada oportunamente, respeitando a ordem de processamento da serventia.\n\nPosso auxiliá-lo em algo mais?","modelo",true],
 ['Abertura','Boas-vindas e regras completas','Boa tarde, Dr.(a)!\n\nInformamos que, conforme o Ato Normativo Conjunto TJ/CGJ nº 15/2026, que regulamenta o Balcão Virtual, deverão ser observadas as seguintes regras durante o atendimento:\n\n• É obrigatória a identificação do advogado(a) mediante apresentação da carteira da OAB, bem como a utilização da câmera durante o atendimento;\n• O atendimento possui duração máxima de 10 (dez) minutos;\n• Cada atendimento está limitado a 3 (três) processos por usuário.\n\nSolicitamos, por gentileza, que a câmera seja ativada e a carteira da OAB apresentada no início do atendimento, bem como que sejam observados os limites estabelecidos, a fim de possibilitar o atendimento adequado de todos os usuários.\n\nAgradecemos a compreensão.','base'],
 ['Abertura','Saudação de boas-vindas — manhã','Bom dia, Dr.(a)! Seja bem-vindo(a) ao Balcão Virtual do 2º Juizado Especial Cível de Duque de Caxias. Por gentileza, informe o número do processo e o motivo do atendimento.','modelo'],
 ['Abertura','Saudação de boas-vindas — tarde','Boa tarde, Dr.(a)! Seja bem-vindo(a) ao Balcão Virtual do 2º Juizado Especial Cível de Duque de Caxias. Por gentileza, informe o número do processo e o motivo do atendimento.','modelo'],
 ['Abertura','Regulamento — orientação breve','Dr.(a), lembramos que o atendimento pelo Balcão Virtual exige apresentação da carteira da OAB e câmera ligada, respeitando o limite de 10 minutos e de até 3 processos por atendimento, conforme as regras informadas.','modelo'],
 ['Identificação','Apresentar carteira da OAB','Dr.(a), por gentileza, apresente a carteira da OAB à câmera para que possamos conferir a identificação e dar continuidade ao atendimento.','modelo'],
 ['Identificação','Ativar a câmera','Dr.(a), por gentileza, ative a câmera durante o atendimento para prosseguirmos com a identificação.','modelo'],
 ['Identificação','Câmera e OAB','Para darmos continuidade ao atendimento, solicitamos que mantenha a câmera ligada e apresente sua carteira da OAB. Agradecemos a colaboração.','modelo'],
 ['Identificação','Informar o número do processo','Por gentileza, informe o número completo do processo, no padrão CNJ, e a finalidade da solicitação.','modelo'],
 ['Identificação','Limite de três processos','Dr.(a), o atendimento contempla até 3 (três) processos por acesso. Para consultar outros processos, solicitamos um novo atendimento.','modelo'],
 ["Identifica\u00e7\u00e3o","Atendimento a terceiros n\u00e3o habilitados nos autos","Prezado(a), nos termos do art. 4\u00ba da Resolu\u00e7\u00e3o CNJ n\u00ba 372/2021, o atendimento pelo Balc\u00e3o Virtual \u00e9 destinado aos advogados e \u00e0s partes.\n\nPara solicita\u00e7\u00f5es de provid\u00eancias processuais, orientamos que o atendimento seja realizado pela pr\u00f3pria parte ou por advogado devidamente constitu\u00eddo nos autos, observadas as hip\u00f3teses legais de representa\u00e7\u00e3o.\n\nAgradecemos a compreens\u00e3o.","modelo"],
 ['Consulta','Processando sua solicitação','Só um instante, pois estou processando sua solicitação.','base'],
 ['Consulta','Consultando o sistema','Peço apenas um momento enquanto faço a consulta.','base'],
 ['Consulta','Consulta no PJe','Peço apenas um momento enquanto faço a consulta no PJe.','modelo'],
 ['Consulta','Conferência dos autos','Por gentileza, aguarde um momento enquanto confiro os documentos e as movimentações constantes dos autos.','modelo'],
 ['Consulta','Alta demanda de processos','Devido à nossa alta demanda processual, peço que aguarde um momento para concluirmos sua solicitação.','base'],
 ['Consulta','Agradecimento pela espera','Agradeço por aguardar, Dr.(a). Estou conferindo as informações para lhe dar uma resposta precisa.','modelo'],
 ['Consulta','Consulta com mais de um processo','Dr.(a), estou verificando os processos informados. Por gentileza, aguarde enquanto concluo a conferência de cada um.','modelo'],
 ['Consulta','Informação ainda não localizada','Dr.(a), ainda não localizei a informação solicitada. Vou conferir a situação dos autos e, se necessário, orientar o encaminhamento ao setor responsável.','modelo'],
 ['Consulta','Consulta do prazo processual','Peço um momento, Dr.(a), para conferir a certidão de intimação e os registros de prazo no sistema.','modelo'],
 ['Andamentos','Acompanhar movimentação','Dr.(a), por gentileza, acompanhe as próximas movimentações do processo diretamente pelo PJe.','modelo'],
 ['Andamentos','Verificar pedido de conclusão','Dr.(a), vou verificar se o processo está apto para conclusão, conforme a situação dos autos e o fluxo da serventia.','modelo'],
 ['Andamentos','Pedido de conclusão recebido','A solicitação de conclusão será encaminhada à conferência da serventia. O atendimento não significa conclusão imediata nem previsão de decisão judicial.','modelo'],
 ['Andamentos','Multa não paga — pedido de conclusão','Dr.(a), vou conferir a decisão, o prazo para pagamento da multa e as movimentações processuais para verificar o encaminhamento do pedido de conclusão.','modelo'],
 ['Andamentos','Petição juntada','Dr.(a), vou verificar se a petição foi juntada aos autos e qual encaminhamento é cabível no andamento atual.','modelo'],
 ['Andamentos','Contestação apresentada','Dr.(a), vou conferir a contestação e a fase processual antes de informar a movimentação ou encaminhamento pertinente.','modelo'],
 ['Andamentos','Certificação do trânsito em julgado','Dr.(a), vamos repassar sua solicitação ao processante responsável para que verifique a certificação do trânsito em julgado. Pedimos, por gentileza, que acompanhe o andamento do processo pelo sistema.','modelo'],
 ['Andamentos','Certidão pendente','Dr.(a), vou verificar os documentos e os registros necessários à certidão. A conclusão dessa providência depende da conferência dos autos.','modelo'],
 ['Andamentos','Encaminhamento ao setor','Sua solicitação será submetida à conferência da serventia ou do setor responsável. Pedimos que acompanhe as movimentações do processo.','modelo'],
 ['Andamentos','Sem previsão de decisão','Dr.(a), não é possível informar uma data para apreciação judicial. Pedimos que acompanhe as movimentações oficiais do processo.','modelo'],
 ['Recursos','Contrarrazões apresentadas','As seguintes partes apresentaram contrarrazões dentro do prazo: [PARTES].','base'],
 ['Recursos','Contrarrazões — conferência','Dr.(a), vou conferir o decurso dos prazos e as contrarrazões eventualmente juntadas antes de informar a situação do recurso.','modelo'],
 ['Recursos','Envio à Turma Recursal','Dr.(a), vou verificar se os autos estão aptos ao encaminhamento à Turma Recursal, observados os registros de intimação e as contrarrazões.','modelo'],
 ['Recursos','Recurso pendente','Dr.(a), a movimentação recursal está sujeita à conferência dos autos. Vou verificar a fase atual do processo.','modelo'],
 ['Audiências','Verificar pauta da audiência','Dr.(a), vou consultar a pauta e conferir os registros do processo para verificar a data e a modalidade da audiência.','modelo'],
 ['Audiências','Link de audiência','Dr.(a), por gentileza, confira a designação da audiência e o link disponível nos autos. Se necessário, a solicitação será encaminhada à conferência da unidade.','modelo'],
 ['Audiências','Pauta em conferência','A pauta de audiências será conferida com os registros oficiais do PJe. Pedimos que acompanhe as publicações e intimações do processo.','modelo'],
 ['Execução','Pedido de bloqueio/penhora','Dr.(a), vou verificar a decisão e a situação processual antes de encaminhar o pedido de bloqueio ou penhora ao setor responsável.','modelo'],
 ['Execução','Pedido de desbloqueio','Dr.(a), vou conferir os autos para verificar a solicitação de desbloqueio. A liberação de valores depende da análise e das determinações judiciais pertinentes.','modelo'],
 ['Execução','Mandado de pagamento','Dr.(a), vou consultar a situação do mandado de pagamento. Eventual expedição depende da conferência dos autos e das determinações judiciais.','modelo'],
 ['Execução','Mandado devolvido','Dr.(a), vou conferir a devolução do mandado e a movimentação correspondente antes de orientar o encaminhamento.','modelo'],
 ['Atendimento','Providência ainda não executada','Dr.(a), a solicitação foi recebida para verificação. Só será possível confirmar a providência após o respectivo registro no sistema.','modelo'],
 ['Atendimento','Informação processual, não orientação jurídica','O Balcão Virtual presta informações sobre o andamento processual e os procedimentos da serventia, mas não substitui orientação jurídica nem antecipa decisão do juízo.','modelo'],
 ['Atendimento','Aguardar análise da serventia','Dr.(a), o pedido depende de conferência interna. Por gentileza, acompanhe a movimentação pelo sistema.','modelo'],
 ['Atendimento','Solicitação de urgência','Dr.(a), vou verificar se consta pedido de urgência nos autos e qual é o encaminhamento previsto para a situação processual.','modelo'],
 ['Encerramento','Encerramento do atendimento — manhã','Dr.(a), agradecemos o contato com o Balcão Virtual do 2º Juizado Especial Cível de Duque de Caxias. Tenha um bom dia!','modelo'],
 ['Encerramento','Encerramento do atendimento — tarde','Dr.(a), agradecemos o contato com o Balcão Virtual do 2º Juizado Especial Cível de Duque de Caxias. Tenha uma boa tarde!','modelo'],
 ['Encerramento','Limite de dez minutos','Informamos que foi atingido o limite de 10 (dez) minutos para este atendimento. Caso necessite de informações adicionais, solicitamos novo acesso ao Balcão Virtual. Agradecemos a compreensão.','modelo'],
 ['Encerramento','Limite de três processos alcançado','Dr.(a), o limite de 3 (três) processos deste atendimento foi atingido. Para outros processos, solicitamos novo acesso ao Balcão Virtual. Agradecemos a compreensão.','modelo'],
 ['Encerramento','Mais alguma solicitação?','Dr.(a), há mais alguma informação processual que possamos verificar dentro do tempo disponível para este atendimento?','modelo'],
 ["Conclusão","Pedido de conclusão — primeira resposta","Dr.(a), por gentileza, informe o número do processo e o ID da petição que motivou o pedido de conclusão, para que possamos verificar a situação dos autos.","modelo"],
 ["Conclusão","Pedido de conclusão — conferência","Dr.(a), vou verificar a existência de petições pendentes, prazos em curso e demais providências necessárias antes de informar se os autos estão aptos à conclusão.","modelo"],
 ["Conclusão","Processo já concluso","Dr.(a), conforme consulta ao PJe, os autos já se encontram conclusos. Pedimos que acompanhe as próximas movimentações pelo sistema. Não há previsão de apreciação a ser informada neste atendimento.","modelo"],
 ["Conclusão","Conclusão efetivada — confirmar somente após o ato","Dr.(a), informamos que os autos foram encaminhados à conclusão, conforme movimentação registrada no PJe. Pedimos que acompanhe o andamento processual pelo sistema.","modelo"],
 ["Conclusão","Solicitação reiterada de conclusão","Dr.(a), compreendemos a solicitação. Vou verificar se o pedido anterior já foi tratado e se há alguma pendência para encaminhamento dos autos à conclusão.","modelo"],
 ["Conclusão","Prazo processual em curso — após conferência","Dr.(a), consta prazo processual em curso. A possibilidade de encaminhamento à conclusão deverá ser verificada conforme a situação dos autos e as determinações do juízo.","modelo"],
 ["Conclusão","Pedido de urgência ou tutela","Dr.(a), vou verificar se o pedido de urgência consta dos autos e se já houve apreciação, para identificar o encaminhamento cabível conforme a rotina da serventia.","modelo"],
 ["Conclusão","Pedido de prioridade","Dr.(a), vou conferir se consta pedido ou reconhecimento de prioridade nos autos. O atendimento não implica alteração automática da ordem de apreciação.","modelo"],
 ["Conclusão","Petição ainda não apreciada","Dr.(a), vou conferir a petição indicada e a movimentação mais recente para verificar a providência cabível. Não é possível antecipar o teor ou a data da decisão.","modelo"],
 ["Conclusão","Conclusão depende de providência anterior","Dr.(a), foi identificada providência pendente nos autos: [INFORMAR PROVIDÊNCIA CONFIRMADA]. O encaminhamento à conclusão será avaliado conforme o cumprimento das etapas aplicáveis.","modelo"],
 ["Conclusão","Solicitação recebida para conferência","Dr.(a), registramos a solicitação para conferência pela serventia. Pedimos que acompanhe as movimentações no PJe. O atendimento não confirma que os autos já foram conclusos.","modelo"],
 ["Precatórios e RPV","Consulta inicial de precatório ou RPV","Dr.(a), por gentileza, informe o número do processo de origem e, se disponível, o número do requisitório, indicando se a consulta se refere a precatório ou RPV.","modelo"],
 ["Precatórios e RPV","Pedido de expedição","Dr.(a), vou verificar se há determinação de expedição do requisitório e se consta alguma providência pendente nos autos. Não é possível confirmar a expedição antes da conferência.","modelo"],
 ["Precatórios e RPV","Requisitório já expedido — após conferência","Dr.(a), conforme o registro localizado nos autos, consta a expedição do requisitório. Por gentileza, acompanhe as movimentações oficiais e o canal indicado no próprio expediente.","modelo"],
 ["Precatórios e RPV","Expedição ainda não localizada","Dr.(a), até o momento não localizei registro de expedição na consulta realizada. Vou conferir os autos e o encaminhamento pertinente, sem antecipar prazo para a providência.","modelo"],
 ["Precatórios e RPV","Consulta de pagamento","Dr.(a), vou verificar se há informação oficial de pagamento ou depósito disponível nos autos ou no sistema competente. A existência do requisitório, por si só, não confirma o pagamento.","modelo"],
 ["Precatórios e RPV","Previsão de pagamento ou posição na fila","Dr.(a), não disponho de previsão confirmada de pagamento neste atendimento. A informação deverá ser consultada nos registros oficiais do órgão responsável pelo requisitório.","modelo"],
 ["Precatórios e RPV","Divergência de valores ou dados","Dr.(a), por gentileza, indique a divergência e o documento correspondente. Vou verificar a movimentação e orientar quanto ao encaminhamento administrativo cabível, sem alterar valores ou dados por solicitação verbal.","modelo"],
 ["Precatórios e RPV","Pedido de liberação de valores","Dr.(a), vou conferir se há registro de depósito e determinação de liberação. A disponibilidade ou liberação dos valores somente poderá ser confirmada com base nos registros oficiais.","modelo"],
 ["Precatórios e RPV","Competência do setor responsável","Dr.(a), vou verificar qual unidade ou setor consta como responsável pelo requisitório para orientar a consulta pelo canal oficial adequado.","modelo"],
 ["Cartas precatórias","Consulta de carta precatória","Dr.(a), por gentileza, informe o número do processo de origem e, se disponível, o número da carta precatória e o juízo destinatário, para que possamos conferir o andamento.","modelo"],
 ["Cartas precatórias","Expedição ou devolução de carta precatória","Dr.(a), vou verificar se consta expedição, distribuição, cumprimento ou devolução da carta precatória, conforme os registros disponíveis nos autos.","modelo"],
 ["Cartas precatórias","Carta precatória sem retorno","Dr.(a), não localizei registro de retorno na consulta realizada. Vou conferir o expediente e verificar se há orientação de acompanhamento ou providência pendente.","modelo"]
];
const categories=['Todas','★ Favoritos',...new Set(phrases.map(p=>p[0]))],state={category:'Todas',query:''};
// Persist only static model identifiers, never process numbers or copied text.
const FAVORITES_KEY='raf-prazo:balcao:favorites:v1';
const phraseId=p=>JSON.stringify([p[0],p[1]]);
const knownIds=new Set(phrases.map(phraseId));
const ORDER_KEY='raf-prazo:balcao:order:v1';
const phrasesById=new Map(phrases.map(p=>[phraseId(p),p]));
function readOrder(){
 let saved=[];
 try{const data=JSON.parse(localStorage.getItem(ORDER_KEY));if(Array.isArray(data))saved=data}catch(_){}
 return [...new Set([...saved.filter(id=>knownIds.has(id)),...knownIds])];
}
// Reorder only the visible slots; entries hidden by a search or category stay in place.
function reorderVisible(order,visible,source,target){
 const from=visible.indexOf(source),to=visible.indexOf(target);
 if(from<0||to<0||from===to)return order;
 const next=[...visible],visibleIds=new Set(visible);
 next.splice(from,1);next.splice(to,0,source);
 let index=0;
 return order.map(id=>visibleIds.has(id)?next[index++]:id);
}
function readFavorites(){
 try{
  const saved=JSON.parse(localStorage.getItem(FAVORITES_KEY));
  if(Array.isArray(saved))return new Set(saved.filter(id=>knownIds.has(id)));
 }catch(_){}
 return new Set(phrases.filter(p=>p[4]===true).map(phraseId));
}
const create=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e};
function init(){
 const main=document.getElementById('mainContent'),nav=document.getElementById('navBalcaoVirtual');
 if(!main||!nav)return;
 const section=create('section','raf-bv-view');section.id='rafBalcaoView';section.hidden=true;
 section.innerHTML='<div class="raf-bv-hero"><div><span class="raf-bv-eyebrow">FERRAMENTAS JURÍDICAS · 2º JEC</span><h1>Balcão Virtual — Atendimento</h1><p>Frases prontas para copiar e utilizar no Teams. Organizadas por etapa do atendimento, incluindo conclusão, precatórios, RPV e cartas precatórias.</p></div><button type="button" id="rafBvReturn" class="raf-bv-return">← Calculadora</button></div><div class="raf-bv-warning"><strong>Antes de enviar:</strong> confira o número do processo, a situação dos autos e as regras vigentes do Balcão Virtual. Os modelos não confirmam providências nem enviam mensagens automaticamente.</div><div class="raf-bv-filters"><label>Buscar mensagem<input type="search" id="rafBvSearch" placeholder="Ex.: conclusão, precatório, RPV, carta precatória" autocomplete="off"></label><label>Número do processo (opcional)<input type="text" id="rafBvProcess" placeholder="0000000-00.0000.8.19.0000" autocomplete="off"></label></div><div class="raf-bv-category-tabs" id="rafBvCategories" aria-label="Filtrar por assunto"></div><div class="raf-bv-count" id="rafBvCount"></div><div class="raf-bv-list" id="rafBvList"></div><p class="raf-bv-feedback" role="status" aria-live="polite" id="rafBvFeedback"></p>';
 main.append(section);
 const $=id=>document.getElementById(id);
 const favorites=readFavorites();
 let order=readOrder(),drag=null;
 const isFavorite=p=>favorites.has(phraseId(p));
 function toggleFavorite(p){
  const id=phraseId(p);
  const enabled=!favorites.has(id);
  if(enabled)favorites.add(id);else favorites.delete(id);
  let persisted=true;
  try{localStorage.setItem(FAVORITES_KEY,JSON.stringify([...favorites]))}catch(_){persisted=false}
  $('rafBvFeedback').textContent=(enabled?'Mensagem adicionada aos favoritos.':'Mensagem removida dos favoritos.')+(persisted?'':' Alteração válida apenas nesta sessão.');
 }
 function updateFavoriteButton(button,p){
  const active=isFavorite(p);
  button.textContent=active?'★':'☆';
  button.setAttribute('aria-pressed',String(active));
  button.setAttribute('aria-label',(active?'Remover dos favoritos: ':'Adicionar aos favoritos: ')+p[1]);
  button.title=active?'Remover dos favoritos':'Adicionar aos favoritos';
 }
 const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const interpolated=text=>text.replaceAll('[NÚMERO DO PROCESSO]',$('rafBvProcess').value.trim()||'[NÚMERO DO PROCESSO]');
 async function copy(text,btn){
  let ok=false;
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(text);ok=true}}catch(_){}
  if(!ok){
   const tmp=create('textarea');tmp.value=text;tmp.style.cssText='position:fixed;left:-9999px;opacity:0';document.body.append(tmp);tmp.focus();tmp.select();
   try{ok=document.execCommand('copy')}catch(_){}
   tmp.remove();
  }
  if(ok){btn.textContent='✓ Copiado';btn.classList.add('is-copied');$('rafBvFeedback').textContent='Mensagem copiada. Confira os dados antes de enviá-la.'}
  else{$('rafBvFeedback').textContent='Não foi possível copiar a mensagem. Selecione o texto e copie-o manualmente.'}
 }
 function renderCats(){
  const root=$('rafBvCategories');root.replaceChildren();
  for(const category of categories){
   const button=create('button','raf-bv-category',category);button.type='button';button.setAttribute('aria-pressed',String(state.category===category));
   button.addEventListener('click',()=>{state.category=category;renderCats();render()});root.append(button);
  }
 }
 function cards(){return [...$('rafBvList').querySelectorAll('.raf-bv-card')]}
 const layoutAnimations=new Map();
 const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const translate=(x,y)=>'translate3d('+x+'px,'+y+'px,0)';
 let settling=null;
 function stopLayoutAnimations(){
  for(const animation of layoutAnimations.values())animation.cancel();
  layoutAnimations.clear();
 }
 // FLIP: capture visible positions, change the grid, then animate the delta.
 function animateLayout(change,skip,animate=true){
  const items=cards(),before=new Map(items.map(card=>[card,card.getBoundingClientRect()]));
  stopLayoutAnimations();
  change();
  if(!animate||reducedMotion())return;
  for(const card of items){
   if(card===skip||typeof card.animate!=='function')continue;
   const a=before.get(card),b=card.getBoundingClientRect(),dx=a.left-b.left,dy=a.top-b.top;
   if(Math.abs(dx)<.5&&Math.abs(dy)<.5)continue;
   const animation=card.animate([{transform:translate(dx,dy)},{transform:translate(0,0)}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});
   layoutAnimations.set(card,animation);
   const clean=()=>{if(layoutAnimations.get(card)===animation)layoutAnimations.delete(card)};
   animation.finished.then(clean,clean);
  }
 }
 function saveOrder(){
  let persisted=true;
  try{localStorage.setItem(ORDER_KEY,JSON.stringify(order))}catch(_){persisted=false}
  $('rafBvFeedback').textContent=persisted?'Ordem das mensagens salva.':'Ordem alterada apenas nesta sessão.';
 }
 function moveCard(source,target){
  const items=cards(),visible=items.map(card=>card.dataset.phraseId);
  const next=reorderVisible(order,visible,source.dataset.phraseId,target.dataset.phraseId);
  if(next===order)return;
  order=next;
  const byId=new Map(items.map(card=>[card.dataset.phraseId,card]));
  animateLayout(()=>$('rafBvList').append(...order.filter(id=>byId.has(id)).map(id=>byId.get(id))));
  saveOrder();
  source.querySelector('.raf-bv-grip')?.focus({preventScroll:true});
 }
 function layoutRect(card){
  const r=card.getBoundingClientRect();
  if(!layoutAnimations.has(card))return r;
  // Hit-test at the destination, not the in-flight animation position.
  const matrix=new DOMMatrixReadOnly(getComputedStyle(card).transform);
  return {left:r.left-matrix.e,right:r.right-matrix.e,top:r.top-matrix.f,bottom:r.bottom-matrix.f};
 }
 function targetAt(x,y){
  const bounds=$('rafBvList').getBoundingClientRect();
  if(x<bounds.left||x>bounds.right||y<bounds.top||y>bounds.bottom)return null;
  let closest=null,distance=Infinity;
  for(const card of drag.preview){
   const r=layoutRect(card),dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=dx*dx+dy*dy;
   if(d<distance){closest=card;distance=d}
  }
  return closest;
 }
 function scrollPosition(){return main.scrollHeight>main.clientHeight+1?main.scrollTop:window.scrollY}
 function positionGhost(current){
  // Keep the lifted card inside the viewport horizontally, including on narrow screens.
  const width=current.ghost.offsetWidth,maxX=Math.max(0,window.innerWidth-width);
  const x=Math.min(maxX,Math.max(0,current.x-current.offsetX));
  current.ghost.style.transform=translate(x,current.y-current.offsetY);
 }
 function beginDrag(current){
  const rect=current.card.getBoundingClientRect();
  current.preview=cards();current.original=[...current.preview];
  current.offsetX=current.startX-rect.left;current.offsetY=current.startY-rect.top;
  current.ghost=current.card.cloneNode(true);
  current.ghost.classList.add('raf-bv-drag-ghost');
  current.ghost.setAttribute('aria-hidden','true');current.ghost.inert=true;
  current.ghost.removeAttribute('data-phrase-id');
  current.ghost.style.width=rect.width+'px';current.ghost.style.height=rect.height+'px';
  // Copy the current theme variables in case the theme is scoped to the app.
  const computed=getComputedStyle(current.card);
  for(const name of ['--paper','--paper2','--text','--muted','--line','--line2','--accent','--accentline','--accentbg','--ok','--okbg'])current.ghost.style.setProperty(name,computed.getPropertyValue(name));
  document.body.append(current.ghost);positionGhost(current);
  current.card.classList.add('is-dragging','is-drop-target');
  $('rafBvList').classList.add('is-reordering');
  current.active=true;current.valid=true;
  current.frame=requestAnimationFrame(scrollDrag);
 }
 function updateDrop(){
  if(!drag?.active)return;
  positionGhost(drag);
  const target=targetAt(drag.x,drag.y);
  drag.valid=!!target;
  if(!target||target===drag.card)return;
  const scroll=scrollPosition();
  // Prevent oscillation when cards of different heights shift underneath a stationary pointer.
  if(drag.lastSwap&&Math.hypot(drag.x-drag.lastSwap.x,drag.y-drag.lastSwap.y,scroll-drag.lastSwap.scroll)<8)return;
  const from=drag.preview.indexOf(drag.card),to=drag.preview.indexOf(target);
  if(from===to)return;
  drag.preview.splice(from,1);drag.preview.splice(to,0,drag.card);
  drag.lastSwap={x:drag.x,y:drag.y,scroll};
  animateLayout(()=>drag.preview.forEach((card,i)=>{card.style.order=String(i)}),drag.card);
 }
 function scrollDrag(){
  if(!drag?.active)return;
  const scroller=main.scrollHeight>main.clientHeight+1?main:null,rect=scroller?.getBoundingClientRect();
  const top=Math.max(rect?.top??0,0),bottom=Math.min(rect?.bottom??window.innerHeight,window.innerHeight),edge=52;
  let delta=0;
  if(drag.y<top+edge)delta=-Math.min(18,(top+edge-drag.y)*.35);
  else if(drag.y>bottom-edge)delta=Math.min(18,(drag.y-bottom+edge)*.35);
  if(delta){
   const before=scrollPosition();
   if(scroller)scroller.scrollTop+=delta;else window.scrollBy(0,delta);
   if(scrollPosition()!==before)updateDrop();
  }
  drag.frame=requestAnimationFrame(scrollDrag);
 }
 function finishSettlement(){
  if(!settling)return;
  const current=settling;settling=null;
  current.animation?.cancel();current.ghost.remove();
  current.card.classList.remove('is-dragging','is-drop-target');
 }
 function settleGhost(current,animate){
  if(!current.ghost)return;
  const finish=()=>{if(settling?.ghost===current.ghost)finishSettlement()};
  settling={ghost:current.ghost,card:current.card,animation:null};
  if(!animate||reducedMotion()||typeof current.ghost.animate!=='function'){finish();return}
  const r=current.card.getBoundingClientRect();
  const animation=current.ghost.animate([{transform:current.ghost.style.transform},{transform:translate(r.left,r.top)}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
  settling.animation=animation;
  animation.finished.then(finish,finish);
 }
 function finishDrag(commit=false,animate=true){
  if(!drag)return;
  const current=drag;drag=null;
  if(current.frame)cancelAnimationFrame(current.frame);
  $('rafBvList').classList.remove('is-reordering');
  if(current.handle.hasPointerCapture(current.pointerId))current.handle.releasePointerCapture(current.pointerId);
  if(!current.active)return;
  const shouldCommit=commit&&current.valid,from=current.original.indexOf(current.card),to=current.preview.indexOf(current.card);
  if(shouldCommit&&from!==to){
   const visible=current.original.map(card=>card.dataset.phraseId);
   order=reorderVisible(order,visible,current.card.dataset.phraseId,current.original[to].dataset.phraseId);
   // Visual order was already applied via CSS; commit the DOM only after pointer capture ends.
   $('rafBvList').append(...current.preview);
   current.preview.forEach(card=>card.style.removeProperty('order'));
   saveOrder();current.handle.focus({preventScroll:true});
  }else{
   animateLayout(()=>current.original.forEach(card=>card.style.removeProperty('order')),current.card,animate);
  }
  settleGhost(current,animate);
 }
 function cancelDrag(animate=true){finishDrag(false,animate)}
 function wireGrip(handle,card){
  handle.addEventListener('pointerdown',event=>{
   if(event.button!==0||!event.isPrimary||cards().length<2)return;
   cancelDrag(false);finishSettlement();
   drag={handle,card,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,active:false,frame:0};
   handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove',event=>{
   if(!drag||drag.handle!==handle||drag.pointerId!==event.pointerId)return;
   drag.x=event.clientX;drag.y=event.clientY;
   if(!drag.active){
    if(Math.hypot(drag.x-drag.startX,drag.y-drag.startY)<5)return;
    beginDrag(drag);
   }
   event.preventDefault();updateDrop();
  });
  handle.addEventListener('pointerup',event=>{
   if(!drag||drag.handle!==handle||drag.pointerId!==event.pointerId)return;
   drag.x=event.clientX;drag.y=event.clientY;updateDrop();
   finishDrag(true);
  });
  const cancel=event=>{if(drag?.handle===handle&&drag.pointerId===event.pointerId)cancelDrag()};
  handle.addEventListener('pointercancel',cancel);
  handle.addEventListener('lostpointercapture',cancel);
  handle.addEventListener('keydown',event=>{
   if(event.key==='Escape'){cancelDrag();return}
   const directions={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1};
   if(!Object.hasOwn(directions,event.key))return;
   event.preventDefault();
   const items=cards(),target=items[items.indexOf(card)+directions[event.key]];
   if(target)moveCard(card,target);
  });
 }
 window.addEventListener('blur',cancelDrag);
 window.addEventListener('keydown',event=>{if(event.key==='Escape')cancelDrag()});
 function render(){
  cancelDrag(false);finishSettlement();stopLayoutAnimations();
  const query=normal(state.query.trim()),filtered=order.map(id=>phrasesById.get(id)).filter(p=>(state.category==='Todas'||(state.category==='★ Favoritos'?isFavorite(p):p[0]===state.category))&&(!query||normal(p.join(' ')).includes(query)));
  const root=$('rafBvList');root.replaceChildren();$('rafBvCount').textContent=filtered.length+' mensagens disponíveis'+(filtered.length>1?' · Arraste pelo ícone de pontos para organizar.':'');
  if(!filtered.length){root.append(create('p','raf-bv-empty',state.category==='★ Favoritos'&&!query?'Nenhuma mensagem favorita. Use a estrela nos cartões para adicionar.':'Nenhuma frase encontrada. Tente outra pesquisa.'));return}
  for(const p of filtered){
   const card=create('article','raf-bv-card'),info=create('div','raf-bv-card-body'),head=create('div','raf-bv-card-meta');
   card.dataset.phraseId=phraseId(p);
   head.append(create('span','raf-bv-category-tag',p[0]),create('span','raf-bv-model-tag',p[3]==='base'?'Texto-base recuperado':'Modelo complementar'));
   info.append(head,create('h2','',p[1]),create('p','raf-bv-phrase',interpolated(p[2])));
   const btn=create('button','raf-bv-copy','Copiar');btn.type='button';btn.setAttribute('aria-label','Copiar frase: '+p[1]);
   btn.addEventListener('click',()=>copy(interpolated(p[2]),btn));
   const actions=create('div','raf-bv-card-actions'),star=create('button','raf-bv-favorite');
   star.type='button';updateFavoriteButton(star,p);
   star.addEventListener('click',()=>{
    toggleFavorite(p);
    if(state.category==='★ Favoritos'&&!isFavorite(p)){
     render();
     (root.querySelector('.raf-bv-favorite')||$('rafBvCategories').querySelector('[aria-pressed="true"]'))?.focus();
    }else updateFavoriteButton(star,p);
   });
   const tools=create('div','raf-bv-card-tools'),grip=create('button','raf-bv-grip');
   grip.type='button';
   grip.title='Arraste para reorganizar (ou use as setas do teclado)';
   grip.setAttribute('aria-label','Mover mensagem: '+p[1]+'. Arraste ou use as setas do teclado.');
   grip.disabled=filtered.length<2;wireGrip(grip,card);
   tools.append(grip,star);actions.append(tools,btn);card.append(info,actions);root.append(card);
  }
 }
 const app=$('app');
 function show(on,updateUrl){
  if(on)window.dispatchEvent(new CustomEvent('raf-prazo:section',{detail:{name:'balcao'}}));
  if(!on){cancelDrag(false);finishSettlement();stopLayoutAnimations()}
  app.classList.toggle('raf-bv-active',on);section.hidden=!on;
  nav.classList.toggle('active',on);$('navCalc')?.classList.toggle('active',!on);
  if(on){render();window.scrollTo(0,0)}
  if(updateUrl){const newUrl=on?'#balcao-virtual':location.pathname+location.search;history.replaceState(null,'',newUrl)}
 }
 window.addEventListener('raf-prazo:section',event=>{
  if(event.detail?.name!=='balcao'&&!section.hidden)show(false,false);
 });
 nav.addEventListener('click',()=>show(true,true));
 $('rafBvReturn').addEventListener('click',()=>show(false,true));
 for(const id of ['navCalc','navCalendar'])$(id)?.addEventListener('click',()=>{if(!section.hidden)show(false,true)},true);
 $('rafBvSearch').addEventListener('input',e=>{state.query=e.target.value;render()});
 $('rafBvProcess').addEventListener('input',render);
 window.addEventListener('hashchange',()=>show(location.hash==='#balcao-virtual',false));
 renderCats();render();if(location.hash==='#balcao-virtual')show(true,false);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
