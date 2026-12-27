const HWPX_MIME='application/hwp+zip'
let hwpModule
export function loadHwpEngine(){
 if(!hwpModule) hwpModule=(async()=>{
  const url='/hwpx-engine-v0144/rhwp.js'
  const mod=await import(/* @vite-ignore */ url)
  const res=await fetch('/hwpx-engine-v0144/rhwp_bg.wasm')
  if(!res.ok)throw Error('한글 엔진을 불러오지 못했습니다.')
  await mod.default({module_or_path:new Uint8Array(await res.arrayBuffer())})
  return mod
 })().catch(error=>{hwpModule=null;throw error})
 return hwpModule
}
export async function openNativeHwp(blob,loader=loadHwpEngine){
 if(blob.size>15*1024*1024)throw Error('15MB 이하의 문서만 지원합니다.')
 const {HwpDocument}=await loader()
 const doc=new HwpDocument(new Uint8Array(await blob.arrayBuffer()))
 if(doc.pageCount()<1){doc.free();throw Error('문서의 페이지를 확인할 수 없습니다.')}
 return doc
}
export async function exportNativeHwp(doc,format='hwpx',loader=loadHwpEngine){
 const result=format==='hwp'?doc.exportHwpWithReport():doc.exportHwpxWithReport()
 let bytes
 try{
  const loss=JSON.parse(result.contentLoss())
  if(loss.count)throw Error('원본 요소 손실 가능성이 있어 저장하지 않았습니다. 원본을 유지하세요. ('+loss.count+'개)')
  bytes=result.takeBytes()
 }finally{result.free()}
 const {HwpDocument}=await loader(), reopened=new HwpDocument(bytes)
 try{if(reopened.pageCount()<1)throw Error('저장한 문서를 다시 열 수 없습니다.')}
 finally{reopened.free()}
 return new Blob([bytes],{type:format==='hwp'?'application/x-hwp':HWPX_MIME})
}
export async function convertLegacyHwp(file,loader=loadHwpEngine){
 const doc=await openNativeHwp(file,loader)
 try{
  const converted=await exportNativeHwp(doc,'hwpx',loader)
  return new File([converted],file.name.replace(/\.hwp$/i,'.hwpx'),{type:HWPX_MIME})
 }finally{doc.free()}
}
export async function openWordEngine(blob){
 const {parseDocx}=await import('@genoffice/docx-engine')
 return parseDocx(new Uint8Array(await blob.arrayBuffer()), {expandAltChunks:false})
}
// Use independent parser validation and byte-preserving save API. Complex blocks
// that cannot be mapped one-to-one stay in the original ZIP/XML adapter.
export async function validateWordFile(blob){
 const parsed=await openWordEngine(blob)
 if(!parsed.blocks.length)throw Error('워드 본문 구조를 확인할 수 없습니다.')
 return parsed
}
export async function saveWordNative(original,candidate){
 const {saveDocx}=await import('@genoffice/docx-engine')
 const before=await openWordEngine(original),after=await validateWordFile(candidate)
 const a=before.blocks.filter(b=>!b.hidden),b=after.blocks.filter(b=>!b.hidden)
 const unique=blocks=>new Set(blocks.map(x=>x.docxIndex)).size===blocks.length&&blocks.every(x=>Number.isInteger(x.docxIndex)&&x.originalXml)
 if(!a.length||a.length!==b.length||!unique(a)||!unique(b)||a.some((x,i)=>x.docxIndex!==b[i].docxIndex||x.type!==b[i].type))return candidate
 const changes=a.map((x,i)=>x.originalXml===b[i].originalXml?{kind:'original',docxIndex:x.docxIndex}:{kind:'xml',docxIndex:x.docxIndex,xml:b[i].originalXml})
 // Nontrivial contents such as controls, comments and revision wrappers are
 // already preserved by the ZIP/XML adapter; do not reconstruct them.
 if(changes.some((x,i)=>x.kind==='xml'&&(a[i].type==='passthrough'||a[i].type==='image'||a[i].revision||a[i].sdt||/w:(?:sdt|ins|del|moveFrom|moveTo|commentRange|bookmark|drawing|fldChar)\b/.test(a[i].originalXml))))return candidate
 const bytes=await saveDocx(before,changes)
 const output=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
 const check=await validateWordFile(output)
 if(check.blocks.filter(x=>!x.hidden).length!==b.length)throw Error('워드 구조 검증에 실패했습니다.')
 return output
}
