import './styles.css'
import './pro-tools.css'
import {installProTools} from './pro-tools.js'
import {convertLegacyHwp,openNativeHwp,validateWordFile,saveWordNative} from './native-engines.js'
import {AI_MODELS,validModel,loadModelPreferences} from './ai-models.js'
import {inspectDocument,compareDocumentText} from './document-review.js'
import {selectedEdits,canRestoreAI} from './ai-review.js'
import {cleanTemplate,filterTemplates,ADMIN_EMAIL} from './template-library.js'
import {PROFESSIONAL_LIBRARY,renderProfessionalTemplate,captureProfessionalTemplate,professionalPrompt,proposeProfessionalValues,completeProfessionalDraft} from './professional-templates.js'
import './professional-templates.css'
import {markdownToDocumentHtml} from './document-markdown.js'
import {exportHwpx} from './hwpx-export.js'
import {ensureHwpxTableBorders} from './hwpx-borders.js'
import {installMediaTools} from './media-tools.js'
import {exportNewDocx,validateDocxTables} from './docx-export.js'
import {installRibbon} from './editor-pro.js'
import {captureTableTargets,validateTableEdits,applyTableEdits,inferTableValues} from './table-ai.js'
import {captureBusinessReport,isReportFillRequest,proposeBusinessReport,reportMissingFields} from './business-report.js'
import {captureLabeledForm,proposeLabeledForm,formRemaining,remapLabeledEdits} from './form-autofill.js'
import {AUTOFILL_MODES,completeDraft,isUnverifiedDraft} from './sample-autofill.js'
import {readReportProfile,saveReportProfile,reportToday,proposeReportDefaults,missingReportProfileFields} from './report-profile.js'
import {annotateCoordinates,semanticSnapshot,splitSemanticBatches,isSemanticFillIntent} from './document-map.js'
import {DESIGN_PRESETS,analyzeDocumentDesign,validateDesignPlan,designPreview,applyDocumentDesign} from './document-design.js'
import {describeTemplate,verifyTemplate,saveTemplateLocal,loadTemplateLocal} from './template-memory.js'
import {installMiloSuite} from './milo-suite.js'
import {installSkills} from './milo-skill-ui.js'
import {loadProfile,profileContext} from './company-profile.js'
import {openPackage,savePackage,createDocx,importedModeLimitations,insertTableMarkup,addTableRow,addTableColumn,safeFilename} from './formats.js'
import {initCloud,isCloudReady,user,token,login,register,logout,saveCloud,listCloud,loadCloud,extractDocumentData,listRevisions,readCloudIndexed,saveTemplateMemory,readTemplateMemory,savePersonalPrompt,listPersonalPrompts,readNotices,readNoticeRefreshTime,saveSharedNotice,recordNoticeRefresh,listSharedTemplates,saveSharedTemplate,deleteSharedTemplate,listTemplateFavorites,setTemplateFavorite,saveChatMessage,listChats,readChat,listSkillRecords,saveSkillRecord,deleteSkillRecord} from './cloud.js'

const $=id=>document.getElementById(id)
const paper=$('paper')
const initial=paper.innerHTML
let state=null
let newDocumentKind='docx'
let restoredLocalDraft=false
let selectedModel='gpt'
const modelPreferences=loadModelPreferences(window.localStorage)
const currentModelId=()=>modelPreferences[selectedModel]||''
// BYOK: explicitly saved on this browser only, never in the cloud/document.
const keyStorageName='ieumoffice.byok.v1'
const sessionKeys={gpt:'',gemini:'',claude:''}
try{const saved=JSON.parse(window.localStorage.getItem(keyStorageName)||'{}');for(const k of Object.keys(sessionKeys))if(typeof saved?.[k]==='string')sessionKeys[k]=saved[k].slice(0,500)}catch{/* storage unavailable */}
let cloudId=null
let referenceDocuments=[]
let referenceSnapshot=[]
let cloudSaveRunning=false
let recentSelection=''
let pendingProposal=''
let targetParagraph=null,pendingParagraph=null
let pendingTableEdits=[]
let pendingTableSnapshot=null
let fillMode='sample' // default: reviewed examples; strict mode never invents missing fields

let activeRememberedTemplate=null
let templateLookupSequence=0
let showCoordinates=false
let showBlankTargets=false
let mapTimer
let lastFocusedCell=null
let dirty=false
let editRevision=0
let aiUndoSnapshot=null
let toastTimer

