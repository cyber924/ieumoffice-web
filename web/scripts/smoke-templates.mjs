import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import JSZip from 'jszip'
import {readFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']})
const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true}),errors=[]
const base=process.env.BASE_URL||'http://127.0.0.1:4173',out=resolve('test-results')
await mkdir(out,{recursive:true})
page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept())
try{
 await page.goto(base+'/editor.html?action=word');await page.locator('#templates').click()
 await page.locator('.professional-template-thumb').first().waitFor()
 const titles=[]
 for(let pg=0;pg<4;pg++){
  titles.push(...await page.locator('.template-card > strong').allTextContents())
  if(pg<3)await page.locator('#templatePages').getByRole('button',{name:'다음',exact:true}).click()
 }
 assert.equal(new Set(titles).size,19)
 await page.locator('#templateSearch').fill('견적서')
 assert.equal(await page.locator('.professional-template-thumb').count(),1)
 await page.locator('.professional-template-thumb').click();await page.locator('#professionalFullPreview').waitFor()
 assert.equal(await page.locator('#professionalFullPreview table').count(),3)
 await page.locator('#professionalFullPreview').getByRole('button',{name:'이 양식 사용'}).click()
 assert.equal(await page.locator('#paper h1').textContent(),'견적서');assert.equal(await page.locator('#paper table').count(),3)
 await page.locator('#professionalAutoFill').click();assert.match(await page.locator('#aiPrompt').inputValue(),/견적서 양식/)
 await page.locator('#paper [data-template-label="품목 및 규격"]').evaluate(el=>{el.textContent='검증용 문서 편집 솔루션';el.dispatchEvent(new Event('input',{bubbles:true}))})
 const docxEvent=page.waitForEvent('download',{timeout:30000});await page.locator('#saveFile').click();await (await docxEvent).saveAs(out+'/layout-quote.docx')
 const docx=await JSZip.loadAsync(await readFile(out+'/layout-quote.docx'));assert.match(await docx.file('word/document.xml').async('string'),/검증용 문서 편집 솔루션/)
 const hwpxEvent=page.waitForEvent('download',{timeout:30000});await page.locator('#saveHwpx').click();await (await hwpxEvent).saveAs(out+'/layout-quote.hwpx')
 const hwpx=await JSZip.loadAsync(await readFile(out+'/layout-quote.hwpx'));assert.match(await hwpx.file('Contents/section0.xml').async('string'),/검증용 문서 편집 솔루션/)
 console.log('PASS all 19 cards, native preview, selected-context shortcut and actual dual output')
 for(const width of [360,390,430]){
  await page.setViewportSize({width,height:844})
  await page.locator('#templates').click();await page.locator('#templateSearch').fill('비밀유지계약서');await page.locator('.professional-template-thumb').click()
  const result=await page.evaluate(()=>{const d=document.querySelector('#modal'),p=document.querySelector('#professionalFullPreview');return {view:innerWidth,doc:document.documentElement.scrollWidth,modal:d.scrollWidth,width:d.clientWidth,preview:p.scrollWidth,pwidth:p.clientWidth}})
  assert.ok(result.doc<=result.view+2,JSON.stringify(result));assert.ok(result.modal<=result.width+2,JSON.stringify(result));assert.ok(result.preview<=result.pwidth+2,JSON.stringify(result))
  await page.screenshot({path:out+'/template-mobile-'+width+'.png'})
  await page.locator('#closeModal').click()
  console.log('PASS gallery and full preview '+width+'px')
 }
 assert.deepEqual(errors,[]);console.log('PASS no uncaught page errors')
}finally{await browser.close()}
