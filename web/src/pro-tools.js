import {openNativeHwp,exportNativeHwp,validateWordFile} from './native-engines.js'
import {inspectDocument} from './document-review.js'

// New shortcuts call the existing assistant and skill selector without changing its prompt/model routing.
export const PRO_ACTIONS = Object.freeze([
 ['직접 편집','선택한 문단의 내용만 수정해 줘. 원본의 사실과 양식을 유지해 줘.','prompt'],
 ['양식 자동 작성','기존 문서 양식의 필수 빈칸을 제공된 정보로 채워 줘. 모르는 정보는 확인 필요로 남겨 줘.','prompt'],
 ['문서 디자인','','design'],['페이지 최적화','','native'],
 ['표 편집','','table'],['공문 작성','공문 작성 스킬을 사용하여 현재 양식에 맞게 공문 초안을 작성해 줘.','prompt'],
 ['정부 R&D','정부 R&D 스킬로 현재 연구개발계획서를 구체적으로 작성해 줘. 확인되지 않은 수치와 사실은 표시해 줘.','prompt'],
 ['교정','선택한 문단에서 맞춤법과 문법을 교정하고 자연스러운 문장으로 다듬어 줘.','prompt'],
 ['이미지 배치','','gallery'],['목차 생성','문서 제목을 분석하여 순서와 번호가 일치하는 목차 초안을 작성해 줘. 페이지 번호를 추정하지 마.','prompt'],
 ['양식 검증','','inspect'],['문서 비교','','compare'],['개인정보 보호','','privacy'],['문서 변환','','convert'],['제출본 검사','','submission']
])
export function anonymizeText(text){
 return String(text).replace(/\b\d{6}[- ]?[1-4]\d{6}\b/g,'[주민번호]').replace(/\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b/g,'[전화번호]').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[이메일]')
}
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el}
const button=(text,fn)=>{const el=make('button',text);el.type='button';el.onclick=fn;return el}
const field=(label,placeholder='')=>{const wrap=make('label',label),input=make('input',null,'field');input.placeholder=placeholder;wrap.append(input);return [wrap,input]}
export function installProTools({paper,getKind,getBlob,applyNative,download,filename,toast,openModal,openAI,inspect,compare,getState,markDirty}){
 const bar=make('div',null,'pro-tools-bar');bar.setAttribute('aria-label','전문 문서 도구')
 const version=make('span','문서 엔진 v0.14.4','pro-version')
 const editor=button('원본 조판 · 전문 편집',()=>void nativeDialog())
 const actions=button('AI 문서 도구 15종',()=>{openModal('<h2>마일로 문서 도구</h2><div id="proActionGrid" class="pro-action-grid"></div>');const grid=document.getElementById('proActionGrid');for(const [title,prompt,mode] of PRO_ACTIONS){grid.append(button(title,()=>{document.getElementById('modal').close();run(mode,prompt)}))}})
 const formatting=button('원본 워드 서식',()=>wordFormatting())
 bar.append(version,editor,formatting,actions);document.querySelector('.notice-bar').before(bar)
 const eventAction=action=>window.dispatchEvent(new CustomEvent('milosoft:milo-action',{detail:{action}}))
 function run(mode,prompt){
  if(mode==='prompt'){openAI(prompt);return}
  if(mode==='design'){document.querySelector('.document-design-tools button')?.click();return}
  if(mode==='native'){void nativeDialog();return}
  if(mode==='gallery'){eventAction('miloGallery');return}
  if(mode==='inspect'){inspect();return}
  if(mode==='compare'){void compare();return}
  if(mode==='table'){if(getState()&&getKind()==='hwpx'){void nativeDialog();return}if(getState()){document.getElementById('addRow')?.click();return}document.getElementById('insertTable').click();return}
  if(mode==='convert'){if(getKind()==='hwpx')void nativeDialog();else document.getElementById('saveHwpx').click();return}
  if(mode==='privacy'){
   openModal('<h2>개인정보 가명화 (로컬)</h2><p>전화번호·이메일·주민번호 형태를 탐지한 텍스트 사본입니다. 이름·주소 등은 직접 확인하세요. 서버로 자동 전송하지 않습니다.</p><textarea id="proPrivacy" class="field" rows="12" aria-label="가명화된 텍스트"></textarea><button type="button" id="proCopy">가명화 사본 복사</button>')
   const area=document.getElementById('proPrivacy');area.value=anonymizeText(paper.innerText);document.getElementById('proCopy').onclick=async()=>{try{await navigator.clipboard.writeText(area.value);toast('가명화 사본 복사 완료')}catch{area.select();toast('텍스트를 직접 복사해 주세요.')}};return
  }
  if(mode==='submission'){void submission();return}
 }
 function wordFormatting(){
  const selection=window.getSelection(),start=selection?.anchorNode?.nodeType===1?selection.anchorNode:selection?.anchorNode?.parentElement
  const block=start?.closest?.('p[data-bind]'),state=getState(),item=block&&state?.bindings?.get(block.dataset.bind)
  if(state?.type!=='docx'||!item||!paper.contains(block))return toast('가져온 워드의 일반 문단에 커서를 놓으세요.')
  if([...item.node.getElementsByTagName('*')].some(e=>['drawing','fldChar','instrText','footnoteReference','endnoteReference','commentRangeStart','commentRangeEnd','bookmarkStart','bookmarkEnd','sdt','ins','del'].includes(e.localName)))return toast('보호 개체가 포함된 문단은 서식 변경을 제한합니다.')
  openModal('<h2>원본 워드 문단 서식</h2><div class="pro-action-grid" id="proFormatButtons"></div><p>선택 문단의 서식만 저장하며 다른 XML 요소는 유지합니다.</p>')
  const grid=document.getElementById('proFormatButtons')
  for(const [name,key,value] of [['굵게','bold','1'],['기울임','italic','1'],['밑줄','underline','1'],['가운데','align','center'],['왼쪽','align','left'],['오른쪽','align','right'],['12pt','size','12'],['14pt','size','14']])grid.append(button(name,()=>{const format=JSON.parse(block.dataset.proFormat||'{}');format[key]=value;block.dataset.proFormat=JSON.stringify(format);if(key==='align')block.style.textAlign=value;else if(key==='size')block.style.fontSize=value+'pt';else if(key==='bold')block.style.fontWeight='bold';else if(key==='italic')block.style.fontStyle='italic';else if(key==='underline')block.style.textDecoration='underline';markDirty();toast('문단 서식을 변경했습니다.')}))
 }
 async function submission(){
  openModal('<h2>제출본 검사</h2><p id="proSubmitResult" role="status">문서 구조와 파일을 검사하고 있습니다…</p>');const result=document.getElementById('proSubmitResult')
  try{const review=inspectDocument(paper),blob=await getBlob();let summary='';if(getKind()==='hwpx'){const doc=await openNativeHwp(blob);try{summary='한글 '+doc.pageCount()+'쪽 · 엔진 재열기 정상'}finally{doc.free()}}else{const parsed=await validateWordFile(blob);summary='워드 '+parsed.blocks.length+'개 블록 · 엔진 재열기 정상'}result.textContent=summary+'\n필수/검토 항목 '+review.issues.length+'개\n'+review.issues.map(x=>x.location+' — '+x.detail).join('\n')+'\n실제 제출 전 원본 프로그램에서도 확인하세요.'}catch(e){result.textContent='검사 실패: '+e.message}
 }
 async function nativeDialog(){
  if(getKind()!=='hwpx'){void submission();return}
  openModal('<h2>한글 원본 조판 · 전문 편집</h2><p id="nativeStatus" role="status">한글 문서를 조판하고 있습니다…</p><div id="nativeTools"></div><div id="nativePage" class="native-page"></div>');const dlg=document.getElementById('modal'),status=document.getElementById('nativeStatus'),tools=document.getElementById('nativeTools'),pageHost=document.getElementById('nativePage');dlg.classList.add('native-modal')
  let doc=null,page=0,busy=false,closed=false,history=[]
  dlg.addEventListener('close',()=>{closed=true;doc?.free();doc=null;dlg.classList.remove('native-modal')},{once:true})
  try{
   const blob=await getBlob();const opened=await openNativeHwp(blob);if(closed){opened.free();return}doc=opened
   const info=make('span','', 'native-count'), canvas=make('canvas');pageHost.append(canvas)
   const draw=()=>{if(closed||!doc)return;page=Math.max(0,Math.min(page,doc.pageCount()-1));const meta=JSON.parse(doc.getPageInfo(page));const w=Number(meta.width||meta.pageWidth||794),h=Number(meta.height||meta.pageHeight||1123);canvas.width=Math.min(1600,Math.max(1,Math.ceil(w)));canvas.height=Math.min(2200,Math.max(1,Math.ceil(h)));doc.renderPageToCanvas(page,canvas,1);info.textContent=(page+1)+' / '+doc.pageCount()+'쪽'}
   const toolbar=make('div',null,'native-nav');toolbar.append(button('이전',()=>{page--;draw()}),info,button('다음',()=>{page++;draw()}));tools.append(toolbar)
   const [findLabel,find]=field('찾을 문구','기존 문장'),[replaceLabel,replacement]=field('바꿀 문구','새 문장');const row=make('div',null,'native-fields');row.append(findLabel,replaceLabel);tools.append(row)
   const operation=async fn=>{if(busy||closed)return;busy=true;let checkpoint;try{checkpoint=await exportNativeHwp(doc);if(closed)return;const message=await fn();history.push(checkpoint);if(history.length>10)history.shift();status.textContent=message;draw()}catch(e){status.textContent='편집을 적용하지 않았습니다: '+e.message;if(checkpoint&&!closed){const restored=await openNativeHwp(checkpoint);doc.free();doc=restored;draw()}}finally{busy=false}}
   const commands=make('div',null,'native-nav')
   commands.append(button('모두 바꾸기',()=>{if(!find.value.trim())return toast('찾을 문구를 입력하세요.');if(!confirm('원본의 일치 문구를 모두 변경할까요?'))return;void operation(()=>{const result=JSON.parse(doc.replaceAll(find.value,replacement.value,true));if(result.ok===false)throw Error('문구를 바꾸지 못했습니다.');return '찾아 바꾸기 적용 완료 · 다시 조판됨'})}),button('페이지 다듬기',()=>void operation(async()=>{const {applyPageFit}=await import('@ieum/pagefit');const report=applyPageFit(doc,{profile:'readable'});return '쪽 정리 '+report.pagesBefore+' → '+report.pagesAfter+'쪽 · '+report.applied.length+'개 유형 적용'})),button('되돌리기',async()=>{if(busy||closed||!history.length)return;busy=true;try{const restored=await openNativeHwp(history.pop());doc.free();doc=restored;listTables();draw();status.textContent='이전 상태로 복원했습니다.'}finally{busy=false}}))
   tools.append(commands)
   const tableRow=make('div',null,'native-nav'),tableSelect=make('select');tableSelect.setAttribute('aria-label','편집할 한글 표')
   const listTables=()=>{tableSelect.replaceChildren();if(doc.getSectionCount()!==1)return;for(const c of JSON.parse(doc.getControls()).filter(c=>c.ctrlId==='tbl'&&c.list===0&&!c.props?.Lock)){const n=JSON.parse(doc.getTableDimensions(0,c.para,c.controlIndex));const option=make('option','표 '+(tableSelect.length+1)+' · '+n.rowCount+'행 '+n.colCount+'열');option.value=JSON.stringify([c.para,c.controlIndex]);tableSelect.append(option)}}
   const addTable=axis=>void operation(()=>{if(!tableSelect.value)throw Error('편집 가능한 첫 구역 본문 표를 찾지 못했습니다.');const [p,c]=JSON.parse(tableSelect.value),n=JSON.parse(doc.getTableDimensions(0,p,c)),result=JSON.parse(axis==='row'?doc.insertTableRow(0,p,c,n.rowCount-1,true):doc.insertTableColumn(0,p,c,n.colCount-1,true));if(result.ok===false)throw Error('표 구조 편집 실패');listTables();return '표 구조 편집 완료 · '+(axis==='row'?'마지막 행':'마지막 열')+' 추가'})
   listTables();tableRow.append(tableSelect,button('행 추가',()=>addTable('row')),button('열 추가',()=>addTable('column')));if(tableSelect.length)tools.append(tableRow)
   const fmt=make('div',null,'native-nav');fmt.append(button('찾은 문구 굵게',()=>{if(!find.value.trim())return toast('찾을 문구를 입력하세요.');void operation(()=>{const match=JSON.parse(doc.searchText(find.value,0,0,0,true,true,true));if(!match.found||match.totalMatchCount!==1||match.cellContext)throw Error('본문에 한 번만 나오는 문구를 입력하세요.');const r=JSON.parse(doc.applyCharFormat(match.sec,match.para,match.charOffset,match.charOffset+match.length,JSON.stringify({bold:true})));if(r.ok===false)throw Error('서식 적용 실패');return '문구 굵게 적용 완료'})}));tools.append(fmt)
   const save=make('div',null,'native-nav');save.append(button('현재 문서에 반영',async()=>{if(busy||closed)return;busy=true;try{const output=await exportNativeHwp(doc);if(closed)return;await applyNative(output);if(!closed)dlg.close();toast('전문 편집 결과를 현재 문서에 반영했습니다.')}catch(e){status.textContent=e.message}finally{busy=false}}),button('HWPX 저장',async()=>{if(busy||closed)return;busy=true;try{download(await exportNativeHwp(doc),filename()+'.hwpx');status.textContent='HWPX 파일을 저장했습니다.'}catch(e){status.textContent=e.message}finally{busy=false}}),button('HWP 저장',async()=>{if(busy||closed)return;busy=true;try{download(await exportNativeHwp(doc,'hwp'),filename()+'.hwp');status.textContent='HWP 사본을 저장했습니다.'}catch(e){status.textContent=e.message}finally{busy=false}}))
   tools.append(save);draw();status.textContent='실제 WASM 엔진으로 조판됨 · 파일 저장 전 변경 내용을 검토하세요.'
  }catch(e){status.textContent='조판 실패: '+e.message}
 }
}
