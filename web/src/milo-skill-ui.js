import {SKILL_CATEGORIES,skillCatalog,chooseSkill,parseSkillMarkdown,cleanRecord,collectGuidance,skillPayload} from './milo-skills.js'
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b}
export function installSkills({paper,openModal,toast,getUser,listRecords,saveRecord,deleteRecord}){
 const prompt=document.getElementById('aiPrompt'),form=document.getElementById('aiForm'),host=el('div','','skill-composer'),chip=el('div','','skill-chip'),menu=el('div','','skill-menu');menu.hidden=true
 const pick=btn('AI 스킬',()=>open());host.append(pick,chip,menu);form.insertBefore(host,prompt)
 let records=[],explicit='',owner=null,loading=null,loaded=false
 function catalog(){return skillCatalog(records)}
 function refresh(){const s=catalog().find(x=>x.id===explicit&&x.enabled);if(!s)explicit='';chip.replaceChildren();if(s){chip.append(el('span','적용: '+s.title),btn('×',()=>{explicit='';refresh()}))}else chip.append(el('span','자동 선택 · /로 호출'))}
 function reset(){explicit='';refresh()}
 async function load(){
  const uid=getUser()?.uid||null
  if(owner!==uid){owner=uid;records=[];explicit='';loading=null;loaded=false;refresh()}
  if(!uid||loaded)return
  if(loading)return loading
  const pending=listRecords().then(r=>{if(owner===uid){records=r.map(cleanRecord).filter(Boolean);loaded=true;refresh()}}).catch(()=>{if(owner===uid)toast('내 스킬 조회 실패 · 기본 스킬만 표시합니다.')}).finally(()=>{if(loading===pending)loading=null});loading=pending;return pending
 }
 async function store(s){
  if(!getUser())throw Error('스킬 저장은 로그인 후 가능합니다.')
  const uid=getUser().uid,record=cleanRecord(s);if(!record)throw Error('스킬 제목과 지침을 확인하세요.')
  await saveRecord(record);if(getUser()?.uid!==uid)throw Error('로그인 계정이 변경되었습니다.')
  records=records.filter(x=>x.id!==record.id).concat(record);refresh()
 }
 function select(s){if(!s.enabled)return;explicit=s.id;if(/^\/[^\n]*$/.test(prompt.value.trim()))prompt.value='';menu.hidden=true;refresh();document.getElementById('modal')?.close();prompt.focus()}
 function slash(){const m=prompt.value.match(/^\/([^\n]*)$/);if(!m){menu.hidden=true;return}menu.replaceChildren();const q=m[1].trim().toLowerCase(),items=catalog().filter(s=>s.enabled&&[s.id,s.title,s.description,s.category,...(s.keywords||[])].join(' ').toLowerCase().includes(q));for(const s of items)menu.append(btn(s.title+' · '+s.id,()=>select(s)));if(!items.length)menu.append(el('small','일치하는 스킬이 없습니다.'));menu.hidden=false}
 prompt.addEventListener('input',()=>{slash();if(!menu.hidden)void load().then(()=>{if(!menu.hidden)slash()})})
 prompt.addEventListener('keydown',e=>{if(e.key==='Escape')menu.hidden=true;if(!menu.hidden&&['Enter','Tab'].includes(e.key)){const first=menu.querySelector('button');if(first){e.preventDefault();first.click()}}})
 window.addEventListener('milosoft:auth-ready',()=>{void load()})
 window.addEventListener('milosoft:milo-action',e=>{if(e.detail?.action==='miloSkills')void open()})
 async function open(){
  openModal('<h2>마일로 AI 스킬 센터</h2><p>스킬은 작성 규칙과 검토 절차를 기존 AI에 전달합니다. 켜진 스킬만 사용할 수 있습니다.</p><div id="miloSkillCenter"></div>')
  document.getElementById('modal')?.classList.add('wide-modal');const root=document.getElementById('miloSkillCenter');root.append(el('p','불러오는 중…'));await load();if(!root.isConnected)return
  const search=el('input');search.type='search';search.className='field';search.placeholder='스킬 이름·설명 검색'
  const status=el('p','','skill-status'),list=el('div','','skill-list')
  const create=btn('+ 내 스킬 등록',()=>edit(null));const importFile=el('input');importFile.type='file';importFile.accept='.md,text/markdown,text/plain';importFile.hidden=true
  const importButton=btn('SKILL.md 가져오기',()=>importFile.click())
  importFile.onchange=async()=>{try{const f=importFile.files?.[0];if(!f)return;if(f.size>30000)throw Error('30KB 이하 SKILL.md를 선택하세요.');const data=parseSkillMarkdown(await f.text());edit({...data,enabled:true,auto:false})}catch(e){status.textContent=e.message}}
  const row=el('div','','flex-buttons');row.append(create,importButton,importFile)
  const categoryBar=el('div','','skill-category-bar'),summary=el('div','','skill-summary'),pager=el('div','','skill-pager');let category='전체',page=1;const pageSize=12;
  root.replaceChildren(row,search,categoryBar,summary,status,list,pager)
  function draw(){
   const all=catalog();categoryBar.replaceChildren();for(const name of ['전체',...SKILL_CATEGORIES,'내 스킬']){const count=name==='전체'?all.length:all.filter(x=>x.category===name).length;const b=btn(name+' '+count,()=>{category=name;page=1;draw()});b.classList.toggle('active',name===category);b.setAttribute('aria-pressed',String(name===category));categoryBar.append(b)}
   list.replaceChildren();pager.replaceChildren();const q=search.value.toLowerCase().trim(),found=all.filter(x=>(category==='전체'||x.category===category)&&[x.title,x.description,x.id,x.category,...(x.keywords||[])].join(' ').toLowerCase().includes(q));const totalPages=Math.max(1,Math.ceil(found.length/pageSize));page=Math.min(page,totalPages);summary.textContent='기본 스킬 '+all.filter(x=>x.builtin).length+'개 · 내 스킬 '+all.filter(x=>!x.builtin).length+'개 · 검색 결과 '+found.length+'개';
   if(!found.length)list.append(el('p','일치하는 스킬이 없습니다.'));
   for(const s of found.slice((page-1)*pageSize,page*pageSize)){
   const card=el('article','','skill-card'),heading=el('div','','skill-card-head');heading.append(el('strong',s.title),el('small',s.category||'내 스킬'));card.append(heading,el('p',s.description||s.id));
   const toggles=el('div','','skill-controls');for(const [key,label] of [['enabled','사용'],['auto','자동 선택']]){const wrap=el('label'),check=el('input');check.type='checkbox';check.checked=s[key];check.disabled=key==='auto'&&!s.enabled;wrap.append(check,document.createTextNode(label));check.onchange=async()=>{check.disabled=true;try{await store({...s,[key]:check.checked});status.textContent='저장 완료';draw()}catch(e){status.textContent=e.message;draw()}};toggles.append(wrap)}
   const actions=el('div','','flex-buttons');const use=btn('사용하기',()=>select(s));use.disabled=!s.enabled;actions.append(use);const details=el('details'),detailTitle=el('summary','작성 지침 보기'),pre=el('p',s.body);pre.style.whiteSpace='pre-wrap';details.append(detailTitle,pre);
   if(!s.builtin){actions.append(btn('수정',()=>edit(s)),btn('삭제',async()=>{if(!confirm('이 스킬을 삭제할까요?'))return;try{await deleteRecord(s.id);records=records.filter(x=>x.id!==s.id);refresh();draw()}catch(e){status.textContent=e.message}}))}
   card.append(toggles,actions,details);list.append(card)
   }
   if(totalPages>1){const prev=btn('이전',()=>{page--;draw();list.scrollTop=0}),next=btn('다음',()=>{page++;draw();list.scrollTop=0});prev.disabled=page===1;next.disabled=page===totalPages;pager.append(prev,el('span',page+' / '+totalPages),next)}
  }
  search.oninput=()=>{page=1;draw();list.scrollTop=0};draw()
  function edit(s){
   if(!getUser())return toast('로그인 후 내 스킬을 등록해 주세요.')
   const editor=el('div','','skill-edit'),title=el('input'),desc=el('input'),body=el('textarea');title.className=desc.className=body.className='field';title.placeholder='스킬 이름';desc.placeholder='설명 및 사용 상황';body.placeholder='작성 규칙, 작업 순서, 검토 기준';title.maxLength=80;desc.maxLength=200;body.maxLength=3600;body.rows=9;title.value=s?.title||'';desc.value=s?.description||'';body.value=s?.body||''
   const save=btn('저장',async()=>{save.disabled=true;try{await store({id:s?.id||'custom-'+crypto.randomUUID(),title:title.value,description:desc.value,body:body.value,enabled:s?.enabled!==false,auto:s?.auto===true});editor.remove();category='내 스킬';page=1;search.value='';status.textContent='내 스킬 저장 완료';draw()}catch(e){status.textContent=e.message}finally{save.disabled=false}})
   editor.append(el('h3',s?.id?'스킬 수정':'내 스킬 등록'),title,desc,body,el('small','텍스트 지침만 사용합니다. 외부 스크립트·첨부 파일은 실행하지 않습니다.'),save,btn('취소',()=>editor.remove()));root.querySelector('.skill-edit')?.remove();root.insertBefore(editor,list);title.focus()
  }
 }
 refresh();void load()
 return {reset,async prepare(text){await load();const skill=chooseSkill(catalog(),text,explicit,paper.innerText||'');const guidance=skill?collectGuidance(paper,text):'';return {skill,payload:skillPayload(skill,guidance)}}}
}
