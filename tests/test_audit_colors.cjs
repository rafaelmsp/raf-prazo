const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('assets/agenda-audit-grid.js','utf8');
const line=(start)=>{const l=src.split(/\r?\n/).find(x=>x.startsWith(start));assert.ok(l,start);return l;};
const begin=src.indexOf('function excelColorReview('),end=src.indexOf('function manualReview(',begin);
assert.ok(begin>=0&&end>begin);
const context=vm.createContext({state:{prefs:{auditExcelView:'original-only'}},reviewLabels:{novo:'',regular:'',atencao:'',irregular:'',resolvido:''}});
vm.runInContext([line('const originalMode='),src.slice(begin,end),line('function manualReview('),line('const reviewed='),line('function effectiveCellStyle(')].join('\n')+'\nthis.style=effectiveCellStyle;',context);
const original={bg:'#FFFF00',fg:'#111111',bold:true,align:'left'};
const row={excelStyles:{proc:original},excelReview:'atencao',auditReview:'atencao'};
assert.deepEqual(JSON.parse(JSON.stringify(context.style(row,'proc'))),original);
const colors={regular:'#DCFCE7',atencao:'#FEF3C7',irregular:'#FEE2E2',resolvido:'#DBEAFE'};
for(const mode of ['original-only','audit']){
 context.state.prefs.auditExcelView=mode;
 for(const [review,bg] of Object.entries(colors)){
  const r={...row,auditReviewedAt:'2026-12-10T17:00:00Z',auditReview:review};
  assert.equal(context.style(r,'proc').bg,bg);
  assert.equal(context.style(r,'proc').bold,true);
  assert.equal(context.style(r,'extra:other').bg,bg);
  assert.equal(r.excelStyles.proc.bg,'#FFFF00');
 }
 assert.equal(context.style({...row,auditReviewedAt:'x',auditReview:'novo'},'proc').bg,original.bg);
 assert.equal(context.style(row,'proc').bg,original.bg);
}
console.log('PASS: 4 manual classifications in both modes, imported color retention, reset, additional columns, original style not mutated.');