function toast(message){const el=$('toast');el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4300)}
function setStatus(message){$('saveStatus').textContent=message}
function setNotice(message){$('noticeBar').textContent=message}
function fileName(){return $('filename').value.trim()||'제목 없는 문서'}
function updateWords(){$('wordCount').textContent=(paper.innerText||'').length+'자'}
function refreshDocumentMap(){
  const mapped=annotateCoordinates(paper,{show:showCoordinates,highlight:showBlankTargets})
  const info=$('coordinateInfo')
  if(info)info.textContent='표 '+mapped.tables.length+'개 · 빈 셀 '+mapped.blankCells.length+'개'
  const form=captureProfessionalTemplate(paper),context=$('professionalTemplateContext')
  if(context){context.hidden=!form; $('professionalTemplateName').textContent=form?form.title+' · 빈 입력 영역 '+form.targets.length+'개':'';$('professionalAutoFill').disabled=!form?.targets.length}
  const strictOption=$('aiFillMode')?.querySelector('option[value="strict"]')
  if(strictOption)strictOption.textContent=form?'실제 정보 우선 · 미확정 상태 표시':'실제 정보 우선 · 미확인 항목 비움'


}
function scheduleDocumentMap(){
  clearTimeout(mapTimer)
  mapTimer=setTimeout(refreshDocumentMap,180)
}
function updateMode(){
  const mode=state?.type||newDocumentKind
  $('filetype').textContent=mode.toUpperCase()
  $('saveFile').textContent=mode.toUpperCase()+' 저장'
  setNotice(state?importedModeLimitations(state):
    '새 문서 모드: 표와 텍스트를 작성한 뒤 '+mode.toUpperCase()+'로 저장할 수 있습니다. 복잡한 페이지 배치와 머리글·바닥글은 아직 지원하지 않습니다.')
  for(const id of ['insertTable','addColumn','mergeCells'])$(id).disabled=!!state
  $('insertTable').title=state?'가져온 문서에는 원본 구조를 보존하기 위해 새 표를 삽입하지 않습니다.':'새 표 삽입'
  $('mergeCells').title=state?'기존 표 병합 구조는 편집하지 않습니다.':'연속된 같은 행의 셀을 병합'
}
function restoreDraft(){
  try{
    const value=JSON.parse(localStorage.getItem('milosoft-draft-v2')||'null')
    if(value?.html && !value.source){restoredLocalDraft=true;newDocumentKind=value.kind==='hwpx'?'hwpx':'docx';paper.innerHTML=value.html;$('filename').value=value.name||'제목 없는 문서';setStatus('이 브라우저에 저장된 임시 문서를 복원했습니다.')}
  }catch{}
  updateWords();updateMode();scheduleDocumentMap()
}
let saveTimer
// Keep document and table changes in a single chronological undo history.
let editHistory=[],editHistoryIndex=-1,historyRestoring=false
function historySnapshot(){const copy=paper.cloneNode(true);for(const c of copy.querySelectorAll('.table-selected')){c.classList.remove('table-selected');if(!c.className)c.removeAttribute('class')}return copy.innerHTML}
function resetEditHistory(){targetParagraph=null;pendingParagraph=null;editHistory=[historySnapshot()];editHistoryIndex=0}
function recordEditHistory(){
 if(historyRestoring)return
 const html=historySnapshot();if(editHistoryIndex<0){editHistory=[html];editHistoryIndex=0;return}
 if(editHistory[editHistoryIndex]===html)return
 editHistory.splice(editHistoryIndex+1);editHistory.push(html);if(editHistory.length>80)editHistory.shift();editHistoryIndex=editHistory.length-1
}
function restoreEditHistory(direction){
 const next=editHistoryIndex+direction
 if(next<0||next>=editHistory.length){toast(direction<0?'더 이상 취소할 작업이 없습니다.':'다시 실행할 작업이 없습니다.');return}
 editHistoryIndex=next;historyRestoring=true
 try{paper.innerHTML=editHistory[next];lastFocusedCell=null;aiUndoSnapshot=null;$('aiUndo').hidden=true;markDirty();refreshDocumentMap()}finally{historyRestoring=false}
 toast(direction<0?'작업을 취소했습니다.':'작업을 다시 실행했습니다.')
}
window.addEventListener('milosoft:undo',()=>restoreEditHistory(-1))
window.addEventListener('milosoft:redo',()=>restoreEditHistory(1))
paper.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase();if(k==='z'||k==='y'){e.preventDefault();restoreEditHistory(k==='y'||e.shiftKey?1:-1)}})
function markDirty(){
  recordEditHistory()
  editRevision++;dirty=true;updateWords();scheduleDocumentMap();setStatus('문서 수정됨 · 로컬 임시 저장')
  clearTimeout(saveTimer)
  saveTimer=setTimeout(()=>{
    if(state){setStatus('원본 기반 문서 수정 중 · 파일로 저장해 주세요.');return}
    try{
      localStorage.setItem('milosoft-draft-v2',JSON.stringify({name:fileName(),html:paper.innerHTML,source:false,kind:newDocumentKind}))
      setStatus('이 브라우저에 임시 저장됨 · 서버 저장 아님')
    }catch{setStatus('로컬 임시 저장 용량 초과 · 파일로 저장해 주세요.')}
  },350)
}
function exec(command,value){
  if(command==='justifyCenter'){
    const cell=getCell()
    if(cell&&paper.contains(cell)){
      cell.style.textAlign='center'
      for(const p of cell.querySelectorAll('p,div,h1,h2'))p.style.textAlign='center'
      markDirty();toast('선택한 표 셀을 가운데 정렬했습니다.');return
    }
  }
  paper.focus();document.execCommand(command,false,value);markDirty()
}
for(const [id,cmd,val] of [['bold','bold'],['italic','italic'],['underline','underline'],['alignLeft','justifyLeft'],['alignCenter','justifyCenter']])$(id).onclick=()=>exec(cmd,val)
$('undo').onclick=()=>restoreEditHistory(-1)
$('redo').onclick=()=>restoreEditHistory(1)
$('filename').addEventListener('input',markDirty)
paper.addEventListener('input',markDirty)
function captureSelection(){
 const selection=window.getSelection();recentSelection=String(selection?.toString()||'').slice(0,10000)
 const element=n=>n?.nodeType===1?n:n?.parentElement
 const a=element(selection?.anchorNode)?.closest('p[data-bind]'),b=element(selection?.focusNode)?.closest('p[data-bind]')
 const item=a&&state?.bindings?.get(a.dataset.bind)
 targetParagraph=a&&a===b&&item&&paper.contains(a)&&recentSelection.trim()===a.innerText.trim()&&recentSelection.trim()&&!Array.from(item.node.getElementsByTagName('*')).some(x=>['drawing','fldChar','instrText','footnoteReference','endnoteReference','commentRangeStart','commentRangeEnd','bookmarkStart','bookmarkEnd','pic','tbl','ctrl','sdt','ins','del'].includes(x.localName))?{id:a.dataset.bind,text:a.innerText,state,revision:editRevision}:null
}
paper.addEventListener('mouseup',captureSelection)
paper.addEventListener('keyup',captureSelection)
paper.addEventListener('focusin',e=>{if(e.target.closest('td,th'))lastFocusedCell=e.target.closest('td,th')})
paper.addEventListener('pointerdown',e=>{const c=e.target.closest?.('td,th');if(c&&paper.contains(c))lastFocusedCell=c})
function proposalBlocks(){const template=document.createElement('template');template.innerHTML=markdownToDocumentHtml(pendingProposal);return [...template.content.children]}
function showAIEditChoices(){
 const box=$('aiEditChoices');box.replaceChildren()
 const options=pendingTableEdits.length?pendingTableEdits:pendingProposal?proposalBlocks():[]
 $('aiApplySelected').hidden=!options.length
 options.forEach((entry,index)=>{const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');input.type='checkbox';input.checked=true;input.value=String(index);text.textContent=pendingTableEdits.length?entry.label+' → '+entry.value:(entry.textContent||entry.tagName).trim().slice(0,180);label.append(input,text);box.append(label)})
}
function getCell(){
  const s=window.getSelection()
  const node=s?.anchorNode
  return node?.nodeType===1?node.closest?.('td,th')||lastFocusedCell:node?.parentElement?.closest?.('td,th')||lastFocusedCell
}
$('insertTable').onclick=()=>{
  if(state)return toast('원본 문서의 표 구조는 보존합니다.')
  exec('insertHTML',insertTableMarkup(3,3))
}
$('addRow').onclick=()=>{
  const cell=getCell()
  if(!cell)return toast('먼저 표 안에 커서를 놓으세요.')
  if(state && !cell.closest('tr')?.dataset.rowBind)return toast('원본 표의 행을 선택해 주세요.')
  if(addTableRow(state,cell)){markDirty();toast('행이 추가되었습니다. 저장 후 원본 파일에서 확인하세요.')}
}
$('addColumn').onclick=()=>{
  const cell=getCell()
  if(!cell)return toast('표 안에 커서를 놓으세요.')
  if(!addTableColumn(state,cell))return toast('기존 파일의 열 추가는 아직 지원하지 않습니다.')
  markDirty()
}
$('mergeCells').onclick=()=>{
  if(state)return toast('기존 문서의 병합 구조는 보존됩니다.')
  const cell=getCell()
  const next=cell?.nextElementSibling
  if(!cell||!next)return toast('같은 행에 병합할 다음 셀이 있어야 합니다.')
  cell.colSpan=Math.max(1,cell.colSpan)+Math.max(1,next.colSpan)
  cell.append(' '+next.innerText)
  next.remove()
  markDirty();toast('오른쪽 셀과 병합했습니다.')
}
$('newDocument').onclick=()=>{
  if(dirty&&!confirm('새 문서를 만들까요? 저장하지 않은 현재 변경 내용은 사라질 수 있습니다.'))return
  clearTimeout(saveTimer);newDocumentKind='docx';restoredLocalDraft=false;state=null;cloudId=null;lastFocusedCell=null;referenceDocuments=[];aiUndoSnapshot=null;$('aiUndo').hidden=true
  paper.innerHTML=initial;resetEditHistory();$('filename').value='제목 없는 문서'
  delete paper.dataset.orientation;delete paper.dataset.margin
  activeRememberedTemplate=null
  localStorage.removeItem('milosoft-draft-v2');dirty=false;updateMode();updateWords();scheduleDocumentMap();setStatus('새 문서 준비 완료')
}
function download(blob,name){
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1500)
}
async function blobForSave(){
  if(!state&&newDocumentKind==='hwpx')return ensureHwpxTableBorders(await exportHwpx(paper))
  let blob=state?await savePackage(state,paper):await exportNewDocx(paper)
  if(!state || state.type==='docx'){
   await validateDocxTables(blob,paper)
   if(state?.type==='docx'&&state.nativeValidated)blob=await saveWordNative(new Blob([state.originalBytes]),blob)
   await validateWordFile(blob)
  }else if(state?.type==='hwpx'){
   const check=await openNativeHwp(blob);check.free()
  }
  return blob
}
$('saveFile').onclick=async()=>{
  const b=$('saveFile');b.disabled=true;setStatus('문서 파일 생성 중…')
  try{
    const blob=await blobForSave()
    download(blob,safeFilename(fileName(),state?.type||newDocumentKind))
    dirty=false;setStatus('파일 다운로드 완료 · 외부 프로그램에서 확인하세요.')
    toast('파일로 저장했습니다.')
  }catch(e){setStatus('저장 실패');toast(e.message)}finally{b.disabled=false}
}
async function loadFile(file){
  if(!file)return
  let ext=file.name.split('.').pop().toLowerCase()
  if(file.size>15*1024*1024)return toast('15MB 이하의 파일만 지원합니다.')
  if(ext==='hwp'){
   try{setStatus('HWP 원본 검증 및 HWPX 작업 사본 변환 중…');file=await convertLegacyHwp(file);ext='hwpx'}catch(e){setStatus('HWP 열기 실패');toast(e.message);return false}
  }
  if(ext==='txt'){
    state=null;newDocumentKind='docx';paper.innerHTML='';const p=document.createElement('p');p.textContent=await file.text();paper.append(p)
  }else{
    setStatus('문서 구조 분석 중…')
    try{
      if(ext==='docx')await validateWordFile(file)
      const parsed=await openPackage(file)
      parsed.nativeValidated=ext==='docx'
      state=parsed;paper.innerHTML=parsed.html
    }catch(e){setStatus('파일 열기 실패');toast(e.message);return false}
  }
  resetEditHistory();lastFocusedCell=null;aiUndoSnapshot=null;$('aiUndo').hidden=true;cloudId=null;referenceDocuments=[];$('filename').value=file.name.replace(/\.(docx|hwpx|txt)$/i,'')
  dirty=false;updateMode();updateWords();refreshDocumentMap();setStatus(file.name+' 열기 완료 · 제한 편집 모드')
  void restoreRememberedTemplate()
  toast('파일을 열었습니다. 복잡한 서식은 원본 조판 및 저장 후 확인하세요.');return true
}
$('fileInput').onchange=async e=>{
  const file=e.target.files?.[0]
  if(!file)return
  if(dirty&&!confirm('현재 수정 중인 문서를 저장했나요? 다른 파일을 열면 편집 내용이 사라집니다.')){e.target.value='';return}
  await loadFile(file);e.target.value=''
}
$('saveHwpx').onclick=async()=>{
  const button=$('saveHwpx');button.disabled=true;setStatus('HWPX 문서 생성 중…')
  try{
    const blob=await ensureHwpxTableBorders(state?.type==='hwpx'?await savePackage(state,paper):await exportHwpx(paper))
    download(blob,safeFilename(fileName(),'hwpx'))
    setStatus('HWPX 다운로드 완료 · 한글에서 서식을 확인해 주세요.')
    toast('HWPX 파일을 저장했습니다. 복잡한 서식은 한글에서 확인하세요.')
  }catch(e){setStatus('HWPX 저장 실패');toast(e.message)}finally{button.disabled=false}
}
$('saveText').onclick=()=>{
  const value=(paper.innerText||paper.textContent||'').replace(/\r?\n/g,'\r\n')
  download(new Blob(['\ufeff',value],{type:'text/plain;charset=utf-8'}),safeFilename(fileName(),'txt'))
  toast('TXT 파일을 다운로드했습니다. 표와 서식은 텍스트로 저장됩니다.')
}
$('printDoc').onclick=()=>window.print()
function openModal(html){$('modal').classList.remove('wide-modal');$('modalContent').innerHTML=html;$('modal').showModal()}
$('closeModal').onclick=()=>$('modal').close()
function showTemplateLibrary(){
 openModal('<h2>문서 양식 선택</h2><p>양식을 미리 보고 새 문서에 적용하세요. 기존 파일은 원본을 보관해 주세요.</p><div class="template-controls"><input id="templateSearch" class="field" type="search" placeholder="양식 이름 또는 항목 검색"><select id="templateCategory" class="field"><option value="">모든 분야</option></select><button id="templateFavorites" type="button">☆ 즐겨찾기</button><button id="recommendTemplates" type="button">AI 양식 추천</button></div><p id="templateStatus">양식 불러오는 중…</p><div class="template-cards professional-template-cards" id="templateList"></div><div class="pagination" id="templatePages"></div>')
 $('modal').classList.add('wide-modal')
 const host=$('templateList'),status=$('templateStatus'),search=$('templateSearch'),category=$('templateCategory'),favBtn=$('templateFavorites'),recommend=$('recommendTemplates'),pages=$('templatePages')
 const admin=user()?.email?.toLowerCase()===ADMIN_EMAIL
 let items=PROFESSIONAL_LIBRARY.map(t=>({...t,id:null})),favorites=new Set(),onlyFavorites=false,page=1
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n}
 const button=(text,cb)=>{const b=el('button',text);b.type='button';b.onclick=cb;return b}
 const apply=t=>{
  if(dirty&&!confirm('현재 문서를 새 양식으로 교체할까요? 저장하지 않은 변경 내용은 사라질 수 있습니다.'))return
  state=null;cloudId=null;referenceDocuments=[];referenceSnapshot=[];paper.replaceChildren(renderProfessionalTemplate(t))
  lastFocusedCell=null;aiUndoSnapshot=null;$('aiUndo').hidden=true;pendingTableSnapshot=null;pendingTableEdits=[];pendingProposal='';$('aiPreview').hidden=true
  $('filename').value=t.title;activeRememberedTemplate=null;resetEditHistory();updateMode();markDirty();refreshDocumentMap();$('modal').close()
  toast(t.title+' 양식 적용 · 마일로 자동작성에서 주제와 실제 정보를 입력하세요.')
 }
 const draw=()=>{
  $('professionalFullPreview')?.remove();host.replaceChildren();pages.replaceChildren();const found=filterTemplates(items,category.value,search.value,favorites,onlyFavorites),total=Math.max(1,Math.ceil(found.length/6));page=Math.min(page,total)
  for(const t of found.slice((page-1)*6,page*6)){
   const card=el('article');card.className='template-card';card.append(el('strong',t.title),el('small',t.category+' · '+(t.source||'기본')+' · '+t.fields.length+'개 항목'))
   const actions=el('div');actions.className='template-actions'
   const preview=()=>{const existing=$('professionalFullPreview');if(existing)existing.remove();const full=el('section');full.id='professionalFullPreview';full.className='professional-full-preview';const bar=el('div');bar.className='professional-preview-bar';bar.append(el('strong',t.title+' · 실제 문서 미리보기'),button('이 양식 사용',()=>apply(t)),button('닫기',()=>full.remove()));const sheet=el('div');sheet.className='paper professional-preview-paper';sheet.append(renderProfessionalTemplate(t));full.append(bar,sheet);host.before(full);full.scrollIntoView({block:'nearest',behavior:'smooth'})}
   const thumb=button('',preview);thumb.className='professional-template-thumb';thumb.setAttribute('aria-label',t.title+' 문서 미리보기');const miniature=el('div');miniature.className='paper professional-miniature';miniature.append(renderProfessionalTemplate(t));thumb.append(miniature);card.append(thumb)
   actions.append(button('미리보기',preview),button('양식 사용',()=>apply(t)))
   if(t.id&&user()){const favorite=favorites.has(t.id);actions.append(button(favorite?'★ 즐겨찾기':'☆ 즐겨찾기',async()=>{try{await setTemplateFavorite(t.id,!favorite);if(favorite)favorites.delete(t.id);else favorites.add(t.id);draw()}catch(e){toast('즐겨찾기 저장 실패: '+e.message)}}))}
   if(admin&&t.id){actions.append(button('수정',async()=>{const title=prompt('양식 이름',t.title);if(title===null)return;const fields=prompt('항목을 쉼표로 구분해 입력하세요',t.fields.join(', '));if(fields===null)return;try{await saveSharedTemplate({...cleanTemplate({...t,title,fields:fields.split(',')}),id:t.id},{overwrite:true});await reload()}catch(e){toast('수정 실패: '+e.message)}}),button('삭제',async()=>{if(!confirm('이 공통 양식을 삭제할까요?'))return;try{await deleteSharedTemplate(t.id);await reload()}catch(e){toast('삭제 실패: '+e.message)}}))}
   card.append(actions);host.append(card)
  }
  if(!found.length)host.append(el('p','검색된 양식이 없습니다.'))
  const prev=button('이전',()=>{page--;draw()}),next=button('다음',()=>{page++;draw()});prev.disabled=page<=1;next.disabled=page>=total;pages.append(prev,el('span',page+' / '+total+' · '+found.length+'개'),next)
 }
 const categories=()=>{const prev=category.value;category.replaceChildren(new Option('모든 분야',''));for(const c of [...new Set(items.map(x=>x.category))].sort())category.append(new Option(c,c));category.value=[...category.options].some(o=>o.value===prev)?prev:''}
 const reload=async()=>{const saved=await listSharedTemplates();items=saved.length?saved:PROFESSIONAL_LIBRARY.map(t=>({...t,id:null}));categories();page=1;draw();status.textContent=saved.length?'공통 양식 '+items.length+'개 · DB 연결됨':'기본 양식 표시 · 관리자가 DB를 초기화하면 공통 저장됩니다.'}
 search.oninput=()=>{page=1;draw()};category.onchange=()=>{page=1;draw()};favBtn.onclick=()=>{onlyFavorites=!onlyFavorites;favBtn.textContent=onlyFavorites?'★ 즐겨찾기만':'☆ 즐겨찾기';page=1;draw()}
 recommend.hidden=!admin
 recommend.onclick=async()=>{
  if(!admin)return;const field=prompt('추천할 양식의 분야를 입력하세요.','사업');if(!field?.trim())return
  recommend.disabled=true;status.textContent='AI 양식 3개를 추천하고 DB에 저장 중…'
  try{
   const tokenValue=await token();if(!tokenValue)throw Error('로그인이 필요합니다.')
   const res=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tokenValue},body:JSON.stringify({mode:'templateRecommendation',model:selectedModel,modelId:currentModelId(),prompt:'분야: '+field.trim().slice(0,80)+'; 기존 이름: '+items.map(x=>x.title).join(', ').slice(0,2000),providerKey:sessionKeys[selectedModel]||''})})
   const data=await res.json();if(!res.ok)throw Error(data.error||'AI 추천 실패')
   const proposed=(data.templates||[]).map(x=>cleanTemplate({...x,source:'AI'}));if(!proposed.length)throw Error('사용할 수 있는 추천 양식이 없습니다.')
   let saved=0,duplicates=0;for(const t of proposed){const r=await saveSharedTemplate(t);r.created?saved++:duplicates++}
   await reload();status.textContent='AI 양식 '+saved+'개 저장 · 중복 '+duplicates+'개'
  }catch(e){status.textContent='AI 양식 저장 실패: '+e.message}finally{recommend.disabled=false}
 }
 draw();(async()=>{try{
  const present=await listSharedTemplates();if(admin&&!present.length){for(const t of PROFESSIONAL_LIBRARY)await saveSharedTemplate(t)}
  await reload();if(user()){favorites=new Set(await listTemplateFavorites());draw()}
 }catch(e){status.textContent='DB 연결 실패 · 기본 양식을 표시합니다: '+e.message;draw()}})()
}
$('templates').onclick=showTemplateLibrary
$('professionalAutoFill').onclick=()=>{
 const form=captureProfessionalTemplate(paper);if(!form)return
 $('aiPrompt').value=form.title+' 양식의 모든 빈 입력 영역을 전문적으로 자동작성해 줘. 부족한 정보는 검토용 예시로 완성하고 결재·서명은 미확정 상태로 표시해 줘.\n주제 및 요청: '
 $('aiPrompt').focus();$('aiPrompt').setSelectionRange($('aiPrompt').value.length,$('aiPrompt').value.length)
}
function renderModelChoices(){
 const select=$('aiModelChoice')
 select.replaceChildren(new Option('서버 기본 모델 (기존 설정)',''),...AI_MODELS[selectedModel].map(([id,label])=>new Option(label,id)))
 select.value=currentModelId()
}
$('aiModelChoice').onchange=()=>{
 const id=$('aiModelChoice').value
 if(!validModel(selectedModel,id))return
 modelPreferences[selectedModel]=id
 try{localStorage.setItem('milo-ai-models-v1',JSON.stringify(modelPreferences))}catch{}
 toast($('aiModelChoice').selectedOptions[0].textContent+' 선택됨')
}
renderModelChoices()
document.querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-model]').forEach(x=>x.classList.remove('active'))
  b.classList.add('active');selectedModel=b.dataset.model;renderModelChoices();toast(b.textContent+' 모델 선택됨')
})
let chatId=crypto.randomUUID(),chatSequence=Date.now()*1000,chatOwner=null,chatQueue=[],chatSaving=false
function drawMessage(role,msg){
 const div=document.createElement('div');div.className=role==='user'?'user-message':'assistant-message';div.textContent=msg
 $('messages').append(div);$('messages').scrollTop=$('messages').scrollHeight
}
function newChatScreen(){
 chatId=crypto.randomUUID();chatSequence=Date.now()*1000;$('messages').replaceChildren();$('aiPrompt').value=''
 $('aiPreview').hidden=true;pendingProposal='';pendingTableEdits=[];pendingTableSnapshot=null
}
function updateChatStatus(){
 const failed=chatQueue.filter(x=>x.uid===user()?.uid)
 $('chatRetry').hidden=!failed.length
 $('chatSaveStatus').textContent=failed.length?'대화 저장 대기 '+failed.length+'건':(user()?'대화 자동 저장':'로그인 후 저장')
}
async function flushChats(){
 if(chatSaving||!user())return
 const uid=user().uid;chatSaving=true;updateChatStatus()
 try{
  while(user()?.uid===uid){const entry=chatQueue.find(x=>x.uid===uid);if(!entry)break
   try{await saveChatMessage(entry.threadId,entry.id,entry);chatQueue.splice(chatQueue.indexOf(entry),1)}
   catch(error){$('chatSaveStatus').textContent='대화 저장 실패 · 재시도 필요';$('chatRetry').hidden=false;return}
  }
 }finally{chatSaving=false;if(!$('chatRetry').hidden||chatQueue.some(x=>x.uid===user()?.uid))updateChatStatus();else $('chatSaveStatus').textContent=user()?'대화 저장 완료':'로그인 후 저장'}
}
function addMessage(role,msg){
 drawMessage(role,msg)
 const uid=user()?.uid;if(!uid)return
 chatSequence=Math.max(chatSequence+1,Date.now()*1000)
 chatQueue.push({uid,threadId:chatId,id:crypto.randomUUID(),role,text:String(msg),title:fileName(),createdAtMs:Date.now(),sequence:chatSequence})
 updateChatStatus();void flushChats()
}
$('newChat').onclick=()=>{if($('aiSend').disabled)return toast('AI 응답이 끝난 후 새 대화를 시작해 주세요.');const unsaved=chatQueue.some(x=>x.uid===user()?.uid);newChatScreen();skillController.reset();toast(unsaved?'새 대화가 열렸습니다. 이전 대화 저장 대기분을 재시도해 주세요.':'새 대화를 시작했습니다. 이전 대화는 저장 기록에 남습니다.')}
$('chatRetry').onclick=()=>void flushChats()
$('chatHistory').onclick=async()=>{
 if(!user())return toast('대화 기록을 보려면 로그인해 주세요.')
 if($('aiSend').disabled)return toast('AI 응답이 끝난 후 대화 기록을 열어 주세요.')
 const uid=user().uid;openModal('<h2>대화 기록</h2><p>이전에 저장한 내 AI 대화입니다.</p><div id="chatHistoryList" class="chat-history-list">불러오는 중…</div>')
 try{
  const rows=await listChats();if(user()?.uid!==uid||!$('chatHistoryList'))return
  const list=$('chatHistoryList');list.replaceChildren()
  if(!rows.length){list.textContent='저장된 대화가 없습니다.';return}
  for(const item of rows){const button=document.createElement('button'),title=document.createElement('strong'),time=document.createElement('small')
   title.textContent=item.title||'새 대화';time.textContent=item.updatedAt?.toDate?.().toLocaleString('ko-KR')||'날짜 확인 중';button.append(title,time)
   button.onclick=async()=>{button.disabled=true;try{const messages=await readChat(item.id);if(user()?.uid!==uid)return;chatId=item.id;chatSequence=Math.max(Date.now()*1000,...messages.map(x=>Number(x.sequence)||0));$('messages').replaceChildren();for(const m of messages)drawMessage(m.role,m.text);$('aiPreview').hidden=true;pendingProposal='';pendingTableEdits=[];pendingTableSnapshot=null;$('modal').close()}catch(e){toast('대화 불러오기 실패: '+e.message)}finally{button.disabled=false}}
   list.append(button)
  }
 }catch(e){if($('chatHistoryList'))$('chatHistoryList').textContent='대화 기록 조회 실패: '+e.message}
}
const skillController=installSkills({paper,openModal,toast,getUser:user,listRecords:listSkillRecords,saveRecord:saveSkillRecord,deleteRecord:deleteSkillRecord})
$('aiForm').onsubmit=async e=>{
  e.preventDefault()
  const requestedParagraph=targetParagraph
  const prompt=$('aiPrompt').value.trim()
  if(!prompt)return
  const authToken=await token()
  if(!authToken)return toast('AI 기능은 Firebase 로그인 및 서버 API 키 설정 후 사용할 수 있습니다.')
  if($('aiSend').disabled)return
  const {skill,payload:activeSkill}=await skillController.prepare(prompt)
  if($('aiSend').disabled)return
  const requestFillMode=skill?'strict':fillMode
  const selectedText=requestedParagraph?.text||recentSelection||''
  // Only explicitly selected, authenticated user's documents become AI context.
  const selectedReferences=referenceSnapshot.slice(0,3)
  const referenceText=selectedReferences.map(r=>'[참고 문서: '+r.name+']\n'+r.text).join('\n\n')
  const companyProfile=user()?loadProfile(user().uid,localStorage):{}
  const businessProfile=user()?profileContext(companyProfile):''
  const businessContext=businessProfile?'\n\n[사용자 등록 기업 정보 - 실제 정보 확인 필요]\n'+businessProfile.slice(0,1800):''
  // The dedicated six-field report engine is preserved; other forms use
  // semantic cell coordinates and a combined user-approved preview.
  const crossTableRequest=/모든\s*표|표\s*전체|문서\s*전체|전체\s*빈칸|모든\s*빈칸|양식\s*전체/.test(prompt) && paper.querySelectorAll('table').length>1
  const labeledForm=captureLabeledForm(paper)
  const sectionBody=Boolean(['government-rd','pdf-form','government-support','public-bid'].includes(skill?.id)&&/\b\d+\s*[-–]\s*\d+\b/.test(prompt)&&!/(표|셀|빈칸|기입)/.test(prompt))
  const newSkillDraft=Boolean(skill&&/새\s*문서|처음부터|본문\s*(?:작성|생성)/.test(prompt)&&!/(기존\s*표|빈칸|셀)/.test(prompt))
  const reviewOnly=skill?.id==='document-review'
  const forceBody=reviewOnly||sectionBody||newSkillDraft
  const professional=!state&&!forceBody&&isSemanticFillIntent(prompt)?captureProfessionalTemplate(paper):null
  const effectiveFillMode=professional?fillMode:requestFillMode
  const genericFormMode=Boolean(professional)||(!forceBody&&!crossTableRequest&&Boolean(labeledForm?.recognized && isSemanticFillIntent(prompt)))
  const report=!forceBody&&!genericFormMode&&!crossTableRequest&&isReportFillRequest(prompt)?captureBusinessReport(paper):null
  const reportMode=Boolean(report?.recognized)
  const semanticMode=!forceBody&&!reportMode&&!genericFormMode&&isSemanticFillIntent(prompt)
  const tableIntent=!forceBody&&(genericFormMode||reportMode||semanticMode||/표|셀|양식|칸|작성자|작성일|제목|항목|빈칸|채워|기입|입력|반영/.test(prompt))
  refreshDocumentMap()
  const snapshot=genericFormMode?(professional||labeledForm):(reportMode?report:(semanticMode?semanticSnapshot(paper,{prompt,maxTargets:96}):(tableIntent?captureTableTargets(paper,getCell(),{prompt,maxTargets:100}):null)))
  if(skill&&snapshot?.targets&&snapshot.elements){snapshot.targets=snapshot.targets.filter(t=>!snapshot.elements.get(t.cellId)?.closest('[data-pdf-guidance="true"]'))}
  const requestedTableFill=tableIntent && snapshot?.targets.some(t=>!t.current)
  pendingTableSnapshot=requestedTableFill?snapshot:null
  pendingTableEdits=[];pendingProposal='';pendingParagraph=null;$('aiPreview').hidden=true
  const today=reportToday()
  const identity=user()
  const reportProfile=(reportMode||genericFormMode||(crossTableRequest&&semanticMode&&labeledForm?.recognized))?readReportProfile(identity):null
  const directEdits=requestedTableFill?(genericFormMode?(professional?proposeProfessionalValues(snapshot,prompt,{today,profile:reportProfile}):proposeLabeledForm(snapshot,prompt,{today,profile:reportProfile})):(reportMode?proposeReportDefaults(snapshot,prompt,{today,profile:reportProfile}):inferTableValues(snapshot,prompt,{today}))):[]
  if(requestedTableFill&&crossTableRequest&&semanticMode){
    const supplied=new Set(directEdits.map(e=>e.cellId))
    directEdits.push(...remapLabeledEdits(snapshot,labeledForm,prompt,{today,profile:reportProfile}).filter(e=>!supplied.has(e.cellId)))
  }
  const directFieldCount=directEdits.length
  const completionOptions={mode:effectiveFillMode,today,profile:reportProfile||{},companyProfile,prompt}
  addMessage('user',prompt)
  if(professional&&!requestedTableFill){addMessage('assistant',''+professional.title+' 양식에는 비어 있는 AI 작성 영역이 없습니다. 기존 내용과 서명을 보호했습니다.');return}
  if(skill)addMessage('assistant','선택된 AI 스킬: '+skill.title+(activeSkill.guidance?' · PDF 작성요령 연결':'')+(professional&&effectiveFillMode==='sample'?' · 양식별 검토용 예시 보완':' · 실제 정보 우선'))
  $('aiPrompt').value='';$('aiSend').disabled=true;$('aiStatus').textContent='AI 요청 중…'
  try{
    // Explicit logical table coordinates require no model guessing: user-provided values are validated locally.
    if(!professional&&requestedTableFill && directEdits.length && /표\s*\d+\s*\d+\s*행\s*\d+\s*열\s*[:：=]/.test(prompt)){
      pendingTableEdits=validateTableEdits(pendingTableSnapshot,directEdits)
      pendingProposal=''
      $('aiApply').disabled=pendingTableEdits.length===0
      const preview=pendingTableEdits.map(e=>e.label+' : (빈칸) → '+e.value).join('\n')
      $('aiPreviewText').textContent=preview||'유효한 빈 셀을 찾지 못했습니다.'
      $('aiApply').textContent='표 '+pendingTableEdits.length+'개 셀에 적용'
      addMessage('assistant',pendingTableEdits.length+'개 표 셀을 지정 좌표로 확인했습니다. 미리보기를 확인하고 적용하세요.')
      $('aiPreview').hidden=false;showAIEditChoices()
      return
    }
    if(genericFormMode&&requestedTableFill){
      const candidates=professional?snapshot.targets.filter(t=>t.kind!=='approval'&&(effectiveFillMode==='sample'||t.kind==='narrative')&&!directEdits.some(e=>e.cellId===t.cellId)):snapshot.targets
      const chunks=splitSemanticBatches(candidates,professional?16:20)
      const firstBatchCount=chunks.length
      const generated=[]
      const errors=[]
      for(let index=0;index<chunks.length;index++){
        $('aiStatus').textContent='양식 항목 작성 '+(index+1)+'/'+chunks.length
        try{
          const response=await fetch('/api/ai',{method:'POST',
            headers:{'Content-Type':'application/json',Authorization:'Bearer '+authToken},
            body:JSON.stringify({
              model:selectedModel,modelId:currentModelId(),mode:'labeled',skill:activeSkill,draftMode:requestFillMode,professionalTemplate:!!professional,prompt:professional?professionalPrompt(professional,prompt+'\n오늘 날짜: '+today,effectiveFillMode):prompt+'\n오늘 날짜: '+today,selectedText,
              documentText:(paper.innerText.slice(0,14500)+'\n\n'+referenceText.slice(0,5500)+businessContext).slice(0,24000),
              providerKey:sessionKeys[selectedModel]||'',tableCells:chunks[index]
            })})
          const data=await response.json()
          if(!response.ok)throw new Error(data.error||'AI 요청 실패')
          if(Array.isArray(data.fields)){
            const byKey=new Map(chunks[index].map(t=>[t.fieldKey,t]))
            for(const proposed of data.fields){
              const target=byKey.get(proposed?.fieldKey)
              if(target&&typeof proposed.value==='string'&&proposed.value.trim())
                generated.push({cellId:target.cellId,value:proposed.value.slice(0,1000)})
            }
          }
        }catch(error){errors.push('묶음 '+(index+1)+': '+error.message)}
        // One targeted retry for a successful but incomplete narrative response.
        // An unavailable provider still receives a complete local reviewed draft.
        if(professional&&index===firstBatchCount-1&&!errors.length){
          const covered=new Set(generated.map(e=>e.cellId))
          const omitted=candidates.filter(t=>t.kind==='narrative'&&!covered.has(t.cellId))
          chunks.push(...splitSemanticBatches(omitted,16))
        }
      }
      const directIds=new Set(directEdits.map(e=>e.cellId))
      const completed=professional?completeProfessionalDraft(snapshot,directEdits,generated,completionOptions):completeDraft(snapshot,directEdits,generated.filter(e=>!directIds.has(e.cellId)),completionOptions)
      pendingTableEdits=validateTableEdits(snapshot,completed.edits)
      const sourceById=new Map(completed.edits.map(e=>[e.cellId,e.source]))
      for(const edit of pendingTableEdits)edit.source=sourceById.get(edit.cellId)||edit.source
      pendingProposal=''
      const missing=formRemaining(snapshot,pendingTableEdits)
      const exampleCount=pendingTableEdits.filter(e=>isUnverifiedDraft(e.source)).length
      const addresses=new Map(snapshot.targets.map(t=>[t.cellId,t.address]))
      const warnings=professional?completed.warnings||[]:[]
      $('aiPreviewText').textContent=
        (pendingTableEdits.map(e=>e.label+' ['+(addresses.get(e.cellId)||e.cellId)+']'+(professional?' ['+e.source+']':isUnverifiedDraft(e.source)?' [예시·초안 확인]':' [제공 정보]')+'\n  → '+e.value).join('\n\n')
        ||'확인된 입력값이 없습니다.')+
        (exampleCount?'\n\n검토 대상 '+exampleCount+'개는 실제 정보를 확인한 후 수정해 주세요.':'')+
        (missing.length?'\n\n입력 보류 ('+missing.length+'개): '+missing.join(' · '):professional?'\n\n빈칸 검사 완료 · '+snapshot.targets.length+'개 입력 영역 전부 준비':'')+
        (warnings.length?'\n\n계산 검증: '+warnings.join(' / '):'')+
        (errors.length?'\n\nAI 요청 오류: '+errors.join(' / ')+(professional?' · 누락 영역은 검토용 예시로 보완했습니다.':''):'')
      $('aiApply').textContent=(professional?professional.title+' ':'양식 ')+pendingTableEdits.length+'개 항목 일괄 적용'
      $('aiApply').disabled=pendingTableEdits.length===0
      $('aiPreview').hidden=false;showAIEditChoices()
      addMessage('assistant',(professional?professional.title+' 전문 작성 · ':'양식 ')+snapshot.targets.length+'개 빈칸을 인식하고 '+pendingTableEdits.length+
        '개 입력안을 준비했어. 검토 대상 '+exampleCount+'개는 실제 정보로 확인해 줘. 기존 값과 양식 구조는 유지하며 승인 시 한 번에 적용해.'+
        (missing.length?' 입력 보류: '+missing.join(' · '):professional?' 빈칸 검사 완료 (누락 0개).':'')+
        (warnings.length?' 계산 검증: '+warnings.join(' / '):'')+(errors.length?' AI 요청 오류: '+errors.join(' / ')+(professional?' · 기본 예시로 보완했어.':''):''))
      return
    }
    if(semanticMode&&requestedTableFill){
      const candidates=snapshot.targets
      const chunks=splitSemanticBatches(candidates,24)
      const suggested=[]
      const errors=[]
      for(let index=0;index<chunks.length;index++){
        $('aiStatus').textContent='양식 분석 및 작성 '+(index+1)+'/'+chunks.length
        try{
          const response=await fetch('/api/ai',{method:'POST',
            headers:{'Content-Type':'application/json',Authorization:'Bearer '+authToken},
            body:JSON.stringify({
              model:selectedModel,modelId:currentModelId(),mode:'semantic',skill:activeSkill,draftMode:requestFillMode,prompt:prompt+'\n오늘 날짜: '+today,
              selectedText,documentText:(paper.innerText.slice(0,14500)+'\n\n'+referenceText.slice(0,5500)+businessContext).slice(0,24000),
              providerKey:sessionKeys[selectedModel]||'',tableCells:chunks[index]
            })})
          const data=await response.json()
          if(!response.ok)throw new Error(data.error||'AI 요청 실패')
          if(Array.isArray(data.edits))suggested.push(...data.edits)
        }catch(error){
          errors.push('묶음 '+(index+1)+': '+error.message)
          // If all provider calls fail, do not claim a successful generation.
          if(errors.length===chunks.length)break
        }
      }
      const protectedIds=new Set(directEdits.map(e=>e.cellId))
      const completed=completeDraft(snapshot,directEdits,suggested.filter(e=>!protectedIds.has(e.cellId)),completionOptions)
      pendingTableEdits=validateTableEdits(snapshot,completed.edits)
      const sourceById=new Map(completed.edits.map(e=>[e.cellId,e.source]))
      for(const edit of pendingTableEdits)edit.source=sourceById.get(edit.cellId)||edit.source
      pendingProposal=''
      const remaining=Math.max(0,snapshot.totalAvailable-pendingTableEdits.length)
      const warnings=[
        completed.examples?'기본 예시값 '+completed.examples+'개는 검토 및 수정 후 사용하세요.':'',
        snapshot.excluded?'이번 요청의 처리 범위를 넘어 제외한 빈 셀 '+snapshot.excluded+'개':'',
        errors.length?'일부 AI 요청 실패 ('+errors.length+'/'+chunks.length+')':'',
        remaining?'입력되지 않는 셀 '+remaining+'개는 내용 검토 또는 추가 요청이 필요합니다.':''
      ].filter(Boolean)
      const entries=pendingTableEdits.map(e=>e.label+' ['+(snapshot.targets.find(t=>t.cellId===e.cellId)?.address||e.cellId)+']'+(isUnverifiedDraft(e.source)?' [예시·초안 확인]':' [제공 정보]')+'\n  → '+e.value)
      $('aiPreviewText').textContent=(entries.join('\n\n')||'자동 입력 가능한 내용이 없습니다.')+
        (warnings.length?'\n\n'+warnings.join('\n'):'')
      $('aiPreview').hidden=false;showAIEditChoices()
      $('aiApply').textContent=pendingTableEdits.length+'개 셀 일괄 적용'
      $('aiApply').disabled=pendingTableEdits.length===0
      addMessage('assistant',pendingTableEdits.length+'개 입력안을 준비했어. 빈칸과 기존 값은 보호하고, 미리보기에서 확인한 뒤 한 번에 적용해 줘.'+
        (warnings.length?' '+warnings.join(' '):''))
      return
    }
    const res=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+authToken},body:JSON.stringify({model:selectedModel,modelId:currentModelId(),skill:activeSkill,draftMode:requestFillMode,prompt,selectedText,documentText:(paper.innerText.slice(0,14500)+'\n\n'+referenceText.slice(0,5500)+businessContext).slice(0,24000),providerKey:sessionKeys[selectedModel]||'',tableCells:requestedTableFill?snapshot.targets:[],mode:requestedTableFill?(reportMode?'report':'table'):'text'})})
    const data=await res.json()
    if(!res.ok)throw new Error(data.error||'AI 요청 실패')
    if(reviewOnly){pendingProposal='';pendingTableEdits=[];pendingTableSnapshot=null;$('aiPreview').hidden=true;addMessage('assistant',String(data.suggestion||'검토 결과가 없습니다.')+((paper.innerText||'').length>14500?'\n※ 문서가 길어 앞부분 14,500자만 전달되었습니다. 나머지는 선택하거나 구간별로 검토해 주세요.':''));return}
    const rawEdits=Array.isArray(data.edits)?data.edits:[]
    if(reportMode){
      // The server returns one proposal per field; the UI maps fields
      // to actual cells rather than trusting model-generated coordinates.
      const byKey=new Map(snapshot.targets.map(t=>[t.fieldKey,t]))
      const modelProposals=Array.isArray(data.fields)?data.fields:[]
      for(const proposal of modelProposals){
        // Identifying fields can only come from the user's request or verified profile.
        if(!['work','progress','plan'].includes(proposal?.fieldKey))continue
        const target=byKey.get(proposal?.fieldKey)
        if(!target||typeof proposal.value!=='string'||!proposal.value.trim())continue
        rawEdits.push({cellId:target.cellId,value:proposal.value.slice(0,1000)})
      }
    }
    const check=data.diagnostics
    if(requestedTableFill && check?.candidateCells===0){
      toast('AI가 표 후보 셀을 받지 못했습니다. 문서 안에 표가 있는지 확인해 주세요.')
    }
    const protectedIds=new Set(directEdits.map(x=>x.cellId))
    const generatedEdits=rawEdits.filter(x=>!protectedIds.has(x?.cellId))
    const completed=requestedTableFill?completeDraft(snapshot,directEdits,generatedEdits,completionOptions):{edits:[],examples:0}
    pendingTableEdits=pendingTableSnapshot?validateTableEdits(pendingTableSnapshot,completed.edits):[]
    const sources=new Map(completed.edits.map(e=>[e.cellId,e.source]))
    for(const edit of pendingTableEdits)edit.source=sources.get(edit.cellId)||edit.source
    pendingProposal=String(data.suggestion||'');pendingParagraph=requestedParagraph
    $('aiApply').disabled = Boolean(requestedTableFill && !pendingTableEdits.length)
    if(pendingTableEdits.length){
      const description=pendingTableEdits.map(e=>e.label+(isUnverifiedDraft(e.source)?' [예시·초안]':' [제공 정보]')+' : '+(e.before||'(빈칸)')+' → '+e.value).join('\n')
      addMessage('assistant',reportMode?'업무보고서 '+pendingTableEdits.length+'개 항목을 한 번에 준비했습니다. 확인 후 적용해 주세요.\n'+description:'표 '+pendingTableEdits.length+'개 셀에 입력할 내용을 준비했습니다. 아래 미리보기에서 확인해 주세요.\n'+description)
      $('aiPreviewText').textContent=description
      $('aiApply').textContent=reportMode?'업무보고서 '+pendingTableEdits.length+'개 항목 일괄 적용':'표 '+pendingTableEdits.length+'개 셀에 적용'
      if(reportMode && pendingTableEdits.length<snapshot.targets.length){
        const missing=reportMissingFields(snapshot,pendingTableEdits)
        $('aiPreviewText').textContent+='\n\n입력 보류 ('+missing.length+'개): '+missing.join(' · ')+
          (missingReportProfileFields(snapshot,pendingTableEdits).length?'\n부서·담당자 정보는 우측 상단 업무보고 기본정보 메뉴에서 설정할 수 있어요.':'')
      }
    }else{
      addMessage('assistant',pendingProposal||(requestedTableFill?'표의 빈칸 '+snapshot.targets.length+'개를 인식했지만 적용할 AI 제안이 없습니다. 사업명·작성 목적 등을 구체적으로 입력해 주세요.':'적용할 제안이 없습니다.'))
      $('aiPreviewText').textContent=pendingProposal||'표 구조를 보호하기 위해 변경하지 않았습니다.'
      if(requestedTableFill)pendingProposal=''
      $('aiApply').textContent='문서에 적용'
    }
    $('aiPreview').hidden=false;showAIEditChoices()
  }catch(err){
    if(requestedTableFill && (professional||directEdits.length||requestFillMode==='sample')){
      const completed=professional?completeProfessionalDraft(snapshot,directEdits,[],completionOptions):completeDraft(snapshot,directEdits,[],completionOptions)
      pendingTableEdits=validateTableEdits(pendingTableSnapshot,completed.edits)
      const sources=new Map(completed.edits.map(e=>[e.cellId,e.source]))
      for(const edit of pendingTableEdits)edit.source=sources.get(edit.cellId)||edit.source
      if(pendingTableEdits.length){
        const preview=pendingTableEdits.map(e=>e.label+(isUnverifiedDraft(e.source)?' [예시·초안]':' [제공 정보]')+' : (빈칸) → '+e.value).join('\n')
        $('aiPreviewText').textContent=preview
        $('aiApply').textContent='표 '+pendingTableEdits.length+'개 셀에 적용'
        $('aiApply').disabled=false
        $('aiPreview').hidden=false;showAIEditChoices()
        addMessage('assistant','AI 호출 실패: '+err.message+' · 사용자 제공 정보 및 로컬 예시 '+pendingTableEdits.length+'개를 준비했습니다. 예시 '+completed.examples+'개는 실제 정보로 확인 후 적용해 주세요.')
      }else addMessage('assistant','요청이 완료되지 않았습니다: '+err.message)
    }else addMessage('assistant','요청이 완료되지 않았습니다: '+err.message)
  }
  finally{$('aiStatus').textContent='AI 연결';$('aiSend').disabled=false}
}
$('aiReject').onclick=()=>{$('aiPreview').hidden=true;pendingProposal='';pendingTableEdits=[];pendingTableSnapshot=null}
function captureAIUndo(before){aiUndoSnapshot={before,revision:editRevision,state};$('aiUndo').hidden=false}
function applyAIProposal(selectedOnly=false){
  if(pendingTableEdits.length){
    const chosen=selectedOnly?selectedEdits(pendingTableEdits,[...$('aiEditChoices').querySelectorAll('input:checked')].map(el=>el.value)):pendingTableEdits
    if(!chosen.length)return toast('적용할 항목을 선택하세요.')
    const before=paper.innerHTML,reviewCount=chosen.filter(x=>isUnverifiedDraft(x.source)).length,wasProfessional=Boolean(pendingTableSnapshot?.professional)
    const applied=applyTableEdits(chosen)
    if(applied){
      pendingTableEdits=[];pendingTableSnapshot=null;pendingProposal='';$('aiPreview').hidden=true
      markDirty();refreshDocumentMap();captureAIUndo(before)
      if(reviewCount)setNotice('예시·AI 초안 '+reviewCount+'개가 포함된 문서입니다. 실제 제출·결재 전에 내용을 확인하세요.')
      const remaining=wasProfessional?captureProfessionalTemplate(paper)?.targets.length:null
      toast(applied+'개 입력 영역을 적용했습니다.'+(applied<chosen.length?' 변경된 영역은 제외했습니다.':'')+(remaining===0?' · 전체 자동완성 완료 (빈칸 0개)':remaining>0?' · 남은 빈칸 '+remaining+'개':''))
    }else toast('표가 수정되어 적용하지 않았습니다. 다시 AI에게 요청하세요.')
    return
  }
  if(!pendingProposal)return toast('적용할 수정안이 없습니다.')
  if(state){
   if(!pendingParagraph||pendingParagraph.state!==state||pendingParagraph.revision!==editRevision)return toast('원본 문서에서는 수정할 일반 문단 전체를 선택한 뒤 다시 AI에게 요청하세요.')
   const block=paper.querySelector('p[data-bind="'+pendingParagraph.id+'"]')
   if(!block||block.innerText!==pendingParagraph.text)return toast('문단이 변경되어 적용하지 않았습니다.')
   const blocks=proposalBlocks(),chosen=selectedOnly?selectedEdits(blocks,[...$('aiEditChoices').querySelectorAll('input:checked')].map(el=>el.value)):blocks
   if(chosen.length!==1||chosen[0].querySelector('table,img,ul,ol')||!chosen[0].textContent.trim())return toast('원본 보호를 위해 일반 문단 한 개의 텍스트 제안만 적용할 수 있습니다.')
   const before=paper.innerHTML;block.textContent=chosen[0].textContent;pendingProposal='';$('aiPreview').hidden=true;targetParagraph=null;pendingParagraph=null;markDirty();captureAIUndo(before);toast('원본 문단을 수정했습니다.');return
  }
  const blocks=proposalBlocks(),chosen=selectedOnly?selectedEdits(blocks,[...$('aiEditChoices').querySelectorAll('input:checked')].map(el=>el.value)):blocks
  if(!chosen.length)return toast('적용할 항목을 선택하세요.')
  const before=paper.innerHTML,html=chosen.map(el=>el.outerHTML).join(''),selection=window.getSelection()
  const inside=selection?.rangeCount&&paper.contains(selection.anchorNode)&&paper.contains(selection.focusNode)
  if(inside){paper.focus();document.execCommand('insertHTML',false,html)}else paper.insertAdjacentHTML('beforeend',html)
  $('aiPreview').hidden=true;pendingProposal='';markDirty();captureAIUndo(before);toast('제안을 문서에 적용했습니다.')
}
$('aiApply').onclick=()=>applyAIProposal(false)
$('aiApplySelected').onclick=()=>applyAIProposal(true)
$('aiUndo').onclick=()=>{
 if(!aiUndoSnapshot)return
 if(!canRestoreAI(aiUndoSnapshot,state,editRevision))return toast('AI 적용 후 문서가 변경되어 되돌리지 않았습니다. 일반 실행 취소를 이용하세요.')
 paper.innerHTML=aiUndoSnapshot.before;lastFocusedCell=null;aiUndoSnapshot=null;$('aiUndo').hidden=true;markDirty();refreshDocumentMap();toast('AI 적용 전 상태로 되돌렸습니다.')
}
async function loginDialog(){
  if(!isCloudReady())return openModal('<h2>로그인 연결 대기</h2><p>Firebase 설정이 아직 등록되지 않았습니다. Vercel 환경 변수(VITE_FIREBASE_*)를 연결하면 이메일 로그인과 클라우드 저장을 사용할 수 있습니다.</p>')
  if(user())return openModal('<h2>내 계정</h2><p>현재 로그인: '+String(user().email||'')+'</p><button type="button" id="signoutButton">로그아웃</button>'),$('signoutButton').onclick=async()=>{await logout();$('modal').close();toast('로그아웃되었습니다.')}
  openModal('<h2>마일로소프트 로그인</h2><p>Firebase 이메일 계정으로 로그인합니다.</p><label>이메일<input class="field" type="email" id="email" autocomplete="email"></label><label>비밀번호<input class="field" type="password" id="password" autocomplete="current-password"></label><div class="flex-buttons"><button id="doLogin" type="button" class="primary">로그인</button><button id="doRegister" type="button">회원가입</button></div><p id="loginMessage"></p>')
  for(const [id,action] of [['doLogin',login],['doRegister',register]])$(id).onclick=async()=>{
    try{await action($('email').value.trim(),$('password').value);$('modal').close();toast('로그인되었습니다.');window.dispatchEvent(new Event('milosoft:home-login-finished'))}catch(err){$('loginMessage').textContent=err.message}
  }
}
$('authButton').onclick=loginDialog
function reportProfileDialog(){
  if(!user())return loginDialog()
  const account=user()
  const profile=readReportProfile(account)
  openModal('<h2>업무보고 기본정보</h2><p>이 브라우저에서 로그인한 계정에만 적용됩니다. 부서와 담당자를 등록하면 업무보고서의 빈칸에 자동 제안합니다. 입력하지 않은 항목은 임의로 만들지 않습니다.</p>'+
    '<label>부서<input class="field" id="reportDepartment" maxlength="70" autocomplete="organization"></label>'+
    '<label>담당자<input class="field" id="reportAssignee" maxlength="70" autocomplete="name"></label>'+
    '<p id="reportProfileStatus" role="status"></p><div class="flex-buttons"><button type="button" id="saveReportProfile" class="primary">저장</button><button type="button" id="clearReportProfile">기본정보 비우기</button></div>')
  $('reportDepartment').value=profile.department
  $('reportAssignee').value=profile.assignee
  $('saveReportProfile').onclick=()=>{
    try{
      saveReportProfile(account,{department:$('reportDepartment').value,assignee:$('reportAssignee').value})
      $('modal').close()
      toast('업무보고 기본정보가 이 브라우저에 저장됐습니다.')
    }catch(err){$('reportProfileStatus').textContent=err.message}
  }
  $('clearReportProfile').onclick=()=>{
    $('reportDepartment').value=''
    $('reportAssignee').value=''
    $('reportProfileStatus').textContent='값을 지웠습니다. 저장을 누르면 반영됩니다.'
  }
}
const reportProfileButton=document.createElement('button')
reportProfileButton.type='button'
reportProfileButton.id='reportProfileOpen'
reportProfileButton.textContent='업무보고 기본정보'
reportProfileButton.title='업무보고서 부서·담당자 기본값'
reportProfileButton.onclick=reportProfileDialog
$('aiSettings').insertAdjacentElement('afterend',reportProfileButton)

