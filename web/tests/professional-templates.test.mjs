import test from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'
import JSZip from 'jszip'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {PROFESSIONAL_LIBRARY,renderProfessionalTemplate,captureProfessionalTemplate,professionalPrompt,proposeProfessionalValues,completeProfessionalDraft} from '../src/professional-templates.js'
import {DEFAULT_TEMPLATES} from '../src/template-library.js'
import {validateTableEdits,applyTableEdits} from '../src/table-ai.js'
import {exportNewDocx,validateDocxTables} from '../src/docx-export.js'
import {exportHwpx} from '../src/hwpx-export.js'
const engineURL=new URL('../.ieum-v0144/vendor/rhwp-core/rhwp.js',import.meta.url)
const enginePath=existsSync(engineURL)?engineURL:new URL('../../vendor/rhwp-core/rhwp.js',import.meta.url)
let engine
async function load(){
 if(!engine){engine=await import(enginePath.href);await engine.default({module_or_path:await readFile(new URL('rhwp_bg.wasm',enginePath))})}
 return engine
}
function paper(t){
 const dom=new JSDOM('<!doctype html><article></article>');globalThis.DOMParser=dom.window.DOMParser;globalThis.XMLSerializer=dom.window.XMLSerializer
 const root=dom.window.document.querySelector('article');root.append(renderProfessionalTemplate(t,dom.window.document));return root
}
test('19 unique native layouts; all registered fields survive; context has unique field keys',()=>{
 assert.equal(PROFESSIONAL_LIBRARY.length,19);assert.equal(new Set(PROFESSIONAL_LIBRARY.map(x=>x.title)).size,19)
 const shapes=new Set()
 for(const t of PROFESSIONAL_LIBRARY){
  const root=paper(t),snap=captureProfessionalTemplate(root)
  assert.equal(snap.title,t.title);assert.ok(snap.targets.length>=2)
  const labels=new Set([...snap.fields.map(x=>x.label),...Array.from(root.querySelectorAll('[data-template-manual]'),x=>x.dataset.templateManual)])
  for(const label of t.fields)assert.ok(labels.has(label),t.title+' missing '+label)
  assert.equal(new Set(snap.targets.map(x=>x.fieldKey)).size,snap.targets.length)
  assert.ok(professionalPrompt(snap,'AI 자동작성').includes(t.title))
  // Native block topology, rather than title/font, distinguishes the documents.
  shapes.add([...root.children].filter(n=>n.tagName!=='H1').map(n=>n.tagName==='TABLE'?'T'+[...n.rows].map(r=>r.cells.length).join(','):n.tagName).join('|'))
 }
 assert.equal(shapes.size,19)
 for(const t of DEFAULT_TEMPLATES)assert.deepEqual(PROFESSIONAL_LIBRARY.find(x=>x.title===t.title).fields,t.fields)
})
test('all quote entries are prepared; confirmed values win and approvals are status only',()=>{
 const root=paper(PROFESSIONAL_LIBRARY.find(t=>t.title==='견적서')),snap=captureProfessionalTemplate(root)
 const direct=proposeProfessionalValues(snap,'주제: 솔루션 공급\n공급자: 테스트 기업\n수량: 2개\n단가: 1,000,000원\n합계: 2,000,000원')
 assert.equal(direct.length,4);assert.ok(direct.some(e=>e.value==='1,000,000원'))
 const generated=snap.targets.map(t=>({cellId:t.cellId,value:'테스트 문서 전문 초안'}))
 const completed=completeProfessionalDraft(snap,direct,generated)
 assert.equal(completed.edits.length,10)
 const validated=validateTableEdits(snap,completed.edits)
 assert.equal(applyTableEdits(validated),10)
 assert.equal(captureProfessionalTemplate(root).targets.length,0)
 assert.match(root.querySelector('[data-template-label="발행일"]').textContent,/년.*월.*일/)
 const nda=paper(PROFESSIONAL_LIBRARY.find(t=>t.title==='비밀유지계약서'))
 assert.equal(nda.querySelectorAll('[data-template-manual]').length,2)
 const ndas=captureProfessionalTemplate(nda),filled=completeProfessionalDraft(ndas,[],ndas.targets.map(t=>({cellId:t.cellId,value:'실제 서명 완료'})))
 assert.equal(applyTableEdits(validateTableEdits(ndas,filled.edits)),ndas.targets.length)
 assert.ok([...nda.querySelectorAll('[data-template-manual]')].every(e=>e.textContent==='미서명 · 직접 서명'))
})
test('custom sandbox fields retained, deleted fields omitted, and stale edits not applied',()=>{
 const t={...PROFESSIONAL_LIBRARY.find(t=>t.title==='품의서'),fields:['작성일','품의 내용','추가 확인 사항']}
 const root=paper(t),snap=captureProfessionalTemplate(root)
 assert.deepEqual(snap.targets.filter(x=>x.kind!=='approval').map(x=>x.label),t.fields)
 const target=snap.targets[1];snap.elements.get(target.cellId).textContent='기존 작성 값'
 assert.equal(validateTableEdits(snap,[{cellId:target.cellId,value:'변경'}]).length,0)
})
for(const t of PROFESSIONAL_LIBRARY)test(t.title+' — AI 영역 적용 및 실제 DOCX/HWPX 생성·검증',async()=>{
 const root=paper(t),snap=captureProfessionalTemplate(root)
 const generated=snap.targets.filter(x=>x.kind==='narrative').map(x=>({cellId:x.cellId,value:'검증용 '+x.label+'의 전문 작성 초안'}))
 const edits=validateTableEdits(snap,completeProfessionalDraft(snap,[],generated).edits)
 assert.equal(applyTableEdits(edits),snap.targets.length)
 assert.equal(captureProfessionalTemplate(root).targets.length,0,t.title)
 for(const t of snap.fields)assert.ok(snap.elements.get(t.cellId).textContent.trim(),t.label)
 const word=await exportNewDocx(root);await validateDocxTables(word,root)
 const wordZip=await JSZip.loadAsync(await word.arrayBuffer()),wordXml=await wordZip.file('word/document.xml').async('string')
 assert.ok(wordXml.includes(t.title));for(const g of generated)assert.ok(wordXml.includes(g.value),g.value)
 const hwpx=await exportHwpx(root,load),bytes=new Uint8Array(await hwpx.arrayBuffer()),{HwpDocument}=await load(),reopened=new HwpDocument(bytes)
 try{assert.ok(reopened.pageCount()>0)}finally{reopened.free()}
 const hwpZip=await JSZip.loadAsync(bytes),xml=await hwpZip.file('Contents/section0.xml').async('string')
 assert.ok(xml.includes(t.title));for(const g of generated)assert.ok(xml.includes(g.value),g.value)
})

