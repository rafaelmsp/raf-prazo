/* Regression test of actual Balcao Virtual phrase library and menu wiring. */
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const js=fs.readFileSync(path.join(root,'assets/balcao-virtual.js'),'utf8');
const css=fs.readFileSync(path.join(root,'assets/balcao-virtual.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const template=fs.readFileSync(path.join(root,'src/template.html'),'utf8');
const marker="const categories=['Todas',";
assert.ok(js.includes(marker),'Could not find phrase library');
const instrumented=js.replace(marker,"globalThis.__testPhrases=phrases;\n"+marker);
const ctx={document:{readyState:'loading',addEventListener(){}},Set,Array,String,Object,RegExp};
vm.runInNewContext(instrumented,ctx,{timeout:1500});
const phrases=ctx.__testPhrases;
test('Biblioteca extensa e categorizada',()=>{
 assert.ok(phrases.length>=47,'At least 47 curated phrases must remain available');
 const cats=new Set(phrases.map(p=>p[0]));
 for(const cat of ['Abertura','Identificação','Consulta','Andamentos','Recursos','Audiências','Execução','Atendimento','Encerramento'])assert.ok(cats.has(cat),cat);
 for(const phrase of phrases){
  assert.ok(phrase.length===4||phrase.length===5);
  if(phrase.length===5)assert.equal(typeof phrase[4],'boolean');
 }
 assert.ok(phrases.some(phrase=>phrase[4]===true),'A biblioteca mantém os favoritos');
 for(const phrase of phrases)assert.ok(phrase[2].length>=24,phrase[1]);
});
test('Opening rules are preserved in copyable text',()=>{
 const initial=phrases.find(p=>p[1]==='Boas-vindas e regras completas')?.[2];
 for(const needle of ['Ato Normativo Conjunto TJ/CGJ nº 15/2026','carteira da OAB','câmera','10 (dez) minutos','3 (três) processos'])assert.ok(initial.includes(needle),needle);
});
test('Pages retain main calculator and load Balcao page',()=>{
 for(const file of [html,template]){
  for(const part of ['id="mainContent"','id="navBalcaoVirtual"','assets/balcao-virtual.js?v=7','assets/balcao-virtual.css?v=4'])assert.ok(file.includes(part),part);
  assert.ok(file.includes('function renderCalendar()'));
  assert.ok(file.includes('rafEmbeddedBase'));
 }
 assert.ok(css.includes('.raf-bv-active #mainContent > :not(#rafBalcaoView)'));
 assert.ok(css.includes('.raf-bv-copy'));
 assert.ok(css.includes('@media(max-width:650px)'));
});
test('Copy button receives correct text, without sending data',()=>{
 for(const part of ["navigator.clipboard.writeText(text)","document.execCommand('copy')","btn.setAttribute('aria-label'","copy(interpolated(p[2]),btn)",'id="rafBvSearch"','id="rafBvProcess"','id="rafBvReturn"'])assert.ok(js.includes(part),part);
 assert.ok(!/fetch\(|XMLHttpRequest|WebSocket/.test(js),'Clipboard module must not transmit user data');
 assert.ok(!/innerHTML\s*=\s*.*phrase/i.test(js),'Phrase text should use textContent, not HTML');
});

test('Third-party identification guidance preserves legal representation exceptions',()=>{
 const phrase=phrases.find(p=>p[1]==="Atendimento a terceiros n\u00e3o habilitados nos autos");
 assert.ok(phrase);
 assert.equal(phrase[0],"Identifica\u00e7\u00e3o");
 assert.equal(phrase[2],"Prezado(a), nos termos do art. 4\u00ba da Resolu\u00e7\u00e3o CNJ n\u00ba 372/2021, o atendimento pelo Balc\u00e3o Virtual \u00e9 destinado aos advogados e \u00e0s partes.\n\nPara solicita\u00e7\u00f5es de provid\u00eancias processuais, orientamos que o atendimento seja realizado pela pr\u00f3pria parte ou por advogado devidamente constitu\u00eddo nos autos, observadas as hip\u00f3teses legais de representa\u00e7\u00e3o.\n\nAgradecemos a compreens\u00e3o.");
});

test('Favorite state preserves defaults, valid stored IDs, and removal of all defaults',()=>{
 const mark="const create=(tag,cls,value)=>";
 const source=js.replace(mark,"globalThis.__favorites={readFavorites,phraseId,phrases};\n"+mark);
 let stored=null;
 const localStorage={getItem:key=>stored};
 const sandbox={document:{readyState:'loading',addEventListener(){}},localStorage};
 vm.runInNewContext(source,sandbox,{timeout:1500});
 const {readFavorites,phraseId,phrases}=sandbox.__favorites;
 const defaults=[...phrases].filter(p=>p[4]===true).map(phraseId);
 assert.deepEqual([...readFavorites()],defaults);
 assert.equal(new Set(phrases.map(phraseId)).size,phrases.length,'Every phrase must have a unique favorite ID');
 const custom=phraseId(phrases.find(p=>p[4]!==true));
 stored=JSON.stringify([custom,'unknown-id',custom]);
 assert.deepEqual([...readFavorites()],[custom]);
 stored='[]';
 assert.equal(readFavorites().size,0,'Removing all favorites must not restore defaults');
 stored='invalid';
 assert.deepEqual([...readFavorites()],defaults);
 assert.ok(js.includes("star.addEventListener('click'"));
 assert.ok(js.includes("state.category==='★ Favoritos'?isFavorite(p)"));
 assert.ok(css.includes('.raf-bv-favorite[aria-pressed="true"]'));
});

test('Custom order restores saved IDs, adds new models and preserves hidden slots',()=>{
 const marker="const create=(tag,cls,value)=>";
 const source=js.replace(marker,"globalThis.__order={readOrder,reorderVisible,phraseId,phrases};\n"+marker);
 let stored=null;
 const sandbox={document:{readyState:'loading',addEventListener(){}},localStorage:{getItem:()=>stored}};
 vm.runInNewContext(source,sandbox,{timeout:1500});
 const {readOrder,reorderVisible,phraseId,phrases}=sandbox.__order;
 const defaults=[...phrases].map(phraseId);
 assert.deepEqual([...readOrder()],defaults);
 const [a,b,c,d]=defaults;
 stored=JSON.stringify([c,'removed-model',a,c]);
 assert.deepEqual([...readOrder()],[c,a,...defaults.filter(id=>id!==c&&id!==a)]);
 stored='broken';
 assert.deepEqual([...readOrder()],defaults);
 const order=[a,b,c,d],visible=[a,c,d];
 assert.deepEqual([...reorderVisible(order,visible,d,a)],[d,b,a,c]);
 assert.deepEqual([...reorderVisible(order,visible,a,d)],[c,b,d,a]);
 assert.equal(reorderVisible(order,visible,b,d),order);
 assert.equal(reorderVisible(order,visible,a,a),order);
 assert.ok(js.includes("handle.addEventListener('pointerdown'"));
 assert.ok(js.includes("handle.addEventListener('pointerup'"));
 assert.ok(css.includes('.raf-bv-card.is-drop-target'));
});


test('Drag preview animates the grid before committing and respects reduced motion',()=>{
 for(const part of ["card.animate([{transform:translate(dx,dy)}","current.ghost=current.card.cloneNode(true)","current.ghost.inert=true","drag.preview.forEach((card,i)=>{card.style.order=String(i)})","$('rafBvList').append(...current.preview)","finishDrag(true)","(prefers-reduced-motion: reduce)"])assert.ok(js.includes(part),part);
 for(const part of ['.raf-bv-card.raf-bv-drag-ghost','position:fixed','pointer-events:none','.raf-bv-card.is-drop-target'])assert.ok(css.includes(part),part);
});