// BYOK: user-approved browser storage only; never write keys to Firestore, GitHub, or logs.
$('aiSettings').onclick=async()=>{
  openModal('<h2>AI 모델·API 키 설정</h2><p>API 키는 저장 시 이 브라우저에 보관되어 새로고침·재접속 후에도 유지됩니다. AI 요청 시에만 HTTPS로 전달되며 문서나 클라우드에 저장하지 않습니다. 브라우저 저장소는 암호화된 금고가 아니므로 공용 PC에서는 저장하지 마세요. 키 초기화로 삭제할 수 있습니다.</p><div id="keyFields"></div><div class="flex-buttons"><button type="button" id="saveKeys" class="primary">브라우저에 저장</button><button type="button" id="clearKeys">키 초기화</button><button type="button" id="checkServer">서버 연결 확인</button></div><p id="settingsStatus" role="status"></p>');
  for(const [id,label] of [['gpt','GPT · OpenAI'],['gemini','Gemini · Google'],['claude','Claude · Anthropic']]){
    const field=document.createElement('div');
    const labelEl=document.createElement('label');labelEl.textContent=label;
    const input=document.createElement('input');input.type='password';input.className='field';input.autocomplete='off';input.placeholder=sessionKeys[id]?'키 등록됨 · 변경할 때만 입력':'API 키 입력 (선택)';input.dataset.provider=id;input.maxLength=500;
    field.append(labelEl,input);$('keyFields').append(field)
  }
  $('saveKeys').onclick=()=>{
    for(const input of $('keyFields').querySelectorAll('input[data-provider]'))if(input.value.trim())sessionKeys[input.dataset.provider]=input.value.trim();
    try{window.localStorage.setItem(keyStorageName,JSON.stringify(sessionKeys));$('modal').close();toast('AI 키를 브라우저에 저장했습니다.')}catch{$('settingsStatus').textContent='브라우저 저장이 차단되어 현재 탭에만 적용됩니다.'}
  };
  $('clearKeys').onclick=()=>{for(const k of Object.keys(sessionKeys))sessionKeys[k]='';try{window.localStorage.removeItem(keyStorageName);$('modal').close();toast('브라우저에 저장한 AI 키를 삭제했습니다.')}catch{$('settingsStatus').textContent='저장소 삭제 실패: 브라우저 사이트 데이터를 직접 삭제해 주세요.'}};
  $('checkServer').onclick=async()=>{
    $('settingsStatus').textContent='확인 중…';
    try{
      const response=await fetch('/api/status',{cache:'no-store'});
      if(!response.ok)throw Error('상태 API 연결 실패 ('+response.status+')');
      const info=await response.json();
      $('settingsStatus').textContent='서버 API: 정상 · 서버 제공 모델 키: '+Object.entries(info.providers||{}).map(([n,ok])=>n+' '+(ok?'등록됨':'미등록')).join(' / ')+' · 로그인: '+(user()?'접속됨':'필요');
    }catch(e){$('settingsStatus').textContent=e.message}
  }
};

