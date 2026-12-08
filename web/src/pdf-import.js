// PDF.js performs client-side text and best-effort ruled table extraction. Scanned / image-only PDFs
// need OCR, which this module intentionally does not fabricate or promise.
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs'
const WORKER='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs'
function pdfLines(items,viewport){
 const points=items.filter(i=>typeof i.str==='string'&&i.str.trim()).map(i=>{
  const [x,y]=viewport.convertToViewportPoint(i.transform[4],i.transform[5]);
  return {x,y,w:Math.abs(i.width||0),h:Math.max(3,Math.abs(i.height||i.transform[3]||10)),text:i.str};
 }).sort((a,b)=>a.y-b.y||a.x-b.x);
 const lines=[];
 for(const p of points){let l=lines.at(-1);if(!l||Math.abs(l.y-p.y)>Math.min(3,p.h*.35)){l={y:p.y,parts:[]};lines.push(l)}l.parts.push(p)}
 return lines.map(l=>{l.parts.sort((a,b)=>a.x-b.x);return {...l,x:l.parts[0].x,text:joinParts(l.parts)}})
}

function joinParts(parts){
 let out='',prev;
 for(const p of parts){if(prev&&p.x-prev.x-prev.w>Math.max(1.4,p.h*.19)&&!/\s$/.test(out)&&!/^\s/.test(p.text))out+=' ';out+=p.text;prev=p}
 return out.trim()
}

function pageSegments(list,O,viewport){
 const segments=[],stack=[];let m=[1,0,0,1,0,0],pending=[],cursor=null,start=null;
 const point=(x,y)=>viewport.convertToViewportPoint(m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]);
 const line=(a,b)=>{if(!a||!b)return;const dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);if(dx>5&&dy<1)pending.push({h:true,k:(a[1]+b[1])/2,a:Math.min(a[0],b[0]),b:Math.max(a[0],b[0])});else if(dy>5&&dx<1)pending.push({h:false,k:(a[0]+b[0])/2,a:Math.min(a[1],b[1]),b:Math.max(a[1],b[1])})};
 for(let i=0;i<list.fnArray.length;i++){const op=list.fnArray[i],a=list.argsArray[i]||[];
  if(op===O.save)stack.push(m.slice());else if(op===O.restore)m=stack.pop()||m;
  else if(op===O.transform){const [a0,b,c,d,e,f]=a,[A,B,C,D,E,F]=m;m=[A*a0+C*b,B*a0+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]}
  else if(op===O.constructPath){const [cmds,coords]=a;if(!cmds||!coords)continue;let k=0;for(const c of cmds){
    if(c===O.moveTo){cursor=point(coords[k++],coords[k++]);start=cursor}
    else if(c===O.lineTo){const n=point(coords[k++],coords[k++]);line(cursor,n);cursor=n}
    else if(c===O.rectangle){const [x,y,w,h]=Array.from(coords).slice(k,k+4);k+=4;const v=[point(x,y),point(x+w,y),point(x+w,y+h),point(x,y+h)];for(let j=0;j<4;j++)line(v[j],v[(j+1)%4]);cursor=start=v[0]}
    else if(c===O.closePath){line(cursor,start);cursor=start}
    else if(c===O.curveTo){k+=4;cursor=point(coords[k++],coords[k++])}
    else if(c===O.curveTo2||c===O.curveTo3){k+=2;cursor=point(coords[k++],coords[k++])}
    else break;
   }}
  else if([O.stroke,O.closeStroke,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke].includes(op)){if([O.closeStroke,O.closeFillStroke,O.closeEOFillStroke].includes(op))line(cursor,start);segments.push(...pending);pending=[];cursor=start=null}
  else if([O.endPath,O.fill,O.eoFill].includes(op)){pending=[];cursor=start=null}
 }
 return segments
}