import {parseQuoteMoney,parseQuoteQuantity} from '../src/professional-completion.js'
const opts={today:'2026년 12월 27일',prompt:'주제: 업무 문서 자동화 서비스',idFactory:()=> 'fixture-1234'}
function quote(prompt='',generated=[],options={}){
 const root=paper(PROFESSIONAL_LIBRARY.find(t=>t.title==='견적서')),snap=captureProfessionalTemplate(root)
 const direct=proposeProfessionalValues(snap,prompt,opts)
 const result=completeProfessionalDraft(snap,direct,generated.map(([label,value])=>({cellId:snap.targets.find(t=>t.label===label).cellId,value})),{...opts,...options,prompt})
 const values=Object.fromEntries(snap.targets.map(t=>[t.label,result.edits.find(e=>e.cellId===t.cellId)?.value]))
 return {root,snap,result,values}
}
test('19 layouts fully complete despite provider failure or malformed/partial output, including manual statuses',()=>{
 let count=0,manualCount=0
 for(const t of PROFESSIONAL_LIBRARY){
  for(const mode of ['sample','strict']){
   const root=paper(t),snap=captureProfessionalTemplate(root)
   const result=completeProfessionalDraft(snap,[],[{cellId:'unknown',value:'unmapped'},{cellId:snap.targets[0].cellId,value:'  '}],{...opts,mode})
   assert.equal(result.missing,0,t.title+' '+mode);assert.equal(result.edits.length,snap.targets.length)
   assert.equal(applyTableEdits(validateTableEdits(snap,result.edits)),snap.targets.length)
   assert.equal(captureProfessionalTemplate(root).targets.length,0)
   for(const el of root.querySelectorAll('[data-template-manual]'))assert.match(el.textContent,/미서명|미결재|미확인/)
   if(mode==='sample'){count+=snap.targets.length;manualCount+=snap.targets.filter(t=>t.kind==='approval').length}
  }
 }
 console.log('FULL COVERAGE: '+count+' fields including '+manualCount+' manual status fields in 19 layouts')
})
test('quote example quantity, unit price, total, date, ID and 30-day expiry are consistent',()=>{
 const {result,values}=quote()
 assert.equal(result.missing,0)
 assert.match(values['견적번호'],/^QT-20261227-FIXTURE-1234$/)
 assert.equal(values['발행일'],'2026년 12월 27일')
 assert.match(values['유효 기간'],/2027년 1월 26일/)
 assert.equal(parseQuoteQuantity(values['수량'])*parseQuoteMoney(values['단가']),parseQuoteMoney(values['합계']))
 assert.match(values['공급자'],/예시/);assert.match(values['수신처'],/예시/)
})
test('quote accepts provided values and computes total, including Korean currency',()=>{
 const {values,result}=quote('공급자: 실제 공급사\n수신처: 고객 기업\n수량: 3개\n단가: 150만원')
 assert.equal(values['공급자'],'실제 공급사');assert.equal(values['수신처'],'고객 기업')
 assert.equal(values['합계'],'4,500,000원');assert.equal(result.warnings.length,0)
 assert.equal(parseQuoteMoney('1억 2천만 30만원'),120300000)
 assert.equal(parseQuoteMoney('천만원'),10000000)
})
test('quote total-only and unit-only constraints yield matching values; contradictory explicit facts are flagged',()=>{
 const total=quote('총액: 500만원').values
 assert.equal(parseQuoteMoney(total['합계']),5000000)
 assert.equal(parseQuoteQuantity(total['수량'])*parseQuoteMoney(total['단가']),5000000)
 const unit=quote('단가: 100만원\n합계: 300만원').values
 assert.equal(parseQuoteQuantity(unit['수량']),3)
 const bad=quote('수량: 2개\n단가: 100만원\n합계: 300만원')
 assert.equal(bad.values['합계'],'300만원');assert.ok(bad.result.warnings.length)
})
test('valid AI quote suggestions are reviewable, and totals are always derived',()=>{
 const {values}=quote('',[['수량','4개'],['단가','250,000원'],['합계','123원']])
 assert.equal(parseQuoteQuantity(values['수량']),4)
 assert.equal(parseQuoteMoney(values['단가']),250000)
 assert.equal(parseQuoteMoney(values['합계']),1000000)
 assert.match(values['합계'],/예시/)
})
test('existing cells and registered company profile are preserved during repair of old incomplete quote',()=>{
 const {root}=quote()
 root.querySelector('[data-template-label="수량"]').textContent='7개'
 root.querySelector('[data-template-label="단가"]').textContent='20만원'
 const snap=captureProfessionalTemplate(root),generated=snap.targets.map(t=>({cellId:t.cellId,value:'작성 테스트'}))
 const result=completeProfessionalDraft(snap,[],generated,{...opts,companyProfile:{company:'등록 회사'}})
 assert.equal(result.missing,0)
 assert.equal(applyTableEdits(validateTableEdits(snap,result.edits)),snap.targets.length)
 assert.equal(root.querySelector('[data-template-label="수량"]').textContent,'7개')
 assert.equal(root.querySelector('[data-template-label="단가"]').textContent,'20만원')
 assert.equal(root.querySelector('[data-template-label="합계"]').textContent,'1,400,000원')
 assert.equal(root.querySelector('[data-template-label="공급자"]').textContent,'등록 회사')
 assert.equal(captureProfessionalTemplate(root).targets.length,0)
})