function openCloudSaveDialog(asNew=false){
  if(!isCloudReady())return toast('Firebase 연결을 확인해 주세요.')
  if(!user())return loginDialog()
  const currentName=fileName()
  openModal('<h2>클라우드 문서 저장</h2><p>사용할 문서 제목을 입력하세요. DOCX/HWPX는 Storage에, 본문·표 데이터는 Firestore에 저장합니다.</p><label for="cloudDocumentName">문서 제목</label><input id="cloudDocumentName" class="field" maxlength="100" autocomplete="off"><div class="cloud-save-options"><label><input type="radio" name="saveMode" value="update"> 현재 문서 저장 (새 버전)</label><label><input type="radio" name="saveMode" value="new"> 다른 이름으로 새 문서 저장</label></div><p id="saveDialogMessage" role="status"></p><button type="button" class="primary" id="confirmCloudSave">저장하기</button>')
  const title=$('cloudDocumentName')
  title.value=currentName
  const options=Array.from(document.querySelectorAll('input[name="saveMode"]'))
  if(!cloudId){
    options.find(el=>el.value==='update').disabled=true
    options.find(el=>el.value==='new').checked=true
  }else options.find(el=>el.value===(asNew?'new':'update')).checked=true
  $('confirmCloudSave').onclick=async()=>{
    const nextTitle=title.value.trim()
    if(!nextTitle)return $('saveDialogMessage').textContent='문서 제목을 입력해 주세요.'
    if(nextTitle.length>100)return $('saveDialogMessage').textContent='문서 제목을 100자 이하로 입력해 주세요.'
    const mode=options.find(el=>el.checked)?.value||'new'
    await saveCurrentCloud({asNew:mode==='new',title:nextTitle})
  }
  title.focus();title.select()
}
async function saveCurrentCloud({asNew=false,title=null}={}) {
  if(!isCloudReady())return toast('Firebase 설정을 확인해 주세요.')
  if(!user())return loginDialog()
  if(cloudSaveRunning)return
  const actualTitle=(title||fileName()).trim()
  if(!actualTitle)return toast('문서 제목을 입력해 주세요.')
  cloudSaveRunning=true
  const button=$('cloudSave')
  button.disabled=true
  const previousId=cloudId
  const oldTitle=$('filename').value
  const message=$('saveDialogMessage')
  if(message)message.textContent='문서와 표 데이터를 저장하고 있습니다…'
  try{
    setStatus('DOCX 표 검증 및 클라우드 파일 저장 중…')
    const data=extractDocumentData(paper)
    const blob=await blobForSave()
    const ext=state?.type||newDocumentKind
    // New title -> new document ID; previous version stays intact.
    const result=await saveCloud(safeFilename(actualTitle,ext),blob,ext,asNew?null:cloudId,data)
    cloudId=result.id
    $('filename').value=actualTitle
    dirty=false
    setStatus('Storage + Firestore 저장 완료 · '+actualTitle+' · 버전 '+result.revisionNumber)
    if($('modal').open)$('modal').close()
    toast('"'+actualTitle+'" 저장 완료 (버전 '+result.revisionNumber+')')
  }catch(err){
    cloudId=previousId
    $('filename').value=oldTitle
    setStatus('클라우드 저장 실패 · 기존 문서 유지됨')
    if(message)message.textContent='저장 실패: '+err.message
    toast('저장되지 않았습니다: '+err.message)
  }finally{
    cloudSaveRunning=false
    button.disabled=false
  }
}
$('cloudSave').onclick=()=>openCloudSaveDialog(false)
if($('cloudSaveAs'))$('cloudSaveAs').onclick=()=>openCloudSaveDialog(true)