function recognizeTables(segments,lines){
 const tol=1.5, close=(x,y)=>Math.abs(x-y)<=tol, within=(v,a,b)=>v>=a-tol&&v<=b+tol;
 const connected=(s,t)=>s.h===t.h?close(s.k,t.k)&&s.a<=t.b+tol&&t.a<=s.b+tol:within(t.k,s.a,s.b)&&within(s.k,t.a,t.b);
 if(segments.length>1500)return [];
 const groups=[];for(const s of segments){const found=groups.filter(g=>g.some(t=>connected(s,t)));const merged=[s,...found.flat()];for(const g of found)groups.splice(groups.indexOf(g),1);groups.push(merged)}
 const uniq=arr=>{const result=[];for(const x of arr.sort((a,b)=>a-b))if(!result.length||!close(x,result.at(-1)))result.push(x);return result};
 const result=[];
 for(const group of groups){
  const xs=uniq(group.filter(s=>!s.h).map(s=>s.k)),ys=uniq(group.filter(s=>s.h).map(s=>s.k));
  const R=ys.length-1,C=xs.length-1;if(R<1||C<1||R*C>1200||R+C<3||xs.at(-1)-xs[0]<30||ys.at(-1)-ys[0]<10)continue;
  const edge=(h,k,a,b)=>{let at=a;for(const s of group.filter(s=>s.h===h&&close(s.k,k)).sort((s,t)=>s.a-t.a)){if(s.a<=at+tol&&s.b>at)at=s.b;if(at>=b-tol)return true}return false};
  if(!edge(true,ys[0],xs[0],xs.at(-1))||!edge(true,ys.at(-1),xs[0],xs.at(-1))||!edge(false,xs[0],ys[0],ys.at(-1))||!edge(false,xs.at(-1),ys[0],ys.at(-1)))continue;
  const parent=Array.from({length:R*C},(_,i)=>i),root=i=>{while(parent[i]!==i)i=parent[i];return i},union=(i,j)=>{parent[root(j)]=root(i)};
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){const i=r*C+c;if(c+1<C&&!edge(false,xs[c+1],ys[r],ys[r+1]))union(i,i+1);if(r+1<R&&!edge(true,ys[r+1],xs[c],xs[c+1]))union(i,i+C)}
  const merged=new Map();for(let r=0;r<R;r++)for(let c=0;c<C;c++){const key=root(r*C+c),v=merged.get(key)||{r,c,r2:r,c2:c,n:0};v.r=Math.min(v.r,r);v.c=Math.min(v.c,c);v.r2=Math.max(v.r2,r);v.c2=Math.max(v.c2,c);v.n++;merged.set(key,v)}
  if([...merged.values()].some(v=>v.n!==(v.r2-v.r+1)*(v.c2-v.c+1)))continue;
  const rows=Array.from({length:R},()=>[]),used=new Set(),cellText=[];
  for(const v of [...merged.values()].sort((a,b)=>a.r-b.r||a.c-b.c)){
   const text=[];for(const l of lines){const parts=l.parts.filter(p=>{const px=p.x+Math.min(p.w/2,3),py=p.y-p.h*.3;return px>=xs[v.c]-tol&&px<xs[v.c2+1]-tol&&py>=ys[v.r]-tol&&py<ys[v.r2+1]-tol});if(parts.length){parts.forEach(p=>used.add(p));text.push(joinParts(parts))}}
   const cell={text:text.join('\n'),rowspan:v.r2-v.r+1,colspan:v.c2-v.c+1};rows[v.r].push(cell);cellText.push(cell.text)
  }
  if(!used.size)continue;
  result.push({type:'table',y:ys[0],x:xs[0],rows,text:cellText.join('\n'),used})
 }
 return result.sort((a,b)=>a.y-b.y||a.x-b.x)
}

function classifyBlocks(blocks){
 const marker=/작\s*성\s*(?:요\s*령|지\s*침|방\s*법|안\s*내)\s*(?:[（(]\s*제\s*출|$)/;
 const heading=/^\s*(\d+\s*[-–]\s*\d+|\d+)\s*[.．]?\s+(?=[가-힣])/;
 const out=[];let section='',guide=null;
 const begin=b=>{guide={type:'guidance',section,text:b.text,y:b.y,blocks:[b]};out.push(guide)};
 for(const b of blocks){const t=b.text.trim(),match=t.match(heading),id=match?.[1]?.replace(/\s/g,'')||'';
  if(marker.test(t)||marker.test(t.split('\n')[0])){begin(b);if(b.type==='table')guide=null;continue}
  if(guide){if((id&&id!==section)||/^-\s*\d+\s*-$/.test(t)){guide=null}else{guide.blocks.push(b);guide.text+='\n'+b.text;continue}}
  if(id){section=id;out.push({...b,type:b.type==='text'?'heading':b.type,section})}
  else out.push(b);
 }
 return out
}

function structurePage(items,viewport,segments=[]){
 const lines=pdfLines(items,viewport),tables=recognizeTables(segments,lines),used=new Set(tables.flatMap(t=>[...t.used]));
 const remaining=lines.map(l=>{const parts=l.parts.filter(p=>!used.has(p));return {...l,type:'text',text:joinParts(parts)}}).filter(l=>l.text);
 const blocks=[...remaining,...tables].sort((a,b)=>a.y-b.y||a.x-b.x).map(({parts,used,...b})=>b);
 return {text:lines.map(l=>l.text).join('\n'),blocks:classifyBlocks(blocks),tableCount:tables.filter(t=>!t.text.includes('작성요령')).length}
}
export {structurePage, pageSegments}
export async function extractTextPdf(file){
 if(!file||file.type!=='application/pdf'||file.size>12*1024*1024)throw Error('12MB 이하 PDF 파일을 선택해 주세요.')
 const pdfjs=await import(/* @vite-ignore */ PDFJS)
 pdfjs.GlobalWorkerOptions.workerSrc=WORKER
 const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false})
 const doc=await task.promise
 if(doc.numPages>30)throw Error('30페이지 이하의 PDF부터 지원합니다.')
 const pages=[]
 for(let page=1;page<=doc.numPages;page++){
  const p=await doc.getPage(page),content=await p.getTextContent()
  const viewport=p.getViewport({scale:1});let segments=[]
  try{segments=pageSegments(await p.getOperatorList(),pdfjs.OPS,viewport)}catch{/* text fallback */}
  pages.push({page,...structurePage(content.items,viewport,segments)})
 }
 if(pages.every(p=>!p.text))throw Error('스캔 이미지 PDF입니다. OCR 기능이 없어 문자를 자동 추출할 수 없습니다.')
 return pages
}
