// Complete every declared input field without fabricating approvals or verified facts.
// Scope: professional templates only. The normal form and all other AI modes are unchanged.
const trim=v=>String(v??'').trim()
const norm=v=>trim(v).replace(/\s/g,'')
const example=v=>v+' (예시·확인 필요)'
const sourceExample='검토용 예시 (확인 필요)'
const sourceAI='AI 초안 (검토 필요)'
const sourceAuto='자동 생성·계산'
const sourceStatus='미확정 상태 (검토 필요)'
const missing=v=>/^(?:없음|미정|미상|확인 필요|정보 없음|알 수 없음|N\/?A|[-–—]+)$/i.test(trim(v))
const usable=v=>typeof v==='string'&&trim(v).length>0&&trim(v).length<=1000&&!missing(v)
const removeExample=v=>trim(v).replace(/\s*\((?:검토용\s*)?예시[^)]*\)\s*$/,'').trim()
const safeNumber=n=>Number.isSafeInteger(n)&&n>=0?n:null
// Narrow parsing of the editable quote values, including Korean currency units.
export function parseQuoteMoney(raw){
 const v=removeExample(raw).replace(/[\s,₩]/g,'').replace(/^(?:KRW|원화)/i,'').replace(/원$/,'')
 if(!v)return null
 if(/^\d+(?:\.\d+)?$/.test(v))return safeNumber(Number(v))
 // 1억 2천만 30만원, 100만, 1.5만원 etc.
 if(/^(?:\d+(?:\.\d+)?(?:천만|백만|십만|억|만|천|백|십))+(?:\d+)?$/.test(v)){
  const weights={억:1e8,천만:1e7,백만:1e6,십만:1e5,만:1e4,천:1e3,백:100,십:10}
  let amount=0,last=0
  for(const m of v.matchAll(/(\d+(?:\.\d+)?)(천만|백만|십만|억|만|천|백|십)/g)){amount+=Number(m[1])*weights[m[2]];last=m.index+m[0].length}
  amount+=Number(v.slice(last)||0);return safeNumber(amount)
 }
 if(/^[일이삼사오육칠팔구십백천만억]+$/.test(v)){
  const digits={일:1,이:2,삼:3,사:4,오:5,육:6,칠:7,팔:8,구:9},units={십:10,백:100,천:1000}
  let amount=0,section=0,n=0
  for(const ch of v){if(digits[ch])n=digits[ch];else if(units[ch]){section+=(n||1)*units[ch];n=0}else{amount+=(section+n||1)*(ch==='억'?1e8:1e4);section=0;n=0}}
  return safeNumber(amount+section+n)
 }
 return null
}
export function parseQuoteQuantity(raw){
 const v=removeExample(raw).replace(/[,\s]/g,'')
 const m=/^(\d+(?:\.\d+)?)(?:개|건|식|세트|명|대|개월|시간|부|장|회|EA|ea)?$/.exec(v)
 if(!m)return null
 const n=Number(m[1]);return Number.isFinite(n)&&n>0&&n<=1e9?n:null
}
const money=n=>n.toLocaleString('ko-KR')+'원'
function dateFrom(raw){
 const m=removeExample(raw).match(/(\d{4})\s*(?:년|[-./])\s*(\d{1,2})\s*(?:월|[-./])\s*(\d{1,2})/)
 if(!m)return null
 const y=+m[1],mo=+m[2],d=+m[3],v=new Date(Date.UTC(y,mo-1,d))
 return v.getUTCFullYear()===y&&v.getUTCMonth()===mo-1&&v.getUTCDate()===d?v:null
}
function localToday(){return new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'}).format(new Date())}
function day(date,offset=0){const d=new Date(date.getTime()+offset*86400000);return d.getUTCFullYear()+'년 '+(d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'}
function subject(prompt,title){
 const lines=String(prompt||'').split(/\r?\n/),explicit=lines.map(l=>l.match(/(?:^|\s)(?:주제(?:\s*및\s*요청)?|문서\s*주제|대상\s*사업)\s*[:：]\s*(.+)/)).find(Boolean)
 let s=explicit?.[1]||lines.find(l=>l.trim()&&!/양식.*(?:자동작성|자동입력)|모든\s*빈칸|오늘\s*날짜/.test(l))||''
 s=s.split(/[;。]/)[0].trim().slice(0,100)
 return s&&!/^(?:작성해|채워|입력해|전부|모두|예시로|알아서|테스트만)/.test(s)?s:title==='견적서'?'문서 업무 자동화 솔루션':'업무 효율화 및 품질 개선'
}
// Each of the 19 layouts has its own practical, reviewable fallback wording.
// It is used only when the provider omits or fails an area, not instead of normal inference.
const narrativeExamples={
 '품목 및 규격':s=>s+' — 기본 구성, 설치·설정 및 초기 사용 안내 포함',
 '비고':()=> '납품 범위, 부가세 포함 여부, 결제 조건 및 일정은 최종 견적 협의 시 확정합니다.',
 '계약명':s=>s+' 공급 및 운영 계약',
 '검토 의견':s=>s+' 계약의 제공 범위, 검수 기준, 대금 지급, 계약 해지 및 손해배상 조건을 검토하고 불명확한 조건은 서면으로 보완할 것을 제안합니다.',
 '교육명':s=>s+' 실무 교육 과정',
 '대상':()=> '관련 업무를 수행하는 실무 담당자 및 신규 참여자',
 '목표':s=>s+'의 기본 절차를 이해하고 실제 작업을 독립적으로 수행하며, 결과물을 검증할 수 있도록 합니다.',
 '교육 내용':s=>s+' 개요, 실무 절차 시연, 단계별 실습, 사례 기반 문제 해결 및 결과물 점검',
 '운영 방법':()=> '사전 수준 확인 후 설명·실습·피드백 순으로 운영하고 이해도가 낮은 항목은 보충 실습합니다.',
 '평가 방법':()=> '실습 결과물의 완성도와 절차 준수 여부를 체크리스트로 평가하고 보완 사항을 안내합니다.',
 '항목':s=>s,'내용':s=>s+'에 관한 목적, 적용 범위, 수행 절차, 결과 확인 기준 및 후속 조치를 정리합니다.',
 '목적':s=>s+' 관련 업무를 원활하게 추진하고 정보 보호 및 역할의 명확화를 통해 협업 품질을 높이는 것을 목적으로 합니다.',
 '비밀정보 정의':()=> '협의 과정에서 제공되는 기술자료, 거래정보, 업무자료 및 비공개 문서 중 비밀로 지정되거나 합리적으로 비밀성을 알 수 있는 정보를 말합니다.',
 '사용 범위':()=> '제공받은 비밀정보는 협의 목적 범위에서만 이용하며 별도 서면 동의 없이 제3자에게 제공하지 않습니다.',
 '비밀유지 의무':()=> '당사자는 업무상 필요한 인원에 한해 접근을 허용하고 적절한 관리·보안 조치를 취하는 조건을 검토합니다.',
 '예외':()=> '이미 공개된 정보, 독자적으로 개발한 정보 및 적법하게 취득한 정보는 증빙을 전제로 예외로 검토합니다.',
 '반환 및 폐기':()=> '협의 종료 또는 반환 요청 시 관련 자료를 반환하거나 복구하기 어려운 방식으로 폐기하고 필요한 경우 처리 결과를 확인합니다.',
 '사업 개요':s=>s+'를 통해 대상 고객의 업무 부담을 줄이고 표준화된 서비스와 지속 가능한 운영 모델을 구축하는 사업입니다.',
 '사업 목표 대비 달성도':()=> '계획 목표별 달성 여부를 결과물 및 검수 기록으로 대조하고, 실제 달성률은 증빙 확인 후 확정합니다.',
 '핵심 성과 및 결과물':s=>s+'의 주요 기능, 운영 자료, 검수 결과 및 개선 목록을 성과 확인 대상으로 정리합니다. 실제 완료 여부는 결과물 인수 확인 후 확정합니다.',
 '주요 추진 일정 및 경과':()=> '요구사항 정의, 구현, 검증, 결과 정리 및 인수 단계로 구분하여 계획 대비 실제 추진 기록을 확인합니다.',
 '사업 추진 중 발생한 문제점 및 해결 방안':()=> '일정 지연, 요구사항 변경, 품질 편차 가능성을 검토하고 우선순위 조정, 오류 재현 및 담당자별 개선 계획을 제안합니다.',
 '향후 유지보수 및 사후 관리 계획':()=> '운영 문의 창구를 지정하고 정기 점검, 오류 대응, 변경 이력 관리 및 개선 요청 검토 절차를 수립합니다.',
 '시사점 및 제언':()=> '검증 근거를 체계적으로 축적하고 반복 과제를 표준화하여 후속 사업의 일정·비용·품질 관리를 개선할 것을 제안합니다.',
 '제안명':s=>s+' 구축 및 활용 제안',
 '제안 배경':s=>s+' 관련 반복 업무와 수작업 오류를 줄이고 담당자 간 일관된 업무 절차를 마련하기 위해 제안합니다.',
 '고객 요구사항':()=> '업무 흐름에 적합한 사용 편의성, 데이터 정확성, 안정적인 운영 및 결과물 검증 체계가 요구될 것으로 가정합니다.',
 '수행 범위':s=>s+' 요구사항 분석, 핵심 기능 구축, 테스트, 사용자 교육 및 운영 이관을 포함하는 범위를 제안합니다.',
 '추진 방법':()=> '착수 및 현황 분석, 설계, 구현, 단계별 검수, 시범 운영 및 개선의 순서로 추진합니다.',
 '기대 효과':()=> '반복 작업 시간 단축, 업무 오류 감소, 결과물 일관성 향상이 기대되며 실제 개선 효과는 도입 전후 지표로 검증합니다.',
 '시장 현황 및 수요 분석':s=>s+'의 주요 고객군과 현재 업무 방식을 조사하고 반복 업무의 비용·불편 및 도입 의향을 인터뷰와 시범 서비스로 검증합니다.',
 '경쟁사 분석':()=> '기존 대체 제품을 기능, 가격, 사용성, 국내 업무 서식 지원 및 지원 체계로 비교하여 차별화 가설을 검증합니다.',
 '기술 및 운영 실현 가능성':()=> '핵심 기능 구현, 데이터 관리, 운영 인프라 및 고객 지원의 단계별 요구사항을 확인하고 시범 구현으로 기술 위험을 검증합니다.',
 '소요 예산 및 자금 조달 계획':()=> '개발·운영·검수·홍보 비용을 구분하여 견적을 수집하고 자체 자금 및 외부 조달 대안을 비교합니다.',
 '수익성 분석 및 손익 전망':()=> '고객당 단가, 유지율, 변동원가, 고정비를 가정한 손익 모델을 구성하고 파일럿 결과에 따라 민감도와 손익분기점을 검증합니다.',
 '예상 리스크 및 대응 전략':()=> '수요 부족, 일정 지연, 원가 상승 및 품질 위험에 대해 사전 검증, 단계별 투자, 대체 방안과 책임자를 설정합니다.',
 '종합 검토 의견':()=> '핵심 기술과 고객 수요를 우선 검증한 뒤 비용·수익 가정을 갱신하고 단계적 사업 추진 여부를 결정할 것을 제안합니다.',
 '사업명':s=>s+' 사업','사업 배경':s=>s+' 분야의 기존 작업 방식에서 발생하는 비효율과 품질 편차를 개선하기 위해 사업 기회를 검토합니다.',
 '목표 고객':()=> '반복 업무가 많은 중소기업과 실무 담당 조직을 우선 고객군으로 설정하고 수요 검증 후 확대를 검토합니다.',
 '시장 분석':()=> '대상 고객의 구매 요인, 대체 서비스, 유통 경로와 도입 장벽을 조사하고 실제 수요를 확인합니다.',
 '서비스 내용':s=>s+'에 필요한 핵심 기능, 표준화된 사용 절차, 지원 체계 및 결과물 관리 기능을 제공하는 서비스를 제안합니다.',
 '수익 모델':()=> '기본 구독형 이용료와 추가 기능 이용료를 후보로 검토하고 고객 지불 의사와 운영원가를 비교해 최종 가격을 결정합니다.',
 '신청 내용':s=>s+'에 필요한 지원 및 절차 진행을 신청하며, 세부 요청 범위와 적용 일정은 담당 부서 확인 후 협의하겠습니다.',
 '제휴 목적':s=>s+'의 공동 추진 및 상호 보완적 역량 활용을 위한 제휴 가능성을 검토하고자 합니다.',
 '제휴 당사자 개요':()=> '제휴 제안 측과 협력 검토 측의 주요 역량, 보유 자원 및 업무 담당 범위를 확인하여 협력 가능성을 검토합니다.',
 '협력 범위 및 주요 내용':s=>s+' 공동 기획, 실무 협의, 시범 운영 및 결과 공유 범위의 협력을 제안합니다.',
 '상호 역할 및 책임 분담':()=> '제안 측은 기획과 실행을, 협력 측은 관련 자료와 실무 검토를 담당하는 역할 분담안을 협의합니다.',
 '공동 추진 일정':()=> '초기 협의, 요구사항 확정, 시범 실행, 결과 검토 및 계약 전환 검토 순으로 추진할 것을 제안합니다.',
 '정보 교환 및 기밀 유지 조항':()=> '업무 목적에 필요한 정보만 교환하고 비공개 자료는 사전 동의 없이 제3자에게 제공하지 않는 조건을 제안합니다.',
 '유효 기간 및 계약 전환 조건':()=> '의향서 유효 기간은 당사자 협의 후 확정하며, 구체적인 의무와 비용은 별도 본계약 체결 시 확정합니다.',
 '기타 협의 사항':()=> '본 의향서는 구체적인 거래를 확정하는 계약이 아니며 비용 및 세부 실행 조건은 별도 협의합니다.',
 '업무 내용':s=>s+'의 요구사항, 주요 수행 과제 및 결과물 검증 계획을 정리하고 담당 조직 간 진행 사항을 공유합니다.',
 '진행 현황':()=> '현재 진행 단계와 완료 여부는 작업 기록 및 검수 결과를 확인한 후 확정하며, 미완료 항목의 우선순위를 점검합니다.',
 '향후 계획':()=> '미완료 과제 확정, 담당자별 수행 일정 조정, 품질 검증, 진행 결과 보고 및 개선 조치 순으로 추진합니다.',
 '협약 목적':s=>s+' 관련 상호 협력 체계를 구축하고 각 당사자의 역량과 자원을 효율적으로 활용하는 것을 목적으로 합니다.',
 '협력 분야':s=>s+'의 공동 기획, 기술 및 정보 교류, 실무 지원 및 결과 공유를 협력 대상으로 제안합니다.',
 '역할과 책임':()=> '각 당사자는 합의된 담당 범위에서 성실히 업무를 수행하고 주요 변경 사항은 상호 협의하는 조건을 제안합니다.',
 '비밀유지':()=> '협력 과정에서 제공받은 비공개 자료는 협약 목적에 한해 이용하고 사전 서면 동의 없이 제3자에게 제공하지 않는 조건을 검토합니다.',
 '분쟁 해결':()=> '분쟁이 발생하면 우선 성실한 협의를 통해 해결하고, 미해결 시 구체적 절차와 관할은 최종 협약에서 합의합니다.',
 '지출 목적':s=>s+'의 원활한 추진 및 업무 수행에 필요한 자원을 확보하기 위한 지출 승인을 요청합니다.',
 '지출 항목':s=>s+' 관련 서비스 및 운영 비용',
 '검토 사항':()=> '예산 범위, 지급 조건, 세금 처리 및 증빙의 적정성을 확인한 후 최종 결재를 진행합니다.',
 '채용 직무':s=>s+' 운영 및 실무 담당',
 '담당 업무':s=>s+' 관련 업무 계획 수립, 실행, 결과물 검증 및 관계 부서 협업을 담당합니다.',
 '자격 요건':()=> '지원 직무 관련 기본 지식, 업무 수행 역량, 협업 및 문서 작성 능력을 갖춘 지원자를 검토합니다.',
 '우대 사항':()=> '유사 업무 수행 경험, 관련 도구 활용 능력 및 문제 해결 사례 보유자를 우대하는 방안을 검토합니다.',
 '근무 조건':()=> '고용 형태, 근무 시간, 근무지 및 보수 조건은 채용 담당 부서와 협의 후 확정합니다.',
 '전형 절차':()=> '서류 검토, 직무 면접, 필요 시 실무 역량 확인, 최종 결과 통보의 순서로 진행하는 방안을 제안합니다.',
 '제목':s=>s+' 추진 품의','품의 내용':s=>s+' 추진의 필요성, 수행 범위 및 기대 효과를 검토하고 관련 비용과 실행 계획에 대한 사전 승인을 요청합니다.',
 '프로젝트명':s=>s+' 프로젝트','주요 성과':()=> '핵심 산출물, 기능 검증, 품질 개선 결과를 주요 성과 후보로 정리하며 실제 성과는 검수 근거를 확인합니다.',
 '문제와 위험':()=> '요구사항 변경, 일정 지연, 품질 편차 및 자원 부족 위험을 검토하고 영향도별 대응과 후속 점검을 계획합니다.',
 '향후 일정':()=> '요구사항 확정, 주요 과제 수행, 검증 및 결과 정리를 단계별 추진 일정으로 제안합니다.',
 '행사명':s=>s+' 실무 교류 행사','프로그램':()=> '등록 및 안내, 개회, 주요 주제 발표와 참여 프로그램, 질의응답, 만족도 조사 및 폐회의 순서로 운영을 제안합니다.',
 '역할 분담':()=> '총괄, 현장 운영, 참가자 안내, 프로그램 진행 및 안전 관리 담당을 구분하고 사전 점검을 실시합니다.',
 '안전 계획':()=> '장소별 안전 점검, 비상 연락 체계, 인원 동선 관리, 응급 상황 대응 및 행사 종료 후 현장 확인 절차를 마련합니다.',
 '홍보 계획':()=> '대상자별 안내 메시지, 공식 채널 공지, 사전 참가 신청, 행사 후 결과 공유를 단계적으로 실시합니다.',
 '회의명':s=>s+' 검토 회의','안건':s=>s+'의 주요 과제, 추진 일정, 담당 역할 및 추가 검토 사항을 논의합니다.',
 '결정사항':()=> '회의에서 확정된 결정 사항은 실제 회의 기록 확인 후 확정하며, 우선 검토 과제와 보류 사항을 구분합니다.',
 '후속조치':()=> '논의 사항을 담당 과제별로 정리하고 담당자 및 완료 기한을 지정한 후 다음 회의에서 진행 상황을 확인합니다.'
}
function narrativeValue(t,s){
 const fn=narrativeExamples[t.label]
 return fn?fn(s):s+' 관련 '+t.label+'의 목적, 구체적인 수행 내용 및 확인 기준을 정리하고 담당자와 세부 조건을 협의합니다.'
}
// Resolve all explicit direct inputs first; then contextual drafts; finally local examples.
export function completeProfessionalFields(snapshot,direct=[],generated=[],{mode='sample',today=localToday(),profile={},companyProfile={},prompt='',idFactory}={}){
 const targets=new Map(snapshot.targets.map(t=>[t.cellId,t])),accepted=new Map(),fields=snapshot.fields||snapshot.targets
 const currentByLabel=new Map(fields.map(t=>[norm(t.label),t]))
 const now=dateFrom(today)||dateFrom(localToday())
 const get=label=>{const t=currentByLabel.get(norm(label)),e=t&&accepted.get(t.cellId);return {t,value:t?.current||e?.value||'',source:t?.current?'기존 입력값':e?.source||''}}
 const eligible=t=>t&&t.editable!==false&&!trim(t.current)
 const put=(t,value,source)=>{if(eligible(t)&&!accepted.has(t.cellId)&&usable(value)){accepted.set(t.cellId,{cellId:t.cellId,value:trim(value),source});return true}return false}
 const s=subject(prompt,snapshot.title)
 const strict=mode==='strict'
 const warnings=[]
 for(const e of direct){const t=targets.get(e.cellId);if(t?.kind!=='approval')put(t,e.value,e.source||'사용자 제공 정보')}
 // Authoritative defaults, taken from existing user profiles or the Seoul calendar.
 for(const t of snapshot.targets){
  const l=norm(t.label)
  if(t.kind==='date'&&/^(발행일|작성일|보고일|결의일|신청일|품의일)$/.test(l))put(t,day(now),sourceAuto)
  if(t.kind==='personal'){
   if(/^(공급자|회사명|기업명|사업자명)$/.test(l)&&companyProfile.company)put(t,companyProfile.company,'등록 기업 정보')
   if(l==='부서'&&profile.department)put(t,profile.department,'등록 기본정보')
   if(/^(담당자|기안자|작성자|신청자)$/.test(l)&&profile.assignee)put(t,profile.assignee,'등록 기본정보')
   if(l==='견적번호'){
    const unique=idFactory?idFactory():(globalThis.crypto?.randomUUID?.().slice(0,8)||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8))
    put(t,'QT-'+now.toISOString().slice(0,10).replace(/-/g,'')+'-'+unique.toUpperCase(),sourceAuto)
   }
  }
  if(t.kind==='approval')put(t,/서명|날인/.test(l)?'미서명 · 직접 서명':/확인/.test(l)?'미확인 · 직접 확인':'미결재 · 결재 대기',sourceStatus)
 }
 if(snapshot.title==='견적서'){
  const issued=get('발행일'),expiry=get('유효 기간'),issueDate=dateFrom(issued.value)
  if(expiry.t&&!expiry.value){
   if(issueDate)put(expiry.t,day(issueDate,30)+'까지 (기본 30일·확인 필요)',sourceExample)
   else put(expiry.t,'발행일로부터 30일 (기본 조건·확인 필요)',sourceExample)
  }
  // Quote is one editable line. Preserve already-entered facts and compute missing counterparts.
  const qty=get('수량'),unit=get('단가'),total=get('합계')
  let q=parseQuoteQuantity(qty.value),u=parseQuoteMoney(unit.value),a=parseQuoteMoney(total.value)
  const sampleValue=e=>/예시|검토|기본/.test(e.source+' '+e.value)
  let qSample=sampleValue(qty),uSample=sampleValue(unit),aSample=sampleValue(total)
  if(!strict){
   if(q===null&&!qty.value){
    const suggested=generated.find(e=>e.cellId===qty.t?.cellId)?.value
    const inferred=u!==null&&u>0&&a!==null&&a/u>0&&Number.isInteger(a/u)?a/u:(a===null?parseQuoteQuantity(suggested)||1:1)
    q=inferred;qSample=uSample||aSample||!(u!==null&&a!==null&&u>0&&a/u===inferred)
    put(qty.t,qSample?example(q+'개'):q+'개',qSample?sourceExample:sourceAuto)
   }
   if(u===null&&!unit.value){
    const derived=a!==null&&q!==null?safeNumber(a/q):null
    if(a===null||derived!==null){u=derived??parseQuoteMoney(generated.find(e=>e.cellId===unit.t?.cellId)?.value)??100000;uSample=derived===null||qSample||aSample;put(unit.t,uSample?example(money(u)):money(u),uSample?sourceExample:sourceAuto)}
    else warnings.push('입력 합계를 수량으로 나누면 원 단위 정수가 되지 않습니다. 단가와 합계를 확인하세요.')
   }
  }else{
   if(q===null&&!qty.value&&u!==null&&u>0&&a!==null&&a/u>0&&Number.isInteger(a/u)){q=a/u;put(qty.t,q+'개',sourceAuto)}
   if(u===null&&!unit.value&&a!==null&&q!==null&&safeNumber(a/q)!==null){u=a/q;put(unit.t,money(u),sourceAuto)}
  }
  if(q!==null&&u!==null){
   const calculated=safeNumber(q*u)
   if(calculated!==null){
    if(!total.value){a=calculated;put(total.t,qSample||uSample?example(money(a)):money(a),qSample||uSample?sourceExample:sourceAuto)}
    else if(a!==null&&a!==calculated)warnings.push('견적 합계 불일치: 입력 합계 '+money(a)+', 수량 × 단가 '+money(calculated)+'. 입력값을 유지했으니 수정 후 확인하세요.')
   }else warnings.push('수량 × 단가의 원 단위 계산을 확인하세요.')
  }
 }
 // Only narrative fields receive free-form AI text. Protected fields can use validated
 // explicit input / safe defaults; in sample mode contextual numeric/date/person
 // proposals are review-only, conspicuously marked in the document itself.
 for(const e of generated){
  const t=targets.get(e.cellId)
  if(!eligible(t)||accepted.has(t.cellId)||!usable(e.value))continue
  const v=trim(e.value),l=norm(t.label)
  if(t.kind==='narrative'){put(t,v,sourceAI);continue}
  if(strict||t.kind==='approval'||snapshot.title==='견적서')continue
  // Do not invent reachable contact/identity details or real evidence. Fixed placeholders below are safer.
  if(t.kind==='personal')continue
  if(t.kind==='numeric'&&parseQuoteMoney(v)!==null)put(t,example(money(parseQuoteMoney(v))),sourceExample)
  if(t.kind==='date'&&dateFrom(v)&&v.length<=80)put(t,example(removeExample(v)),sourceExample)
 }
 // Guaranteed coverage even when all AI calls fail or return partial/malformed values.
 const personExamples={'공급자':'예시 공급사','수신처':'예시 수신 기업','계약 상대방':'예시 계약 상대사','계약 당사자':'예시 갑사 / 예시 을사','협약 당사자':'예시 협약기관 A / 예시 협약기관 B','강사':'예시 강사','담당자':'예시 담당자','기안자':'예시 기안자','신청자':'예시 신청인','부서':'운영기획팀','참석자':'실무 담당자 및 검토 책임자 (예시 참석자)','지급처':'예시 공급사','증빙 자료':'견적서·거래명세서 검토 및 실제 증빙 첨부 예정','문의처':'채용 담당 부서 (연락처 추후 등록)','연락처':'연락처 미등록 — 실제 번호 입력 필요','일시 및 장소':day(now,7)+' 14:00 / 예시 회의실'}
 for(const t of snapshot.targets){
  if(!eligible(t)||accepted.has(t.cellId))continue
  const l=norm(t.label)
  if(t.kind==='narrative'){put(t,example(narrativeValue(t,s)),sourceExample);continue}
  if(t.kind==='approval'){put(t,'미확인 · 직접 확인',sourceStatus);continue}
  if(strict){put(t,'미확정 · '+t.label+' 확인 필요',sourceStatus);continue}
  if(t.kind==='date'){
   let value
   if(/유효기간|협약기간/.test(l))value=day(now)+' ~ '+day(now,365)
   else if(/기간|일정/.test(l))value=day(now,7)+' ~ '+day(now,30)
   else value=day(now)
   put(t,example(value),sourceExample)
  }else if(t.kind==='numeric'){
   if(snapshot.title==='견적서'&&/^(수량|단가|합계)$/.test(l)){put(t,'미확정 · '+t.label+' 계산 확인 필요',sourceStatus);continue}
   const n=/예산집행실적/.test(l)?500000:/수량/.test(l)?1:1000000
   put(t,example(/수량/.test(l)?n+'개':money(n)),sourceExample)
  }else put(t,example(personExamples[t.label]||'예시 '+t.label+' 정보'),sourceExample)
 }
 const edits=snapshot.targets.filter(t=>accepted.has(t.cellId)).map(t=>accepted.get(t.cellId))
 return {edits,examples:edits.filter(e=>/예시/.test(e.source)).length,missing:snapshot.targets.filter(t=>eligible(t)&&!accepted.has(t.cellId)).length,warnings}
}
