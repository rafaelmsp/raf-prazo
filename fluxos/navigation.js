'use strict';
const AREAS=[
  {
    "id": "mp01",
    "label": "Entrada e triagem",
    "icon": "M3 5h18l-7 8v6l-4 2v-8z",
    "flowIds": []
  },
  {
    "id": "mp02",
    "label": "Comunicações",
    "icon": "M3 5h18v14H3z M3 7l9 7 9-7",
    "flowIds": [
      "demo-P-02"
    ]
  },
  {
    "id": "mp03",
    "label": "Prazos",
    "icon": "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 7v5l4 2",
    "flowIds": []
  },
  {
    "id": "mp04",
    "label": "Audiências e pauta",
    "icon": "M3 5h18v16H3z M7 3v4m10-4v4M3 10h18m-14 5h4m3 0h3m-10 3h4",
    "flowIds": []
  },
  {
    "id": "mp05",
    "label": "Acordos",
    "icon": "m3 10 5-5 4 3 4-3 5 5-8 9a2 2 0 0 1-3 0zM8 5l4 3-3 3 2 2 4-3 4 4",
    "flowIds": [
      "demo-P-01"
    ]
  },
  {
    "id": "mp06",
    "label": "Tutelas e urgências",
    "icon": "M12 3 3 20h18zM12 9v5m0 3h.01",
    "flowIds": [
      "demo-O-02"
    ]
  },
  {
    "id": "mp07",
    "label": "Conclusões",
    "icon": "M4 7h8a4 4 0 0 1 4 4v8m-4-4 4 4 4-4M4 7l4-4m-4 4 4 4",
    "flowIds": []
  },
  {
    "id": "mp08",
    "label": "Certidões",
    "icon": "M5 3h10l4 4v14H5zM15 3v5h4M8 12h8m-8 4h5",
    "flowIds": []
  },
  {
    "id": "mp09",
    "label": "Execução",
    "icon": "M4 9h16v12H4z M8 9V7a4 4 0 0 1 8 0v2m-4 5v3",
    "flowIds": []
  },
  {
    "id": "mp10",
    "label": "Arquivamento",
    "icon": "M3 4h18v5H3z M5 9v12h14V9m-9 4h4",
    "flowIds": []
  },
  {
    "id": "mp11",
    "label": "Atendimento",
    "icon": "M4 13v-2a8 8 0 0 1 16 0v2M4 12h3v6H4zM17 12h3v6h-3zm3 6c0 3-4 3-6 3",
    "flowIds": []
  },
  {
    "id": "mp12",
    "label": "Auditoria",
    "icon": "M4 3h13v18H4z M7 7h7M7 11h4m3 5 2 2 5-6",
    "flowIds": [
      "demo-O-01"
    ]
  },
  {
    "id": "mp13",
    "label": "Gestão interna",
    "icon": "M3 3h8v8H3z M13 3h8v8h-8z M3 13h8v8H3z M13 13h8v8h-8z",
    "flowIds": []
  },
  {
    "id": "mp14",
    "label": "Governança",
    "icon": "M12 3 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6zM8 12l3 3 5-6",
    "flowIds": []
  },
  {
  "id": "mp15",
  "label": "Recursos e Turma Recursal",
  "icon": "M4 7h15m-5-5 5 5-5 5M20 17H5m5-5-5 5 5 5",
  "flowIds": [
    "demo-O-98",
    "demo-O-90",
    "demo-O-91",
    "demo-O-92",
    "demo-O-93",
    "demo-O-94",
    "demo-O-95",
    "demo-O-96",
    "demo-O-97"
  ]
}
];
function overviewLayout(areas,openIds=[],catalog=[]){
 const expanded=new Set(openIds),byId=new Map(catalog.map(f=>[f.id,f])),nodes=[],edges=[],width=1240,w=274,h=82,gap=24;
 const root={id:"overview",kind:"root",label:"RAF Fluxos",x:460,y:28,w:320,h:72};nodes.push(root);
 let y=180;
 for(let row=0;row<Math.ceil(areas.length/4);row++){
  const batch=areas.slice(row*4,row*4+4);let maxChild=0;
  batch.forEach((a,col)=>{
   const x=36+col*(w+gap),children=a.flowIds.map(id=>byId.get(id)).filter(Boolean),isOpen=expanded.has(a.id);
   nodes.push({id:a.id,kind:"category",label:a.label,icon:a.icon,x,y,w,h,childCount:children.length,expanded:isOpen});
   // Containment links, not procedural sequence. Independent lanes keep cards readable.
   if(isOpen){maxChild=Math.max(maxChild,Math.max(1,children.length));if(children.length===0){nodes.push({id:a.id+"-pending",kind:"pending",label:"Catalogação pendente",x:x+14,y:y+h+16,w:w-28,h:62});edges.push({id:a.id+"-pending-edge",d:`M${x+w/2} ${y+h} V${y+h+16}`})}
   children.forEach((f,i)=>{const cy=y+h+16+i*78;nodes.push({id:f.id,kind:"example",label:f.title,x:x+14,y:cy,w:w-28,h:62});edges.push({id:a.id+"-"+f.id,d:`M${x+10} ${y+h} V${cy+31} H${x+14}`})})}
  });
  y+=h+56+maxChild*78;
 }
 return {width,height:y+16,nodes,edges};
}
function clamp(n,min,max){return Math.min(Math.max(n,min),Math.max(min,max))}
function zoomAround(oldZoom,newZoom,left,top,cx,cy,width,height,vw,vh){
 const scale=newZoom/oldZoom;
 return {left:clamp((left+cx)*scale-cx,0,width*newZoom-vw),top:clamp((top+cy)*scale-cy,0,height*newZoom-vh)};
}
function miniFrame(width,height,zoom,left,top,vw,vh){
 return {x:clamp(left/zoom,0,width),y:clamp(top/zoom,0,height),width:Math.min(width,vw/zoom),height:Math.min(height,vh/zoom)};
}
function miniTarget(x,y,width,height,zoom,vw,vh){
 return {left:clamp(x*zoom-vw/2,0,width*zoom-vw),top:clamp(y*zoom-vh/2,0,height*zoom-vh)};
}
const RAFNavigation=Object.freeze({areas:AREAS,overviewLayout,clamp,zoomAround,miniFrame,miniTarget});
if(typeof module!=='undefined'&&module.exports)module.exports=RAFNavigation;else window.RAFNavigation=RAFNavigation;
