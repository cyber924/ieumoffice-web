// Versioned, document-native layouts. Shared DB records retain their IDs and fields.
import {DEFAULT_TEMPLATES} from './template-library.js'
import {extractLabeledValues,identifyFormLabel,proposeLabeledForm} from './form-autofill.js'
import {completeProfessionalFields,parseQuoteMoney,parseQuoteQuantity} from './professional-completion.js'
export const TEMPLATE_LAYOUT_VERSION=2
const f=(label,kind='narrative',hint='')=>({label,kind,hint})
const date=l=>f(l,'date'),person=l=>f(l,'personal'),num=l=>f(l,'numeric'),manual=l=>f(l,'manual')
const meta=(title,...rows)=>({type:'meta',title,rows})
const section=(title,...fields)=>({type:'section',title,fields})
const matrix=(title,headers,rows)=>({type:'matrix',title,headers,rows})
const sign=(title,...fields)=>({type:'sign',title,fields})
const layout=(title,category,color,align,purpose,blocks)=>({title,category,color,align,purpose,blocks})
const catalog=[
 layout('견적서','회계','#225576','center','공급 품목·규격·가격 조건을 정확히 구분한다. 수량과 단가는 확인된 값만 사용하고 실제 견적 조건과 세금 포함 여부를 확인하도록 한다.',[
  meta('견적 정보',[person('견적번호'),date('발행일')],[person('공급자'),person('수신처')]),
  matrix('품목별 견적',['품목 및 규격','수량','단가'],[[f('품목 및 규격','narrative','품목, 규격, 제공 범위를 구분'),num('수량'),num('단가')]]),
  meta('견적 합계',[num('합계')],[date('유효 기간')]),section('거래 조건',f('비고','narrative','납품·결제·세금 조건 중 확인된 내용, 미확정 조건 구분'))]),
 layout('계약 검토표','법률','#374151','left','계약 체결 전 검토용이다. 위험 조항, 수정 권고와 추가 확인 사항을 분리하며 법적 확정 판단을 하지 않는다.',[
  meta('계약 기본사항',[f('계약명'),person('계약 상대방')],[num('계약 금액'),date('기간')]),
  matrix('계약 검토',['검토 구분','검토 의견'],[['주요 조건 · 의무 · 위험',f('검토 의견','narrative','쟁점별 위험, 수정 제안, 확인 필요 조건을 구분')]]),
  sign('검토 담당',person('담당자'),manual('검토 확인'))]),
 layout('교육 계획서','교육','#176a59','left','학습 대상의 수준과 측정 가능한 학습 목표를 기준으로 교육 내용, 운영 방식, 평가를 연계한다.',[
  meta('과정 개요',[f('교육명'),f('대상')],[date('일정'),person('강사')]),
  section('학습 목표',f('목표','narrative','교육 후 수행할 수 있는 학습 행동')),
  matrix('교육 운영안',['교육 내용','운영 방법'],[[f('교육 내용','narrative','주제와 학습 순서'),f('운영 방법','narrative','강의, 실습, 피드백 방식')]]),
  meta('운영 자원',[num('예산')]),section('교육 효과 측정',f('평가 방법','narrative','성과 측정 기준과 평가 시점'))]),
 layout('기본 양식','기타','#444b55','center','범용 문서. 사용자가 제시한 주제에 맞춰 간결하고 명확하게 구성한다.',[
  meta('',[f('항목')]),section('',f('내용','narrative','주제에 맞는 핵심 내용과 필요한 세부 항목'))]),
 layout('비밀유지계약서','법률','#263b52','center','비밀유지계약 초안으로 당사자·목적·비밀정보·예외·기간·폐기와 의무를 조항별로 명확히 한다. 실제 계약 체결 전 검토 필요.',[
  meta('계약 당사자',[person('계약 당사자')]),
  section('제1조 목적',f('목적')),section('제2조 비밀정보',f('비밀정보 정의')),
  section('제3조 사용 및 보호',f('사용 범위'),f('비밀유지 의무')),
  section('제4조 예외',f('예외')),meta('제5조 계약 기간',[date('유효 기간')]),
  section('제6조 반환 및 폐기',f('반환 및 폐기')),sign('계약 당사자 확인',manual('서명'),manual('상대 당사자 서명'))]),
 layout('사업 완료 보고서','사업','#1d4d66','left','사업 종료 후 결과 보고. 계획 대비 성과와 증빙, 미완료 사항, 개선 및 사후관리 계획을 구분하고 실제 완료·실적을 지어내지 않는다.',[
  section('Ⅰ. 사업 개요',f('사업 개요')),
  matrix('Ⅱ. 목표 및 성과',['검토 항목','결과 및 근거'],[['목표 대비',f('사업 목표 대비 달성도','narrative','확인된 목표·달성 근거, 없으면 확인 필요')],['성과 및 산출물',f('핵심 성과 및 결과물')]]),
  section('Ⅲ. 추진 경과',f('주요 추진 일정 및 경과')),
  meta('Ⅳ. 집행 실적',[num('예산 집행 실적')]),
  section('Ⅴ. 문제점과 개선',f('사업 추진 중 발생한 문제점 및 해결 방안'),f('향후 유지보수 및 사후 관리 계획'),f('시사점 및 제언'))]),
 layout('사업 제안서','사업','#285c91','left','고객의 요구와 해결 방안을 연결하여 설득력 있는 제안서를 작성한다. 수행 범위·방법·산출물·평가 기준을 구체화하며 미확정 수치를 가정으로 표시한다.',[
  section('제안 개요',f('제안명'),f('제안 배경')),
  matrix('고객 요구 및 대응',['고객 요구사항','수행 범위'],[[f('고객 요구사항'),f('수행 범위')]]),
  section('실행 전략',f('추진 방법')),meta('제안 조건',[date('일정'),num('예산')]),
  section('도입 가치',f('기대 효과','narrative','예상 효과와 검증 기준, 근거 없는 수치 금지'))]),
 layout('사업 타당성 검토서','사업','#624a83','left','의사결정용 검토서. 가정과 사실을 구분하고 시장·경쟁·운영·재무·리스크를 분석한 뒤 조건부 판단을 제시한다.',[
  section('1. 검토 개요',f('사업 개요')),
  matrix('2. 시장과 경쟁',['검토 분야','분석'],[['시장·수요',f('시장 현황 및 수요 분석')],['경쟁 환경',f('경쟁사 분석')]]),
  section('3. 실행 가능성',f('기술 및 운영 실현 가능성')),
  section('4. 재무 타당성',f('소요 예산 및 자금 조달 계획','narrative','확정액 없이 항목과 조달 대안, 가정만 작성'),f('수익성 분석 및 손익 전망','narrative','손익 구조와 검증할 가정, 미확정 수치 명시')),
  section('5. 위험과 판단',f('예상 리스크 및 대응 전략'),f('종합 검토 의견','narrative','추진·보완·보류 조건 및 추가 검증'))]),
 layout('사업계획서','사업','#254967','left','실행 가능한 사업계획. 고객 문제, 가치제안, 시장 가설, 수익 구조, 일정과 예산의 연결을 명확히 한다.',[
  section('Ⅰ. 사업 개요',f('사업명'),f('사업 배경')),
  matrix('Ⅱ. 고객 및 시장',['목표 고객','시장 분석'],[[f('목표 고객'),f('시장 분석','narrative','확인된 시장 근거와 검증 가설 분리')]]),
  section('Ⅲ. 사업 모델',f('서비스 내용'),f('수익 모델')),
  meta('Ⅳ. 실행 계획',[date('추진 일정'),num('예산')]),section('Ⅴ. 기대 성과',f('기대 효과'))]),
 layout('신청서','행정','#414d60','center','신청자의 요청 목적과 구체적 신청 사항을 명료하게 작성한다. 연락처와 확인 서명 등은 임의 생성하지 않는다.',[
  meta('신청인 정보',[person('신청자'),person('연락처')]),
  section('신청 사항',f('신청 내용','narrative','신청 목적, 요청 사항, 필요 사유')),
  meta('신청일',[date('신청일')]),sign('확인',manual('확인란'))]),
 layout('업무 제휴 의향서','법률','#2f6667','center','협업 의사를 확인하는 비구속적 제휴 검토 초안. 역할·협력 범위·정보 보호·계약 전환 조건을 구분하고 실제 합의로 오인하지 않게 작성한다.',[
  section('제1항 제휴 목적',f('제휴 목적'),f('제휴 당사자 개요')),
  matrix('제2항 협력의 범위',['협력 내용','역할과 책임'],[[f('협력 범위 및 주요 내용'),f('상호 역할 및 책임 분담')]]),
  section('제3항 추진 계획',f('공동 추진 일정','narrative','합의 전 일정은 제안으로 표시')),
  section('제4항 협의 조건',f('정보 교환 및 기밀 유지 조항'),f('유효 기간 및 계약 전환 조건'),f('기타 협의 사항')),
  sign('의향 확인',manual('당사자 확인'),manual('상대 당사자 확인'))]),
 layout('업무보고서','행정','#315c7b','left','경영진 보고용으로 핵심 업무, 확인된 진행 상태, 다음 조치를 간결히 구분한다. 실제 수행 여부와 계획을 혼동하지 않는다.',[
  meta('보고 정보',[date('보고일'),person('부서'),person('담당자')]),
  section('1. 주요 업무',f('업무 내용')),
  matrix('2. 진행 및 후속 계획',['진행 현황','향후 계획'],[[f('진행 현황','narrative','실제 진행 여부는 제공된 사실만'),f('향후 계획','narrative','다음 조치와 검증 방법')]])]),
 layout('업무협약서','법률','#3d4d61','center','기관 간 협력협약 초안. 협약 목적, 협력 범위, 당사자 책임, 존속기간과 분쟁 처리 원칙을 조항별로 작성한다.',[
  meta('협약 당사자',[person('협약 당사자')]),
  section('제1조 협약 목적',f('협약 목적')),section('제2조 협력 분야',f('협력 분야')),
  section('제3조 역할과 책임',f('역할과 책임')),meta('제4조 협약 기간',[date('협약 기간')]),
  section('제5조 비밀유지 및 분쟁',f('비밀유지'),f('분쟁 해결')),
  sign('협약 체결',manual('서명'),manual('상대 당사자 서명'))]),
 layout('지출결의서','회계','#315e4d','center','증빙과 지출 승인 검토용 문서. 실제 금액, 지급처, 증빙 유무는 사용자 제공 정보만 입력하며 결재를 가장하지 않는다.',[
  meta('결의 정보',[date('결의일'),person('부서'),person('담당자')]),
  section('지출 사유',f('지출 목적')),
  matrix('지출 내역',['지출 항목','금액','지급처'],[[f('지출 항목'),num('금액'),person('지급처')]]),
  meta('증빙 확인',[person('증빙 자료')]),section('검토 사항',f('검토 사항')),
  sign('결재',manual('기안'),manual('검토'),manual('승인'))]),
 layout('채용 공고문','인사','#425d96','left','구직자에게 명확한 직무·자격·조건·절차를 안내한다. 불필요한 차별 조건은 배제하고 실제 근로 조건과 기간은 미확정 시 확인 필요로 표시한다.',[
  section('모집 직무',f('채용 직무'),f('담당 업무')),
  matrix('지원 요건',['필수 자격','우대 사항'],[[f('자격 요건'),f('우대 사항')]]),
  section('근무 조건',f('근무 조건','narrative','급여·고용형태·근무지는 확정 정보만, 미정 표시')),
  meta('지원 접수',[date('접수 기간'),person('문의처')]),
  section('전형 절차',f('전형 절차','narrative','단계별 평가 내용과 미확정 절차 구분'))]),
 layout('품의서','행정','#384b70','center','내부 의사결정 요청서. 품의 사유, 대안, 요청 내용과 집행 근거를 명확히 하며 기안·검토·승인은 직접 처리한다.',[
  sign('결재란',manual('기안'),manual('검토'),manual('승인')),
  meta('기안 정보',[date('작성일'),person('부서')],[person('기안자'),f('제목')]),
  meta('요청사항',[num('요청금액')]),section('품의 내용',f('품의 내용','narrative','필요성, 요청 범위, 기대 효과와 승인 요청 사항'))]),
 layout('프로젝트 진행보고서','IT','#276274','left','프로젝트 관리 관점에서 목표, 산출물, 현재 진행, 위험, 후속 일정을 분리한다. 진척률과 완료 사실은 제공된 근거만 사용한다.',[
  meta('프로젝트 정보',[f('프로젝트명'),date('보고일')],[person('담당자')]),
  section('목표 및 성과',f('목표'),f('주요 성과')),
  matrix('진행 상태 점검',['진행 현황','문제와 위험'],[[f('진행 현황'),f('문제와 위험','narrative','영향·대응·확인 필요한 위험 구분')]]),
  section('다음 단계',f('향후 일정','narrative','단계별 후속 작업과 일정 확인 사항'))]),
 layout('행사 운영계획서','행사','#79572d','left','행사 목적, 참가 대상, 운영 프로그램, 담당 역할·안전·홍보를 연결한다. 장소·시간·예산은 확인된 값만 확정한다.',[
  meta('행사 개요',[f('행사명'),f('대상')],[person('일시 및 장소')]),
  section('행사 목적',f('목적')),
  matrix('운영 프로그램',['프로그램','역할 분담'],[[f('프로그램','narrative','시간 순서와 운영 내용'),f('역할 분담','narrative','역할별 책임, 임의 실명 금지')]]),
  meta('운영 예산',[num('예산')]),
  section('현장 운영 및 홍보',f('안전 계획'),f('홍보 계획'))]),
 layout('회의록','행정','#465a63','center','결정 사항과 후속조치를 명확히 기록한다. 논의 내용·결정·책임자는 실제 회의 정보만 확정하고 미확정 항목을 구분한다.',[
  meta('회의 정보',[f('회의명'),date('회의일')],[person('참석자')]),
  section('안건',f('안건')),
  matrix('회의 결과',['결정사항','후속조치'],[[f('결정사항','narrative','제공된 결정과 검토 중인 안건을 구분'),f('후속조치','narrative','실행 항목, 담당·기한은 확인된 사실만')]])])
]
const norm=s=>String(s||'').replace(/[\s·:：]/g,'').trim()
const byTitle=new Map(catalog.map(s=>[norm(s.title),s]))
const blockFields=b=>b.type==='meta'||b.type==='matrix'?b.rows.flat().filter(v=>typeof v==='object'):b.fields
export const PROFESSIONAL_TEMPLATES=catalog.map(s=>({...s,source:DEFAULT_TEMPLATES.some(t=>t.title===s.title)?'기본':'AI',fields:[...new Set(s.blocks.flatMap(blockFields).map(x=>x.label).filter(x=>x!=='상대 당사자 서명'&&x!=='당사자 확인'&&x!=='상대 당사자 확인'&&x!=='검토 확인'&&!['기안','검토','승인'].includes(x)))]}))
const defaults=new Map(DEFAULT_TEMPLATES.map(t=>[t.title,t]))
export const PROFESSIONAL_LIBRARY=PROFESSIONAL_TEMPLATES.map(s=>({...defaults.get(s.title),title:s.title,category:s.category,source:s.source,fields:defaults.get(s.title)?.fields||s.fields}))
function definition(template){
 const spec=byTitle.get(norm(template.title))
 const included=new Set((template.fields||[]).map(norm))
 if(!spec)return layout(template.title,template.category,'#425671','center','사용자가 지정한 문서의 목적에 맞춰 전문적으로 작성하고 확인되지 않은 정보는 확정하지 않는다.',[section('문서 내용',...template.fields.map(label=>f(label,identifyFormLabel(label)?.kind||(/서명|날인|결재|승인/.test(label)?'manual':/금액|수량|비용|단가|예산/.test(label)?'numeric':/연락처|성명|주소|담당자/.test(label)?'personal':/기간|일자|날짜/.test(label)?'date':'narrative'))))])
 // Keep the DB fields authoritative: added fields appear in their own section,
 // removed fields do not silently reappear (except manual confirmation boxes).
 const blocks=spec.blocks.map(b=>{
  const keep=x=>typeof x==='string'||x.kind==='manual'||included.has(norm(x.label))
  return b.rows?{...b,rows:b.rows.map(row=>b.type==='matrix'?row.map(v=>keep(v)?v:''):row.filter(keep)).filter(row=>row.some(v=>typeof v==='object'))}:{...b,fields:b.fields.filter(keep)}
 }).filter(b=>b.rows?b.rows.length:b.fields.length)
 const used=new Set(blocks.flatMap(blockFields).map(x=>norm(x.label)))
 const extra=(template.fields||[]).filter(x=>!used.has(norm(x)))
 if(extra.length)blocks.push(section('추가 항목',...extra.map(l=>f(l,identifyFormLabel(l)?.kind||(/서명|결재|승인|날인/.test(l)?'manual':/금액|수량|단가|예산/.test(l)?'numeric':'narrative')))))
 return {...spec,blocks}
}
export function renderProfessionalTemplate(template,doc=document){
 const spec=definition(template),root=doc.createDocumentFragment()
 let ordinal=0
 const node=(tag,text='',styles={})=>{const e=doc.createElement(tag);if(text)e.textContent=text;Object.assign(e.style,styles);return e}
 const title=node('h1',template.title,{color:spec.color,textAlign:spec.align,fontSize:'26px',fontWeight:'700',margin:'0 0 22px',paddingBottom:'12px',borderBottom:'2px solid '+spec.color})
 title.dataset.templateLayout=spec.title;title.dataset.templateVersion=String(TEMPLATE_LAYOUT_VERSION);root.append(title)
 const heading=t=>{if(t)root.append(node('h2',t,{fontSize:'17px',fontWeight:'700',color:spec.color,margin:'22px 0 8px',lineHeight:'1.4'}))}
 const field=(tag,desc,sectionName,styles={})=>{
  const e=node(tag,'',styles);e.append(node('br'))
  if(desc.kind==='manual'){e.dataset.templateManual=desc.label;e.setAttribute('aria-label',desc.label);return e}
  const index=++ordinal
  Object.assign(e.dataset,{templateField:'f'+index,templateLabel:desc.label,templateKind:desc.kind,templateSection:sectionName||spec.title,templateHint:desc.hint||''})
  return e
 }
 const cell=(tag,text='',header=false)=>node(tag,text,{border:'1px solid #a0acb7',padding:'7px 8px',backgroundColor:header?'#eaf0f3':'#ffffff',fontSize:'12px',fontWeight:header?'700':'400',verticalAlign:'middle',textAlign:header?'center':'left',color:header?spec.color:'#192335'})
 const table=(widths=[])=>{const t=node('table','',{width:'100%',borderCollapse:'collapse',tableLayout:'fixed',margin:'8px 0 16px'});if(widths.length){const cg=node('colgroup');widths.forEach(w=>cg.append(node('col','',{width:w+'%'})));t.append(cg)}const b=node('tbody');t.append(b);return [t,b]}
 for(const b of spec.blocks){
  heading(b.title)
  if(b.type==='section'){
   for(const d of b.fields){
    // Legal clauses already carry a descriptive heading; keep each label visible.
    if(b.title!==d.label)root.append(node('h3',d.label,{fontSize:'13px',fontWeight:'700',color:'#29384a',margin:'12px 0 3px'}))
    root.append(field('p',d,b.title,{minHeight:'45px',margin:'4px 0 12px',fontSize:'14px',lineHeight:'1.65',whiteSpace:'pre-wrap',borderBottom:'1px solid #dce3e8'}))
   }
  }else if(b.type==='meta'){
   const max=Math.max(...b.rows.map(r=>r.length)),[t,body]=table(Array.from({length:max},()=>[36/max,64/max]).flat())
   for(const row of b.rows){const tr=node('tr','',{height:'36px'});row.forEach((d,i)=>{const th=cell('th',d.label,true),td=field('td',d,b.title,{border:'1px solid #a0acb7',padding:'8px',fontSize:'13px',height:'34px',whiteSpace:'pre-wrap'});if(i===row.length-1&&row.length<max)td.colSpan=2*(max-row.length)+1;tr.append(th,td)});body.append(tr)}root.append(t)
  }else if(b.type==='matrix'){
   const [t,body]=table(b.headers.length===3?[50,20,30]:b.headers[0]==='검토 분야'||b.headers[0]==='검토 항목'||b.headers[0]==='검토 구분'?[30,70]:[50,50]),head=node('tr');b.headers.forEach(h=>head.append(cell('th',h,true)));body.append(head)
   for(const row of b.rows){const tr=node('tr','',{height:'64px'});row.forEach((d,i)=>{const td=typeof d==='string'?cell('td',d,true):field('td',d,b.title,{border:'1px solid #a0acb7',padding:'8px',height:'64px',fontSize:'13px',whiteSpace:'pre-wrap',verticalAlign:'top'});if(i===row.length-1&&row.length<b.headers.length)td.colSpan=b.headers.length-row.length+1;tr.append(td)});body.append(tr)}root.append(t)
  }else if(b.type==='sign'){
   const [t,body]=table(b.fields.map(()=>100/b.fields.length)),head=node('tr'),row=node('tr','',{height:'54px'});b.fields.forEach(d=>{head.append(cell('th',d.label,true));row.append(field('td',d,b.title,{border:'1px solid #a0acb7',height:'54px',padding:'8px',textAlign:'center'}))});body.append(head,row);t.style.width='75%';t.style.marginLeft='auto';root.append(t)
  }
 }
 return root
}
const read=e=>String(e.innerText??e.textContent??'').trim()
export function captureProfessionalTemplate(root){
 const title=root.querySelector('h1[data-template-layout][data-template-version="2"]')
 if(!title)return null
 const spec=byTitle.get(norm(title.dataset.templateLayout))
 const fields=[],elements=new Map()
 for(const e of root.querySelectorAll('[data-template-field]')){
  const d=e.dataset,key=d.templateField
  if(!/^f\d+$/.test(key)||elements.has('t0r'+key.slice(1)+'c0')||!['narrative','personal','date','numeric'].includes(d.templateKind)||e.querySelector('table,img'))continue
  const current=read(e),cellId='t0r'+key.slice(1)+'c0'
  const t={cellId,fieldKey:key,kind:d.templateKind,label:d.templateLabel,rowLabel:d.templateLabel,columnHeader:d.templateSection,tableTitle:title.textContent,address:d.templateSection+' / '+d.templateLabel,current,editable:true,hint:d.templateHint}
  fields.push(t);elements.set(cellId,e)
 }
 // Include all signature/approval boxes in the completion count, but never send
 // them to the model or treat generated text as a signature or approval.
 for(const [i,e] of [...root.querySelectorAll('[data-template-manual]')].entries()){
  if(e.querySelector('table,img'))continue
  const label=e.dataset.templateManual,cellId='t1r'+(i+1)+'c0'
  fields.push({cellId,fieldKey:'m'+(i+1),kind:'approval',label,rowLabel:label,columnHeader:'확인·결재',tableTitle:title.textContent,address:'확인·결재 / '+label,current:read(e),editable:true})
  elements.set(cellId,e)
 }
 const targets=fields.filter(t=>!t.current)
 return {recognized:true,professional:true,title:title.textContent,purpose:spec?.purpose||'문서 목적과 항목에 맞게 전문적인 초안을 작성한다.',targets,fields,elements,totalAvailable:targets.length}
}
export function professionalPrompt(snapshot,prompt,mode='sample'){
 const hints=snapshot.targets.filter(t=>t.kind!=='approval').map(t=>t.label+' ('+t.kind+')'+(t.hint?' — '+t.hint:'')).join('\n')
 const protectedRule=mode==='strict'?'신원·금액·일정은 제공 정보에 근거한 경우만 작성한다. 미확인 정보는 확인이 필요한 사항으로 설명한다.':'확정 정보가 없는 경우에도 실무적으로 사용할 수 있는 검토용 예시를 구체적으로 제안한다. 예시 금액과 수량은 일관되게 하고 실제 신원·거래·증빙을 지어내지 않는다. 모든 예시가 사실이 아니라 가정임을 명시한다.'
 return (String(prompt).slice(0,2400)+'\n\n[선택 양식: '+snapshot.title+' / 전문 전체 자동작성 기준]\n'+snapshot.purpose+'\n각 입력 영역의 목적을 구분하고 구체적이며 실무적인 한국어 초안을 작성한다. 기존 내용과 양식 구조 및 사용자 제공 사실을 그대로 보존한다. '+protectedRule+' 모든 전달된 fieldKey에 1개 값을 반환한다. 동일 문구를 반복하지 않는다. 실제 서명·날인·승인·결재를 생성하지 않는다. 제목이나 마크다운 표를 넣지 않는다.\n'+hints).slice(0,3990)
}
export function proposeProfessionalValues(snapshot,prompt,options={}){
 const values=extractLabeledValues(prompt,options),out=[]
 for(const t of snapshot.targets){
  if(t.kind==='approval')continue
  const label=t.rowLabel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  const match=new RegExp('(?:^|[\\n;,，])\\s*(?:[-•]\\s*)?'+label+'\\s*(?:[:：=]|은|는)\\s*([^\\n;]+)','m').exec(prompt)
  const alias=identifyFormLabel(t.rowLabel)
  let value=match?.[1]?.split(/[,，]\s*(?=[가-힣][가-힣\s]{0,22}(?:[:：=]|은|는)\s)/)[0]?.trim()|| (alias?values.get(alias.key):'')
  if(!value&&snapshot.title==='견적서'){
   const numeric=t.label==='수량'?/(?:수량|수량은|수량이)\s*[:：=]?\s*([\d,.]+\s*(?:개|건|식|세트|대|명)?)/:t.label==='단가'?/(?:단가|단가는|개당)\s*[:：=]?\s*([\d,.]+\s*(?:천만원|백만원|십만원|억원|만원|천원|원)|[일이삼사오육칠팔구십백천만억]+\s*원?)/:null
   const found=numeric?.exec(prompt)?.[1]?.trim()
   if(found&&(t.label==='수량'?parseQuoteQuantity(found):parseQuoteMoney(found))!==null)value=found
  }
  if(value&&t.kind==='date'&&/^(오늘|금일)$/.test(value))value=options.today
  if(value&&value.length<=1000&&!/^(작성해|채워|입력해|알아서)/.test(value))out.push({cellId:t.cellId,value,source:'사용자 제공 정보'})
 }
 // Existing explicit total parser, using actual label rather than a synthetic key.
 const totals=proposeLabeledForm({...snapshot,targets:snapshot.targets.filter(t=>/^(합계|총액|총금액)$/.test(t.rowLabel))},prompt,options)
 return [...out,...totals.filter(t=>!out.some(e=>e.cellId===t.cellId))]
}
export function completeProfessionalDraft(snapshot,direct=[],generated=[],options={}){
 return completeProfessionalFields(snapshot,direct,generated,options)
}
