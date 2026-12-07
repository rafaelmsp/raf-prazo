'use strict';
(function(){
const labels={novo:'Não analisado',regular:'Regular',atencao:'Atenção',irregular:'Irregular',resolvido:'Resolvido'};
const auditHeaders={status:'Situação RAF',notes:'Observações RAF',issue:'Irregularidade RAF',action:'Providência RAF',dest:'Encaminhamento RAF',phase:'Fase processual RAF',tag:'Etiqueta RAF',date:'Data da auditoria RAF'};
const txt=v=>String(v??'');
const key=v=>{const t=txt(v).trim();return /^(?:\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}|\d{20})$/.test(t)?t.replace(/\D/g,''):'';};
const norm=v=>txt(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const raw=(r,k)=>k.startsWith('extra:')?txt(r.extra?.[k.slice(6)]):txt(r[k]);
function review(r){return labels[r.auditReview]||labels[r.status]||(r.issue||r.notes&&r.notes!=='Aguardando conferência'?'Atenção':'Não analisado');}
function track(old,r,k){const before=raw(old,k),after=raw(r,k);if(before===after)return;if(k==='proc'){r.auditSourceProc=old.auditSourceProc||old.proc;return;}const edits={...(r.auditEdits||{})},layout=state.auditExcelLayouts?.[old.excelLayout];if(!Object.hasOwn(edits,k))edits[k]={before,header:layout?.headers?.[k]||(k.startsWith('extra:')?k.slice(6):'')};if(edits[k].before===after)delete edits[k];r.auditEdits=edits;}
function payload(rows,layouts){const by=new Map(),conflicts=new Set();let ignored=0,identity=0;for(const r of rows){const changes=Object.create(null),status=review(r),hadReview=status!=='Não analisado'||!!r.auditReviewedAt||!!r.auditHistory?.length;const put=(h,v,expected,source=false)=>{if(!h||!h.trim()||norm(h)==='processo'||norm(h)==='numero do processo')return;changes[h]={header:h,value:txt(v),expected:expected===null?null:txt(expected),source};};
if(hadReview){put(auditHeaders.status,status,null);put(auditHeaders.notes,r.notes==='Aguardando conferência'?'':r.notes,null);if(r.auditReviewedAt||r.auditHistory?.length)put(auditHeaders.date,r.date,null);}
for(const k of ['issue','action','dest','tag','phase'])if(raw(r,k).trim()&&(k!=='phase'||r.phase!=='Outra')&&(hadReview||r.auditEdits?.[k]||!layouts?.[r.excelLayout]?.headers?.[k]))put(auditHeaders[k],raw(r,k),null);
if(!hadReview&&r.notes&&r.notes!=='Aguardando conferência'&&!layouts?.[r.excelLayout]?.headers?.notes)put(auditHeaders.notes,r.notes,null);
const layout=layouts?.[r.excelLayout];
for(const [k,edit] of Object.entries(r.auditEdits||{})){if(!edit||typeof edit.before!=='string'||k==='proc')continue;const h=edit.header||layout?.headers?.[k]||(k.startsWith('extra:')?k.slice(6):'');if(k==='status'){put(auditHeaders.status,status,null);continue;}if(h)put(h,raw(r,k),edit.before,true);else if(auditHeaders[k])put(auditHeaders[k],raw(r,k),null);}
if(r.auditSourceProc&&key(r.auditSourceProc)!==key(r.proc))identity++;
if(!Object.keys(changes).length)continue;const cnj=key(r.auditSourceProc||r.proc);if(!cnj){ignored++;continue;}
const cells=Object.values(changes).sort((a,b)=>a.header.localeCompare(b.header,'pt-BR'));const previous=by.get(cnj);if(previous&&JSON.stringify(previous.cells)!==JSON.stringify(cells)){conflicts.add(cnj);continue;}by.set(cnj,{cnj,cells});}
for(const id of conflicts)by.delete(id);return {rows:[...by.values()],conflicts:[...conflicts],ignored,identity};}
function script(p,allSheets){return `// RAF Auditoria PRO — Office Scripts v5 — leitura e coloração em blocos — dados privados; não compartilhe este script.
 // Execute em uma cópia .xlsx da planilha original. simular=true apenas confere.
 // Não altera o PJe. Número CNJ é a chave; nenhuma linha é criada ou removida.
interface RAFCell {header:string;value:string;expected:string|null;source:boolean;}
interface RAFRow {cnj:string;cells:RAFCell[];}
interface RAFWrite {row:number;col:number;value:string;}
interface RAFColor {row:number;col:number;width:number;color:string;}
interface RAFTableBounds {first:number;last:number;col:number;width:number;}
function main(workbook: ExcelScript.Workbook, simular: boolean = false): string {
  const data: RAFRow[] = ${JSON.stringify(p.rows).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')};
  const todasAsAbas: boolean = ${allSheets?'true':'false'};
  const porProcesso = new Map<string, RAFRow>();
  data.forEach(r => porProcesso.set(r.cnj,r));
  const encontrados = new Set<string>();
  const problemas: string[] = [];
  let linhas = 0, alteracoes = 0, iguais = 0, conflitos = 0, abas = 0, coloridas = 0;
  const detalhes: string[] = [];
  const localizacoes: string[] = [];
  let verdes=0, amarelas=0, vermelhas=0, azuis=0, neutras=0, verificadas=0, divergentes=0;
  let totalLocalizacoes=0, blocosCor=0;
  let firstSheet: ExcelScript.Worksheet | undefined;
  let firstRow = 0, firstCol = 0;
  const sheets = todasAsAbas ? workbook.getWorksheets() : [workbook.getActiveWorksheet()];
  for (const sheet of sheets) {
    const sheetName=sheet.getName();
    const used = sheet.getUsedRange(true);
    if (!used) continue;
    const row0 = used.getRowIndex(), col0 = used.getColumnIndex(), nr = used.getRowCount(), nc = used.getColumnCount();
    if (nr < 2 || nc < 1 || nc > 200 || nr > 100000) {problemas.push(sheetName+": dimensão fora do limite; aba ignorada.");continue;}
    const top = sheet.getRangeByIndexes(row0,col0,Math.min(nr,30),nc).getTexts();
    let header = -1, pc = -1;
    for(let r=0;r<top.length;r++){
      const candidates = top[r].map((t,i)=>isProcessHeader(t)?i:-1).filter(i=>i>=0);
      if(candidates.length===1){header=r;pc=candidates[0];break;}
    }
    if(header<0 || header+1>=nr) continue;
    const names: string[] = top[header].map((text: string) => normHeader(text));
    const first = row0+header+1, count = nr-header-1;
    const keyRange = sheet.getRangeByIndexes(first,col0+pc,count,1).getTexts();
    const matches: {row:number; item:RAFRow}[] = [];
    for(let i=0;i<count;i++){const cnj = cnjKey(keyRange[i][0]);const item=porProcesso.get(cnj);if(item){matches.push({row:i,item});encontrados.add(cnj);}}
    if(!matches.length) continue;
    abas++;linhas+=matches.length;
    const tableBounds: RAFTableBounds[] = [];
    for (const table of sheet.getTables()) {
      if(table.getRowCount()===0)continue;
      const body=table.getRangeBetweenHeaderAndTotal();
      const tc=body.getColumnIndex(),tw=body.getColumnCount(),tr=body.getRowIndex();
      const th=body.getRowCount();
      if(col0+pc>=tc&&col0+pc<tc+tw)tableBounds.push({first:tr,last:tr+th-1,col:tc,width:tw});
    }
    // Sem tabela estruturada: use somente o bloco de cabeçalhos contíguos do CNJ.
    let left=pc,right=pc;
    while(left>0&&names[left-1]!==''&&!names[left-1].endsWith(' raf'))left--;
    while(right+1<nc&&names[right+1]!==''&&!names[right+1].endsWith(' raf'))right++;
    const colors: RAFColor[] = [];
    let sheetColored=0;
    const colorChecks: {row:number;col:number;color:string;cnj:string;status:string}[] = [];
    const sheetFirst=first+matches[0].row;
    if(!firstSheet&&sheet.getVisibility()===ExcelScript.SheetVisibility.visible){firstSheet=sheet;firstRow=sheetFirst;firstCol=col0+pc;}
    const fields = new Map<string,RAFCell>();
    matches.forEach(m=>m.item.cells.forEach(c=>{const n=normHeader(c.header);if(!fields.has(n))fields.set(n,c);}));
    const colMap = new Map<string,number>();
    const added = new Map<number,string>();
    const blocked = new Set<string>();
    let next = col0+nc;
    for (const n of Array.from(fields.keys())) {
      const f = fields.get(n);
      if (!f) continue;
      const idx=names.map((t,i)=>t===n?i:-1).filter(i=>i>=0);
      if(idx.length>1 || idx.length===1&&idx[0]===pc){blocked.add(n);problemas.push(sheetName+": cabeçalho ambíguo "+f.header);continue;}
      if(idx.length===1){colMap.set(n,col0+idx[0]);continue;}
      if(f.source){blocked.add(n);problemas.push(sheetName+": coluna original ausente "+f.header);continue;}
      if(next>=16384){blocked.add(n);continue;}
      colMap.set(n,next);added.set(next,f.header);next++;
    }
    // Leituras matriciais somente das colunas necessárias, sem ler célula por célula.
    const columns = new Map<number,{texts:string[][];formulas:string[][]}>();
    const existing=Array.from(new Set(Array.from(colMap.values()).filter(c=>!added.has(c)))).sort((a,b)=>a-b);
    let ec=0;
    while(ec<existing.length){
      const start=existing[ec];let end=ec+1;
      while(end<existing.length&&existing[end]===existing[end-1]+1&&end-ec<8&&count*(end-ec+1)<=50000)end++;
      const width=end-ec,range=sheet.getRangeByIndexes(first,start,count,width);
      const texts=range.getTexts(),formulas=range.getFormulas();
      for(let i=0;i<width;i++){const offset=i;columns.set(start+i,{texts:texts.map(row=>[row[offset]]),formulas:formulas.map(row=>[row[offset]])});}
      ec=end;
    }
    const writes: RAFWrite[]=[];
    for(const m of matches) for(const field of m.item.cells){
      const n=normHeader(field.header),c=colMap.get(n);
      if(blocked.has(n)||c===undefined){conflitos++;continue;}
      const current=columns.get(c),old=current?current.texts[m.row][0]:"",formula=current?current.formulas[m.row][0]:"";
      const same=old===field.value;
      if(typeof formula==="string"&&formula.startsWith("=")){if(same){iguais++;continue;}conflitos++;problemas.push(sheetName+" linha "+(first+m.row+1)+": fórmula preservada em "+field.header);continue;}
      if(!same&&field.source&&field.expected!==null&&old!==field.expected){conflitos++;problemas.push(sheetName+" linha "+(first+m.row+1)+": valor original divergente em "+field.header);continue;}
      if(n===normHeader("Situação RAF")){
        const color=statusColor(field.value);
        if(color){
          const row=first+m.row;
          const tb=tableBounds.find(t=>row>=t.first&&row<=t.last);
          const start=tb?tb.col:col0+left,width=tb?tb.width:right-left+1;
          colors.push({row,col:start,width,color});
          if(c<start||c>=start+width)colors.push({row,col:c,width:1,color});
          sheetColored++;
          if(field.value==='Regular')verdes++;else if(field.value==='Atenção')amarelas++;else if(field.value==='Irregular')vermelhas++;else if(field.value==='Resolvido')azuis++;else neutras++;
          colorChecks.push({row,col:col0+pc,color,cnj:m.item.cnj,status:field.value});
        }
      }
      if(same){iguais++;continue;}
      writes.push({row:first+m.row,col:c,value:field.value});
    }
    alteracoes+=writes.length;
    coloridas+=sheetColored;
    detalhes.push(sheetName+": "+matches.length+" linhas localizadas; "+writes.length+" células "+(simular?"a atualizar":"atualizadas")+"; "+sheetColored+" linhas "+(simular?"a colorir":"coloridas")+"; primeira ocorrência na linha "+(sheetFirst+1)+".");
    for (const check of colorChecks) {totalLocalizacoes++;if(localizacoes.length<100)localizacoes.push(sheetName+'!'+colLetters(check.col)+(check.row+1)+' | '+check.cnj+' | '+check.status);}
    if(simular)continue;
    const usedNew = new Set<number>();writes.forEach(w=>{if(added.has(w.col))usedNew.add(w.col);});
    for (const c of Array.from(added.keys())) {const name=added.get(c);if(name!==undefined&&usedNew.has(c)){const h=sheet.getCell(row0+header,c);h.setValue(literal(name));h.getFormat().getFont().setBold(true);h.getFormat().getFill().setColor("#DCE7F2");}}
    writes.sort((a,b)=>a.col-b.col||a.row-b.row);
    let at=0;
    while(at<writes.length){const start=writes[at],values:string[][]=[[literal(start.value)]];let end=at+1;
      while(end<writes.length&&writes[end].col===start.col&&writes[end].row===start.row+(end-at)&&values.length<500){values.push([literal(writes[end].value)]);end++;}
      sheet.getRangeByIndexes(start.row,start.col,values.length,1).setValues(values);at=end;
    }
    // Agrupa inclusive linhas não contíguas da mesma cor; não inclui linhas alheias.
    colors.sort((a,b)=>a.col-b.col||a.width-b.width||a.row-b.row);
    const areas = new Map<string,string[]>();
    let ci=0;
    while(ci<colors.length){
      const c=colors[ci];let cj=ci+1;
      while(cj<colors.length&&colors[cj].col===c.col&&colors[cj].width===c.width&&colors[cj].color===c.color&&colors[cj].row===c.row+cj-ci)cj++;
      const address=colLetters(c.col)+(c.row+1)+":"+colLetters(c.col+c.width-1)+(c.row+cj-ci);
      const list=areas.get(c.color)||[];list.push(address);areas.set(c.color,list);ci=cj;
    }
    for(const color of Array.from(areas.keys())){
      const addresses=areas.get(color)||[];
      for(let i=0;i<addresses.length;i+=80){sheet.getRanges(addresses.slice(i,i+80).join(",")).getFormat().getFill().setColor(color);blocosCor++;}
    }
    // Confere até 100 CNJs por aba, em grupos de cor, após terminar as gravações.
    const checks = new Map<string,string[]>();
    for(const check of colorChecks.slice(0,100)){const list=checks.get(check.color)||[];list.push(colLetters(check.col)+(check.row+1));checks.set(check.color,list);}
    for(const color of Array.from(checks.keys())){
      const addresses=checks.get(color)||[];
      const actual=sheet.getRanges(addresses.join(",")).getFormat().getFill().getColor();
      if(actual&&actual.replace('#','').toUpperCase()===color.replace('#','').toUpperCase())verificadas+=addresses.length;
      else {divergentes+=addresses.length;problemas.push(sheetName+": grupo com cor não confirmada "+color+" ("+addresses.join(",")+")");}
    }
  }
  const missing=data.filter(r=>!encontrados.has(r.cnj)).map(r=>r.cnj);
  const resumo=(simular?"SIMULAÇÃO — nenhuma célula alterada":"ATUALIZAÇÃO RAF")+": "+encontrados.size+" processos encontrados de "+data.length+"; "+linhas+" linhas em "+abas+" aba(s); "+alteracoes+" alterações "+(simular?"previstas":"aplicadas")+"; "+coloridas+" linhas "+(simular?"a colorir":"coloridas")+"; "+iguais+" valores já iguais; "+conflitos+" conflitos/células protegidas; "+missing.length+" processos não encontrados.";
  console.log(resumo);
  if(detalhes.length)console.log(detalhes.join("\\n"));
  console.log("Classificações: "+verdes+" regulares, "+amarelas+" atenção, "+vermelhas+" irregulares, "+azuis+" resolvidos, "+neutras+" não analisados.");
  if(!simular)console.log("Coloração em "+blocosCor+" blocos. Verificação agrupada da cor na célula CNJ: "+verificadas+" confirmadas; "+divergentes+" não confirmadas (até 100 por aba).");
  if(localizacoes.length)console.log("LOCALIZAÇÃO DOS PROCESSOS (use a caixa de nome do Excel):\\n"+localizacoes.join("\\n")+(totalLocalizacoes>localizacoes.length?"\\n... lista limitada a 100 ocorrências.":""));
  if(!simular&&firstSheet){firstSheet.activate();firstSheet.getCell(firstRow,firstCol).select();}
  if(missing.length)console.log("CNJs não encontrados: "+missing.slice(0,100).join(", ")+(missing.length>100?" ...":""));
  if(problemas.length)console.log(problemas.slice(0,100).join("\\n")+(problemas.length>100?"\\n...":""));
  return resumo;
}
function colLetters(n:number):string {let out='';for(let i=n+1;i>0;i=Math.floor((i-1)/26))out=String.fromCharCode(65+(i-1)%26)+out;return out;}
function normHeader(s:string):string{return s.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
function isProcessHeader(s:string):boolean{return /^(processo|n processo|n do processo|numero processo|numero do processo|numero cnj|cnj|processo judicial|nup|processo numero|n o processo)$/.test(normHeader(s));}
function cnjKey(s:string):string {const t=s.trim();return /^(?:\\d{7}-\\d{2}\\.\\d{4}\\.\\d\\.\\d{2}\\.\\d{4}|\\d{20})$/.test(t)?t.replace(/\\D/g,""):"";}
function literal(s:string):string{return /^[\\s]*[=+\\-@]/.test(s)?"'"+s:s;}
function statusColor(s:string):string {switch(s){case "Regular":return "#DCFCE7";case "Atenção":return "#FEF3C7";case "Irregular":return "#FEE2E2";case "Resolvido":return "#DBEAFE";case "Não analisado":return "#F1F5F9";default:return "";}}
`;}
function open(){const box=document.createElement('dialog');box.className='aud-bulk-dialog aud-script-dialog';box.innerHTML='<h2>Gerar script TypeScript para Excel</h2><p class="small muted">O script atualiza o XLSX original pelo CNJ, colore as linhas conferidas e adiciona os campos RAF necessários, sem alterar os outros processos. Use uma cópia do original. Scripts contêm dados processuais.</p><label>Data da auditoria<select data-period></select></label><label><input type="checkbox" data-all checked> Procurar em todas as abas com coluna de processo</label><p data-summary role="status"></p><textarea data-code readonly rows="10" spellcheck="false" placeholder="O script gerado aparecerá aqui"></textarea><div class="row wrap"><button class="btn primary" data-generate>Gerar script</button><button class="btn" data-copy disabled>Copiar TypeScript</button><button class="btn" data-download disabled>Baixar .ts</button><button class="btn" data-close>Fechar</button></div><p class="small muted">No Excel: Automação → Novo Script → Editor de código → cole e execute. Use simular=true para conferir antes de gravar.</p>';document.body.append(box);const period=box.querySelector('[data-period]'),summary=box.querySelector('[data-summary]'),output=box.querySelector('[data-code]'),copy=box.querySelector('[data-copy]'),dl=box.querySelector('[data-download]');period.append(new Option('Todas as datas',''));for(const d of [...new Set(state.audits.map(r=>r.date))].sort().reverse())period.append(new Option(d.split('-').reverse().join('/'),d));let generated='';function build(){const p=payload(state.audits.filter(r=>!period.value||r.date===period.value),state.auditExcelLayouts);summary.textContent=p.rows.length+' processos com alterações exportáveis · '+p.conflicts.length+' CNJs com versões divergentes ignorados (selecione a data) · '+p.ignored+' CNJs inválidos · '+p.identity+' números editados (identificador original preservado).';if(!p.rows.length){generated=output.value='';copy.disabled=dl.disabled=true;return;}generated=script(p,box.querySelector('[data-all]').checked);output.value=generated;copy.disabled=dl.disabled=false;}box.querySelector('[data-generate]').onclick=build;period.onchange=()=>{generated=output.value='';copy.disabled=dl.disabled=true;};box.querySelector('[data-all]').onchange=period.onchange;copy.onclick=()=>{if(generated)copyText(generated);};dl.onclick=()=>{if(generated)download('RAF_Auditoria_Atualizar_Excel_'+today()+'.ts',generated,'text/plain;charset=utf-8');};box.querySelector('[data-close]').onclick=()=>box.close();box.addEventListener('close',()=>box.remove(),{once:true});box.showModal();build();}
window.RAFAuditScript=Object.freeze({track,open,payload,script});
})();