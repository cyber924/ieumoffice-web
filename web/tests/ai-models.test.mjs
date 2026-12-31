import test from 'node:test'
import assert from 'node:assert/strict'
import {AI_MODELS,validModel,loadModelPreferences,normalizeModel} from '../src/ai-models.js'
test('model catalog is provider scoped and keeps server defaults',()=>{
 for(const [provider,models] of Object.entries(AI_MODELS)){
  assert.equal(validModel(provider,''),true)
  for(const [id] of models)assert.equal(validModel(provider,id),true)
 }
 assert.equal(validModel('gpt','gemini-3.8-flash'),false)
 assert.equal(validModel('claude','https://example.org'),false)
 assert.equal(validModel('other',''),false)
})
test('preferences reject stale and malformed choices',()=>{
 assert.deepEqual(loadModelPreferences({getItem:()=>JSON.stringify({gpt:'gpt-6.2-sol',gemini:'bad',claude:'claude-haiku-5-5'})}),{gpt:'gpt-6.2-sol',gemini:'',claude:'claude-haiku-5-5'})
 assert.deepEqual(loadModelPreferences({getItem:()=>'{'}),{gpt:'',gemini:'',claude:''})
})

test('legacy Gemini Flash selections migrate to Flash-Lite without changing other providers',()=>{
 assert.equal(AI_MODELS.gemini[0][0],'gemini-3.5-flash-lite')
 assert.equal(new Set(AI_MODELS.gemini.map(([id])=>id)).size,AI_MODELS.gemini.length)
 for(const id of ['gemini-3.6-flash','gemini-3.8-flash']){
  assert.equal(validModel('gemini',id),true)
  assert.equal(normalizeModel('gemini',id),'gemini-3.5-flash-lite')
  assert.equal(loadModelPreferences({getItem:()=>JSON.stringify({gemini:id})}).gemini,'gemini-3.5-flash-lite')
  assert.equal(validModel('gpt',id),false)
 }
 assert.equal(normalizeModel('gemini','gemini-3.5-flash'),'gemini-3.5-flash')
 assert.equal(normalizeModel('claude','claude-haiku-5-5'),'claude-haiku-5-5')
})
