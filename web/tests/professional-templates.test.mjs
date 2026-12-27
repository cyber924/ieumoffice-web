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
test('verified values, protected blanks and signatures; narrative proposals map by stable ID',()=>{
 const root=paper(PROFESSIONAL_LIBRARY.find(t=>t.title==='견적서')),snap=captureProfessionalTemplate(root)
 const direct=proposeProfessionalValues(snap,'주제: 솔루션 공급\n공급자: 테스트 기업\n수량: 2개\n단가: 1,000,000원\n합계: 2,000,000원')
 assert.equal(direct.length,4);assert.ok(direct.some(e=>e.value==='1,000,000원'))
 const generated=snap.targets.map(t=>({cellId:t.cellId,value:'테스트 문서 전문 초안'}))
 const completed=completeProfessionalDraft(snap,direct,generated)
 assert.equal(completed.edits.length,6)
 const validated=validateTableEdits(snap,completed.edits)
 assert.equal(applyTableEdits(validated),6)
 assert.equal(captureProfessionalTemplate(root).targets.length,4)
 assert.equal(root.querySelector('[data-template-label="발행일"]').textContent,'')
 const nda=paper(PROFESSIONAL_LIBRARY.find(t=>t.title==='비밀유지계약서'))
 assert.equal(nda.querySelectorAll('[data-template-manual]').length,2)
 assert.ok(captureProfessionalTemplate(nda).targets.every(t=>!t.label.includes('서명')))
})
test('custom sandbox fields retained, deleted fields omitted, and stale edits not applied',()=>{
 const t={...PROFESSIONAL_LIBRARY.find(t=>t.title==='품의서'),fields:['작성일','품의 내용','추가 확인 사항']}
 const root=paper(t),snap=captureProfessionalTemplate(root)
 assert.deepEqual(snap.targets.map(x=>x.label),t.fields)
 const target=snap.targets[1];snap.elements.get(target.cellId).textContent='기존 작성 값'
 assert.equal(validateTableEdits(snap,[{cellId:target.cellId,value:'변경'}]).length,0)
})
for(const t of PROFESSIONAL_LIBRARY)test(t.title+' — AI 영역 적용 및 실제 DOCX/HWPX 생성·검증',async()=>{
 const root=paper(t),snap=captureProfessionalTemplate(root)
 const generated=snap.targets.filter(x=>x.kind==='narrative').map(x=>({cellId:x.cellId,value:'검증용 '+x.label+'의 전문 작성 초안'}))
 const edits=validateTableEdits(snap,completeProfessionalDraft(snap,[],generated).edits)
 assert.equal(applyTableEdits(edits),generated.length)
 const word=await exportNewDocx(root);await validateDocxTables(word,root)
 const wordZip=await JSZip.loadAsync(await word.arrayBuffer()),wordXml=await wordZip.file('word/document.xml').async('string')
 assert.ok(wordXml.includes(t.title));for(const g of generated)assert.ok(wordXml.includes(g.value),g.value)
 const hwpx=await exportHwpx(root,load),bytes=new Uint8Array(await hwpx.arrayBuffer()),{HwpDocument}=await load(),reopened=new HwpDocument(bytes)
 try{assert.ok(reopened.pageCount()>0)}finally{reopened.free()}
 const hwpZip=await JSZip.loadAsync(bytes),xml=await hwpZip.file('Contents/section0.xml').async('string')
 assert.ok(xml.includes(t.title));for(const g of generated)assert.ok(xml.includes(g.value),g.value)
})