function dateText(value){
  if(!value)return '날짜 미상'
  const d=value.toDate?.()||new Date(value.seconds?value.seconds*1000:value)
  return Number.isNaN(d.getTime())?'날짜 미상':d.toLocaleString('ko-KR')
}
let documentPage=1
function renderDocumentRows(rows){
  const list=$('documentsList')
  if(!list)return
  list.replaceChildren()
  const pager=$('documentsPages');if(pager)pager.replaceChildren()
  if(!rows.length){list.textContent='해당하는 문서가 없습니다.';return}
  const total=Math.ceil(rows.length/10);documentPage=Math.min(documentPage,total)
  if(pager){const previous=document.createElement('button'),next=document.createElement('button'),label=document.createElement('span');previous.textContent='이전';next.textContent='다음';label.textContent=documentPage+' / '+total+' · '+rows.length+'개';previous.disabled=documentPage<=1;next.disabled=documentPage>=total;previous.onclick=()=>{documentPage--;renderDocumentRows(rows)};next.onclick=()=>{documentPage++;renderDocumentRows(rows)};pager.append(previous,label,next)}
  for(const row of rows.slice((documentPage-1)*10,documentPage*10)){
    const item=document.createElement('div');item.className='cloud-document'
    const caption=document.createElement('div');caption.className='cloud-document-info'
    const title=document.createElement('strong');title.textContent=row.name||'이름 없는 문서'
    const info=document.createElement('small')
    info.textContent=(row.kind||'DOCX').toUpperCase()+' · '+(row.charCount||0)+'자 · '+(row.tableCount||0)+'개 표 · '+dateText(row.updatedAt)
    const preview=document.createElement('small')
    preview.textContent=(row.textPreview||'').replace(/\s+/g,' ').slice(0,90)
    caption.append(title,info,preview)
    const controls=document.createElement('div');controls.className='cloud-document-actions'
    const open=document.createElement('button');open.textContent='열기'
    open.onclick=async()=>{
      if(dirty&&!confirm('저장하지 않은 문서 수정 내용을 버리고 다른 문서를 열까요?'))return
      open.disabled=true
      try{
        const f=await loadCloud(row)
        await loadFile(f)
        cloudId=row.id
        $('modal').close()
        toast('저장 문서를 열었습니다.')
      }catch(err){toast('문서를 열지 못했습니다: '+err.message)}
      finally{open.disabled=false}
    }
    const versions=document.createElement('button');versions.textContent='버전'
    versions.onclick=()=>showVersions(row)
    const reference=document.createElement('button')
    reference.textContent=referenceDocuments.includes(row.id)?'AI 참고 해제':'AI 참고'
    reference.onclick=async()=>{
      if(referenceDocuments.includes(row.id)){
        referenceDocuments=referenceDocuments.filter(id=>id!==row.id)
        referenceSnapshot=referenceSnapshot.filter(x=>x.id!==row.id)
        toast('AI 참고 문서에서 제외했습니다.')
      }else{
        if(referenceDocuments.length>=3)return toast('AI 참고 문서는 최대 3개까지 선택할 수 있습니다.')
        reference.disabled=true
        try{
          const text=await readCloudIndexed(row)
          if(!text)return toast('선택한 문서에는 검색 가능한 본문 데이터가 없습니다.')
          referenceDocuments.push(row.id)
          referenceSnapshot.push({id:row.id,name:row.name,text})
          toast('이 문서를 AI 참고 자료에 추가했습니다.')
        }catch(err){toast(err.message)}
        finally{reference.disabled=false}
      }
      reference.textContent=referenceDocuments.includes(row.id)?'AI 참고 해제':'AI 참고'
      const indicator=$('referenceCount')
      if(indicator)indicator.textContent='AI 참고 문서 '+referenceDocuments.length+'개 선택됨'
    }
    controls.append(open,versions,reference)
    item.append(caption,controls)
    list.append(item)
  }
}
let cloudRows=[]
async function showCloudDocuments(){
  if(!isCloudReady())return toast('Firebase 연결 후 내 문서를 사용할 수 있습니다.')
  if(!user())return loginDialog()
  openModal('<h2>내 문서 검색·재활용</h2><p>Firestore에 저장된 본문 일부와 제목으로 검색하고, 이전 파일 버전을 선택하거나 AI 참고 문서로 지정할 수 있습니다.</p><input id="documentSearch" class="field" type="search" placeholder="제목·문서 내용 검색" aria-label="문서 검색"><p id="referenceCount">AI 참고 문서 '+referenceDocuments.length+'개 선택됨</p><div id="documentsList">목록을 조회하고 있습니다…</div><div id="documentsPages" class="pagination"></div>')
  $('modal').classList.add('wide-modal');documentPage=1
  try{
    cloudRows=await listCloud()
    if(!$('documentSearch'))return
    if(cloudRows.length>=1000){const p=document.createElement('p');p.textContent='최근 정렬 전 최대 1,000개의 문서를 불러왔습니다.';$('documentsPages').before(p)}
    const search=()=>{
      const term=$('documentSearch').value.trim().toLocaleLowerCase()
      renderDocumentRows(cloudRows.filter(r=>!term||(r.name||'').toLocaleLowerCase().includes(term)||(r.textPreview||'').toLocaleLowerCase().includes(term)))
    }
    $('documentSearch').addEventListener('input',()=>{documentPage=1;search()})
    search()
  }catch(err){
    if($('documentsList'))$('documentsList').textContent='문서 조회 실패: '+err.message
  }
}
$('myDocuments').onclick=showCloudDocuments
async function showVersions(row){
  openModal('<h2>문서 버전 복원</h2><p>선택한 버전을 편집기로 가져옵니다. 복원 후 클라우드 저장을 누르면 새 버전이 만들어집니다. 기존 파일은 삭제되지 않습니다.</p><div id="versionList">버전 조회 중…</div>')
  try{
    let versions=await listRevisions(row.id)
    if(!versions.length)versions=[{id:'legacy',path:row.path,name:row.name,revisionNumber:row.revisionNumber||1,savedAt:row.updatedAt}]
    if(!$('versionList'))return
    const list=$('versionList');list.replaceChildren()
    for(const version of versions){
      const button=document.createElement('button')
      button.className='field'
      button.textContent='버전 '+(version.revisionNumber||'?')+' · '+dateText(version.savedAt)+' · '+(version.name||row.name)
      button.onclick=async()=>{
        if(dirty&&!confirm('저장되지 않은 현재 작업을 버리고 이 버전을 복원할까요?'))return
        button.disabled=true
        try{
          const f=await loadCloud({...version,name:version.name||row.name})
          await loadFile(f)
          cloudId=row.id
          $('modal').close()
          toast('이전 버전을 불러왔습니다. 저장하면 새 버전이 됩니다.')
        }catch(err){toast('복원 실패: '+err.message)}
        finally{button.disabled=false}
      }
      list.append(button)
    }
  }catch(err){if($('versionList'))$('versionList').textContent='버전 조회 실패: '+err.message}
}
function setAIPanel(hidden){document.body.classList.toggle('ai-hidden',hidden);$('showAI').setAttribute('aria-expanded',String(!hidden));try{localStorage.setItem('milosoft-ai-hidden',hidden?'1':'0')}catch{}}
$('toggleAI').onclick=()=>setAIPanel(true)
$('showAI').onclick=()=>setAIPanel(false)
try{setAIPanel(localStorage.getItem('milosoft-ai-hidden')===null?window.matchMedia('(max-width:680px)').matches:localStorage.getItem('milosoft-ai-hidden')==='1');const width=Number(localStorage.getItem('milosoft-ai-width'));if(width>=25&&width<=55)$('mainLayout').style.setProperty('--ai-panel-width',width+'%')}catch{}
const splitter=$('aiSplitter');let resizingAI=false
splitter.addEventListener('pointerdown',e=>{if(e.button!==0)return;resizingAI=true;splitter.setPointerCapture(e.pointerId);e.preventDefault()})
splitter.addEventListener('pointermove',e=>{if(!resizingAI)return;const bounds=$('mainLayout').getBoundingClientRect(),width=Math.max(25,Math.min(55,(e.clientX-bounds.left)/bounds.width*100));$('mainLayout').style.setProperty('--ai-panel-width',width+'%')})
splitter.addEventListener('pointerup',()=>{if(!resizingAI)return;resizingAI=false;try{localStorage.setItem('milosoft-ai-width',parseFloat($('mainLayout').style.getPropertyValue('--ai-panel-width')))}catch{}})

