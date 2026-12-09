'use strict';
// Deterministic layered layout; cycles use return lanes. Demo-sized graphs.
function layoutFlow(flow,{width=250,height=88,gapX=100,gapY=42}={}){
 const byId=new Map(flow.nodes.map(n=>[n.id,n])),out=new Map(flow.nodes.map(n=>[n.id,[]]));
 for(const e of flow.edges)out.get(e.from).push(e.to);
 const start=flow.nodes.find(n=>n.kind==='start');if(!start)throw new Error('Início ausente');
 const depth=new Map([[start.id,0]]),queue=[start.id];
 for(let i=0;i<queue.length;i++){const k=queue[i];for(const dest of out.get(k)){if(!depth.has(dest)){depth.set(dest,depth.get(k)+1);queue.push(dest)}}}
 if(depth.size!==byId.size)throw new Error('Nó inacessível');
 const cols=[];for(const n of flow.nodes){const d=depth.get(n.id);(cols[d]??=[]).push(n)}
 const maxRows=Math.max(...cols.map(c=>c.length)),H=maxRows*(height+gapY)-gapY+80,W=cols.length*(width+gapX)-gapX+80;
 const positions=new Map();
 cols.forEach((col,d)=>col.forEach((node,row)=>positions.set(node.id,{...node,x:40+d*(width+gapX),y:(H-(col.length*(height+gapY)-gapY))/2+row*(height+gapY),w:width,h:height})));
 const edges=flow.edges.map((e,i)=>{const a=positions.get(e.from),b=positions.get(e.to);let d,lx,ly;if(b.x>a.x){const x1=a.x+a.w,y1=a.y+a.h/2,x2=b.x,y2=b.y+b.h/2,m=(x1+x2)/2;d=`M ${x1} ${y1} H ${m} V ${y2} H ${x2}`;lx=m;ly=(y1+y2)/2-9}else{const lane=12+(i%5)*5,x1=a.x+a.w/2,y1=a.y,x2=b.x+b.w/2,y2=b.y;d=`M ${x1} ${y1} V ${lane} H ${x2} V ${y2}`;lx=(x1+x2)/2;ly=lane-3}return {...e,d,lx,ly}});
 return {width:W,height:H,nodes:[...positions.values()],edges};
}
function pathToNode(flow,target){
 const start=flow.nodes.find(n=>n.kind==='start')?.id;if(!start)return null;
 const out=new Map(flow.nodes.map(n=>[n.id,[]]));for(const e of flow.edges)out.get(e.from)?.push(e);
 const prev=new Map([[start,null]]),queue=[start];
 for(let i=0;i<queue.length;i++){const k=queue[i];if(k===target){const nodes=[k],edges=[];let x=k;while(prev.get(x)){const e=prev.get(x);edges.push(e.id);nodes.push(e.from);x=e.from}return {nodes:nodes.reverse(),edges:edges.reverse()}}for(const e of out.get(k)||[])if(!prev.has(e.to)){prev.set(e.to,e);queue.push(e.to)}}
 return null;
}
const RAFGraphLayout=Object.freeze({layoutFlow,pathToNode});
if(typeof module!=='undefined'&&module.exports)module.exports=RAFGraphLayout;else window.RAFGraphLayout=RAFGraphLayout;