window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
const config={
  apiKey:import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId:import.meta.env.VITE_FIREBASE_APP_ID,
  messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  storageBucket:import.meta.env.VITE_FIREBASE_STORAGE_BUCKET
}
initCloud(config,u=>{
  if((u?.uid||null)!==chatOwner){chatOwner=u?.uid||null;newChatScreen()}
  updateChatStatus();if(u)void flushChats()
  $('authButton').textContent=u?.email||'로그인'
  if(!u){referenceDocuments=[];referenceSnapshot=[];cloudId=null}
  $('aiStatus').textContent=u?'연결 상태 확인':'로그인 후 AI 사용'
  window.dispatchEvent(new CustomEvent('milosoft:home-auth',{detail:{signedIn:!!u}}))
  if(u)window.dispatchEvent(new CustomEvent('milosoft:auth-ready'))
  void restoreRememberedTemplate()
}).then(connected=>{if(!connected)$('aiStatus').textContent='AI·Firebase 설정 전'}).catch(e=>{console.warn('Firebase configuration unavailable',e.message);$('aiStatus').textContent='연결 설정 오류'})
restoreDraft()
resetEditHistory()

function documentInspection(){
 const result=inspectDocument(paper)
 openModal('<h2>문서 검사</h2><p>빈 항목과 금액·날짜·서명란을 점검합니다. 결과는 검토 안내이며 사실 여부나 법적 유효성을 판단하지 않습니다.</p><div id="inspectionResults"></div>')
 const box=$('inspectionResults'),summary=document.createElement('p');summary.textContent='문서 '+result.length+'자 · 표 '+result.tables+'개 · 확인 '+result.issues.length+'곳';box.append(summary)
 if(!result.issues.length){const p=document.createElement('p');p.textContent='기본 검사에서 발견된 항목이 없습니다.';box.append(p)}
 for(const issue of result.issues.slice(0,100)){const p=document.createElement('p');p.textContent='['+issue.kind+'] '+issue.location+' — '+issue.detail;box.append(p)}
}
async function compareHistory(){
 openModal('<h2>문서 비교</h2><p>기존 계약서 파일 또는 저장된 버전과 현재 문서의 텍스트를 비교합니다. 서식·이미지·법적 의미는 비교하지 않습니다.</p><label>기존 파일 선택 <input id="compareFile" type="file" accept=".docx,.hwpx,.txt"></label><div id="compareVersions"></div><div id="historyCompare" class="compare-diff"></div>')
 $('modal').classList.add('wide-modal')
 const result=$('historyCompare')
 const show=text=>{const diff=compareDocumentText(text,paper.innerText);result.replaceChildren();const summary=document.createElement('p');summary.textContent='변경 '+diff.changes.length+'개'+(diff.truncated?' · 일부만 표시':'');result.append(summary)
  for(const item of diff.changes){const row=document.createElement('div');row.className=item.kind==='추가'?'added':'removed';row.textContent=(item.kind==='추가'?'+ ':'− ')+item.text;result.append(row)}
  if(!diff.changes.length)result.textContent='비교한 텍스트에 차이가 없습니다.'}
 $('compareFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;result.textContent='비교 문서 읽는 중…';try{let text;if(/\.txt$/i.test(file.name))text=await file.text();else{const parsed=await openPackage(file),container=document.createElement('div');container.innerHTML=parsed.html;document.body.append(container);text=container.innerText;container.remove()}show(text)}catch(err){result.textContent='비교 실패: '+err.message}}
 if(cloudId&&user())try{const versions=await listRevisions(cloudId),host=$('compareVersions');if(!host)return;const select=document.createElement('select');select.className='field';for(const v of versions){const o=document.createElement('option');o.value=v.id;o.textContent='버전 '+v.revisionNumber+' · '+dateText(v.savedAt);select.append(o)}const button=document.createElement('button');button.textContent='선택 버전과 비교';button.disabled=!versions.length;button.onclick=async()=>{try{show(await readCloudIndexed({id:cloudId,revisionId:select.value,textPreview:''}))}catch(e){result.textContent='비교 실패: '+e.message}};host.append(select,button)}catch(e){result.textContent='버전 조회 실패: '+e.message}
}
async function searchReferences(){
 if(!user())return loginDialog()
 openModal('<h2>AI 참고 문서 검색</h2><p>내 문서에서 관련 내용을 찾고, AI 참고 자료로 선택할 수 있습니다.</p><input id="ragSearch" class="field" placeholder="예: 업무보고 회의록 비용 정산"><div id="ragResults">검색어를 입력하고 검색해 주세요.</div><button type="button" id="ragSearchButton">문서 검색</button>')
 $('ragSearchButton').onclick=async()=>{
  const query=$('ragSearch').value.trim().toLocaleLowerCase()
  if(!query)return toast('검색어를 입력해 주세요.')
  const result=$('ragResults');result.textContent='내 문서 검색 중…'
  try{
    const rows=await listCloud()
    const terms=query.split(/\s+/).filter(x=>x.length>1).slice(0,8)
    const ranked=rows.map(row=>{
      const text=((row.name||'')+' '+(row.textPreview||'')).toLocaleLowerCase()
      const score=terms.reduce((sum,t)=>sum+(row.name||'').toLocaleLowerCase().includes(t)*3+Number(text.includes(t)),0)
      return {row,score}
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,12)
    result.replaceChildren()
    if(!ranked.length){result.textContent='검색 결과가 없습니다.';return}
    for(const {row,score} of ranked){
      const line=document.createElement('div');line.className='cloud-document'
      const description=document.createElement('div');description.className='cloud-document-info'
      const title=document.createElement('strong');title.textContent=row.name
      const preview=document.createElement('small');preview.textContent=(row.textPreview||'').slice(0,160)
      description.append(title,preview)
      const select=document.createElement('button');select.textContent='AI 참고 추가'
      select.onclick=async()=>{
        if(referenceDocuments.includes(row.id))return toast('이미 선택한 참고 문서입니다.')
        if(referenceDocuments.length>=3)return toast('최대 3개의 참고 문서를 선택할 수 있습니다.')
        select.disabled=true
        try{
          const text=await readCloudIndexed(row)
          if(!text)return toast('저장된 본문을 찾지 못했습니다.')
          referenceDocuments.push(row.id);referenceSnapshot.push({id:row.id,name:row.name,text})
          select.textContent='선택됨'
          toast('AI 참고 자료로 선택했습니다.')
        }catch(e){toast(e.message)}finally{select.disabled=false}
      }
      line.append(description,select);result.append(line)
    }
  }catch(e){result.textContent='검색 실패: '+e.message}
 }
}
installRibbon({paper,isImported:()=>Boolean(state),markDirty,toast,getCell,inspect:documentInspection,compare:compareHistory,searchAI:searchReferences})
const convertToDocxCopy=(kind)=>{
  if(!state)return true
  const name=String($('filename').value||'제목 없는 문서')
  if(!confirm('이 기능은 가져온 HWPX/DOCX의 원본 편집을 지원하지 않습니다. 현재 보이는 내용을 새 DOCX 편집 사본으로 변환할까요? 복잡한 표·누름틀·원본 스타일은 달라질 수 있습니다. 원본 파일은 변경되지 않습니다.'))return false
  state=null;newDocumentKind='docx';cloudId=null
  $('filename').value=name+'-편집사본'
  // Existing DOM is intentionally retained, but all source bindings become
  // irrelevant because the new DOCX exporter uses the rendered DOM.
  paper.removeAttribute('data-imported')
  updateMode();markDirty()
  toast('DOCX 편집 사본으로 전환했습니다. 파일을 별도 이름으로 저장해 주세요.')
  return true
}
const mediaTools=installMediaTools({paper,isImported:()=>Boolean(state),convertToDocxCopy,markDirty,toast})
installMiloSuite({
 paper,toast,markDirty,openModal,convertToDocxCopy,savePersonalPrompt,listPersonalPrompts,readNotices,readNoticeRefreshTime,saveSharedNotice,recordNoticeRefresh,
 getUser:user,getToken:token,getModel:()=>selectedModel,getModelId:currentModelId,
 getProviderKey:()=>sessionKeys[selectedModel]||'',
 setFilename:name=>{$('filename').value=name},
 setPrompt:value=>{$('aiPrompt').value=value;$('aiPrompt').focus()},
 fileName
})

window.addEventListener('milosoft:media-action',e=>mediaTools.open(e.detail?.kind))

// Compact AI workspace shortcuts. All generation actions use existing login,
// provider key controls, AI review, and explicit approval before document edits.
const quickPanel=document.createElement('section')
quickPanel.className='ai-quick-actions'
quickPanel.setAttribute('aria-label','AI 문서 작업 바로가기')
const label=document.createElement('div');label.className='overline';label.textContent='AI 문서 도구'
quickPanel.append(label)
for(const [caption,message,local] of [
 ['문서 요약','현재 문서에서 중요한 내용을 다섯 문장 이내로 요약해 줘.',false],
 ['맞춤법·교정','현재 문서의 맞춤법과 어색한 표현을 검토하고 수정안을 제시해 줘. 문서는 수정하지 마.',false],
 ['표 자동입력','표에서 비어 있는 제목, 작성자, 작성일 등 항목을 사용자가 제공한 정보만으로 채워 줘. 알 수 없는 값은 빈칸으로 둬.',false],
 ['기존 문서 검색','',true],
 ['양식 오류 검사','',true]
]){
 const button=document.createElement('button')
 button.type='button';button.textContent=caption
 button.onclick=()=>{
  if(local){if(caption==='기존 문서 검색')searchReferences();else documentInspection();return}
  $('aiPrompt').value=message
  $('aiPrompt').focus()
  toast('AI 요청을 입력했습니다. 내용을 확인한 뒤 작성 요청을 눌러 주세요.')
 }
 quickPanel.append(button)
}
const modelRow=document.querySelector('.models')
modelRow?.after(quickPanel)
const fillControls=document.createElement('div')
fillControls.className='ai-fill-mode'
fillControls.innerHTML='<label for="aiFillMode">양식 자동완성</label><select id="aiFillMode" aria-label="양식 자동완성 모드">'+
  '<option value="sample">전체 자동완성 · 예시값 사용</option>'+
  '<option value="strict">실제 정보 우선 · 미확인 항목 비움</option></select>'+
  '<small>예시값은 미리보기에서 확인하고 실제 정보로 수정해 주세요.</small>'
document.querySelector('.models')?.after(fillControls)
$('aiFillMode').value=fillMode
$('aiFillMode').onchange=()=>{
  fillMode=$('aiFillMode').value==='strict'?'strict':'sample'
  toast(fillMode==='sample'?'전체 자동완성: 부족한 정보에 예시값을 제안합니다.':captureProfessionalTemplate(paper)?'실제 정보 우선: 미확인 값은 미확정 상태로 표시합니다.':'실제 정보 우선: 확인되지 않은 항목을 비워 둡니다.')
}

function templateStatus(message){
 const status=document.getElementById('templateMemoryStatus')
 if(status)status.textContent=message
}
async function restoreRememberedTemplate(){
 const sequence=++templateLookupSequence
 let descriptor
 try{descriptor=describeTemplate(paper,{title:fileName()})}
 catch{activeRememberedTemplate=null;templateStatus('양식 없음');return}
 const uid=user()?.uid||'guest'
 let found=loadTemplateLocal(uid,descriptor.id)
 if(!found && user() && isCloudReady()){
   try{found=await readTemplateMemory(descriptor.id)}
   catch{templateStatus('서버 양식 규칙 미게시 · 브라우저에서만 검색 가능')}
 }
 if(sequence!==templateLookupSequence)return
 if(found && verifyTemplate(found,paper)){
   activeRememberedTemplate=found
   saveTemplateLocal(uid,found)
   templateStatus('기억된 양식: '+(found.title||'양식')+' · '+found.tableCount+'개 표')
 }else{
   activeRememberedTemplate=null
   templateStatus('새 양식 · 기억하기 가능')
 }
}
async function rememberCurrentTemplate(){
 let record
 try{record=describeTemplate(paper,{title:fileName()})}
 catch(error){toast(error.message);return}
 const uid=user()?.uid||'guest'
 try{saveTemplateLocal(uid,record)}catch(error){toast(error.message);return}
 activeRememberedTemplate=record
 templateStatus('브라우저 저장됨 · 서버 동기화 확인 중')
 if(user()&&isCloudReady()){
   try{
     await saveTemplateMemory(record)
     templateStatus('양식 기억 완료 · Firestore 동기화됨')
   }catch(error){
     templateStatus('브라우저에만 저장됨 · Firestore 규칙 게시 필요')
     toast('양식은 현재 브라우저에 저장됐습니다. 별도 Firestore 보안 규칙을 게시해야 다른 기기에서도 동기화됩니다.')
   }
 }else{
   templateStatus('브라우저에만 저장됨 · 로그인하면 서버 동기화 가능')
 }
}
function renderDesignReview(response,source='AI'){
 const analysis=analyzeDocumentDesign(paper)
 const verified=validateDesignPlan(paper,response)
 const preview=designPreview(paper,verified)
 openModal('<h2>문서 디자인 수정안</h2><p>텍스트와 표 병합은 변경하지 않고 제목·문단·표의 서식만 정리합니다. 원본 DOCX/HWPX를 열었다면 새 DOCX 편집 사본으로 전환해야 합니다.</p><label for="designPreset">디자인 스타일</label><select id="designPreset" class="field"></select><div id="designSummary"></div><button type="button" class="primary" id="designApply">디자인 적용</button>')
 const select=$('designPreset')
 for(const [id,preset] of Object.entries(DESIGN_PRESETS)){
   const option=document.createElement('option');option.value=id;option.textContent=preset.label;select.append(option)
 }
 select.value=verified.preset
 const summary=$('designSummary')
 const p=document.createElement('p')
 p.textContent=source+' 분석 · '+analysis.blocks+'개 문단 · '+preview.tableCount+'개 표 · 번호 포함 긴 셀 '+preview.numberedCells+'개. 적용 전후에는 문서 텍스트를 수정하지 않습니다.'
 summary.append(p)
 for(const [kind,label] of [['title','제목'],['section','소제목'],['body','본문'],['list','목록']]){
   const row=document.createElement('p')
   row.textContent=label+' '+(preview.roles[kind]||0)+'개'
   summary.append(row)
 }
 $('designApply').onclick=()=>{
   if(state && !convertToDocxCopy('design'))return
   const count=applyDocumentDesign(paper,{...verified,preset:select.value})
   markDirty();refreshDocumentMap()
   $('modal').close()
   toast('디자인 정리 완료 · 문단 '+count.blocks+'개, 표 '+count.tables+'개. DOCX 저장 후 확인해 주세요.')
 }
}
async function suggestDocumentDesign(){
 const analysis=analyzeDocumentDesign(paper)
 if(!analysis.blocks&&!analysis.tables)return toast('디자인을 적용할 문서가 없습니다.')
 const fallback={preset:'modern',roles:analysis.roles}
 const access=await token()
 if(!access){
   renderDesignReview(fallback,'규칙 기반')
   return
 }
 templateStatus('AI 디자인 분석 중…')
 try{
   const response=await fetch('/api/ai',{method:'POST',headers:{
     'Content-Type':'application/json',Authorization:'Bearer '+access
   },body:JSON.stringify({model:selectedModel,modelId:currentModelId(),mode:'design',
     prompt:'문서를 읽고 제목·소제목·본문의 적합한 서식 역할을 구분하고 하나의 스타일을 추천해 줘.',
     documentText:JSON.stringify({blocks:analysis.roles.slice(0,120),tables:analysis.tables}),
     providerKey:sessionKeys[selectedModel]||''})})
   const data=await response.json()
   if(!response.ok)throw new Error(data.error||'AI 호출 실패')
   renderDesignReview(data.design||fallback,'AI')
 }catch(error){
   toast('AI 디자인 분석 오류 · 규칙 기반 디자인안을 사용합니다.')
   renderDesignReview(fallback,'규칙 기반')
 }
}
const designTools=document.createElement('div')
designTools.className='document-design-tools'
designTools.setAttribute('aria-label','AI 디자인 및 양식 기억')
const designButton=document.createElement('button')
designButton.type='button';designButton.textContent='AI 문서 디자인';designButton.onclick=suggestDocumentDesign
const rememberButton=document.createElement('button')
rememberButton.type='button';rememberButton.textContent='양식 기억';rememberButton.onclick=rememberCurrentTemplate
const statusLabel=document.createElement('span')
statusLabel.id='templateMemoryStatus';statusLabel.textContent='양식 인식 준비'
designTools.append(designButton,rememberButton,statusLabel)
document.querySelector('.milosoft-ribbon')?.append(designTools)
void restoreRememberedTemplate()

const coordinateBar=document.createElement('div')
coordinateBar.className='coordinate-toolbar'
coordinateBar.innerHTML='<button type="button" id="coordinateToggle" aria-pressed="false">표 좌표 보기</button>'+
  '<button type="button" id="blankToggle" aria-pressed="false">AI 입력칸 표시</button>'+
  '<span id="coordinateInfo" aria-live="polite"></span>'
document.querySelector('.milosoft-ribbon')?.append(coordinateBar)
$('coordinateToggle').onclick=()=>{
  showCoordinates=!showCoordinates
  $('coordinateToggle').setAttribute('aria-pressed',String(showCoordinates))
  $('coordinateToggle').classList.toggle('selected',showCoordinates)
  refreshDocumentMap()
}
$('blankToggle').onclick=()=>{
  showBlankTargets=!showBlankTargets
  $('blankToggle').setAttribute('aria-pressed',String(showBlankTargets))
  $('blankToggle').classList.toggle('selected',showBlankTargets)
  refreshDocumentMap()
}
refreshDocumentMap()



 installProTools({paper,getKind:()=>state?.type||newDocumentKind,getBlob:blobForSave,getState:()=>state,markDirty,filename:fileName,toast,openModal,download,
  applyNative:async(blob)=>{const id=cloudId,name=fileName();const previousState=state;if(!await loadFile(new File([blob],safeFilename(name,'hwpx'),{type:'application/hwp+zip'})))throw Error('편집 결과를 열지 못했습니다.');if(previousState)cloudId=id;dirty=true;setStatus('전문 편집 결과 적용 · 저장 필요')},
  openAI:prompt=>{setAIPanel(false);$('aiPrompt').value=prompt;$('aiPrompt').focus()},
  inspect:()=>{const review=inspectDocument(paper);openModal('<h2>문서 검사</h2><pre id="proReview" class="pro-result"></pre>');$('proReview').textContent=review.issues.length?review.issues.map(x=>x.location+' · '+x.detail).join('\n'):'필수 항목 검토 결과: 감지된 문제 없음. 실제 제출 전 확인하세요.'},compare:compareHistory})
 // Landing page deep links reuse the original editor and authenticated document list.
 const homeParams=new URLSearchParams(location.search),homeAction=homeParams.get('action'),recentId=homeParams.get('id')
 function consumeHomeAction(){history.replaceState(null,'',location.pathname)}
 function openHomeAction(){
  if(homeAction==='word'||homeAction==='hangul'){
   if(restoredLocalDraft&&!confirm('이 브라우저에 임시 문서가 있습니다. 새 문서로 바꿀까요? 취소하면 기존 문서를 유지합니다.')){consumeHomeAction();return}
   $('newDocument').click();newDocumentKind=homeAction==='hangul'?'hwpx':'docx';paper.innerHTML='<h1>새 문서</h1><p><br></p>';resetEditHistory();updateMode();markDirty();dirty=false;setStatus(newDocumentKind.toUpperCase()+' 새 문서 준비 완료');consumeHomeAction();return
  }
  if(homeAction==='open'){openModal('<h2>기존 파일 열기</h2><p>DOCX·HWP·HWPX·TXT 파일을 선택하세요. HWP는 안전 검증 후 HWPX 작업 사본으로 열립니다.</p><button type="button" class="primary" id="homeChooseFile">파일 선택</button>');$('homeChooseFile').onclick=()=>{$('modal').close();$('fileInput').click()};consumeHomeAction();return}
  if(homeAction==='templates'){$('templates').click();consumeHomeAction();return}
  if(['pdf','skills'].includes(homeAction)){window.dispatchEvent(new CustomEvent('milosoft:milo-action',{detail:{action:homeAction==='pdf'?'miloPdf':'miloSkills'}}));consumeHomeAction();return}
 }
 if(['word','hangul','open','templates','pdf','skills'].includes(homeAction))openHomeAction()
 if(['login','documents','recent','notices'].includes(homeAction)){
  let completed=false,askedLogin=false
  const authenticatedAction=async()=>{
   if(completed)return
   if(homeAction==='login'){completed=true;consumeHomeAction();if(!user())loginDialog();else loginDialog();return}
   if(!user()){if(!askedLogin){askedLogin=true;loginDialog()}return}
   completed=true;consumeHomeAction()
   if(homeAction==='documents'){if($('modal').open)$('modal').close();await showCloudDocuments();return}
   if(homeAction==='notices'){if($('modal').open)$('modal').close();window.dispatchEvent(new CustomEvent('milosoft:milo-action',{detail:{action:'miloNotices'}}));return}
   if(!recentId){await showCloudDocuments();return}
   if(restoredLocalDraft&&!confirm('임시 문서 대신 선택한 저장 문서를 열까요?'))return
   try{const rows=await listCloud(),row=rows.find(r=>r.id===recentId);if(!row)throw Error('해당 문서를 찾을 수 없습니다.');const f=await loadCloud(row);await loadFile(f);if(!state)throw Error('문서 형식을 확인해 주세요.');cloudId=row.id;if($('modal').open)$('modal').close()}catch(e){toast('문서를 열지 못했습니다: '+e.message)}
  }
  window.addEventListener('milosoft:home-auth',()=>{if(!askedLogin)void authenticatedAction()})
  window.addEventListener('milosoft:home-login-finished',()=>{void authenticatedAction()})
  if(user())void authenticatedAction()
  // If Firebase is not configured, show the existing connection explanation.
  setTimeout(()=>{if(!isCloudReady()&&!completed){completed=true;consumeHomeAction();loginDialog()}},2500)
 }
