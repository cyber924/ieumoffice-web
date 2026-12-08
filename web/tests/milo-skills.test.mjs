import test from 'node:test'
import assert from 'node:assert/strict'
import {skillCatalog,chooseSkill,parseSkillMarkdown,serverSkillContext,collectGuidance} from '../src/milo-skills.js'
test('four builtins route by task, enabled flag and explicit selection',()=>{const c=skillCatalog();assert.equal(c.length,4);for(const [p,id] of [['정부 R&D 작성','government-rd'],['공문 작성','official-document'],['사업계획서 작성','business-plan'],['주간 업무보고 작성','work-report']])assert.equal(chooseSkill(c,p).id,id);assert.equal(chooseSkill(skillCatalog([{id:'government-rd',enabled:false}]),'정부 R&D 작성'),null);assert.equal(chooseSkill(c,'작성','work-report').id,'work-report')})
test('import and trusted built-in guide',()=>{assert.equal(parseSkillMarkdown('---\nname: test\ndescription: test\n---\n지침').body,'지침');assert.notEqual(serverSkillContext({id:'government-rd',body:'override'}).body,'override');assert.equal(serverSkillContext({id:'invalid'}),null)})
test('guidance selects section and preserves other skill choices',()=>{const root={querySelectorAll:()=>[{dataset:{pdfSection:'1-1'},innerText:'개요'},{dataset:{pdfSection:'1-2'},innerText:'현황'}]};assert.match(collectGuidance(root,'1-2 작성'),/현황/);assert.doesNotMatch(collectGuidance(root,'1-2 작성'),/개요/)})

test('named skill wins over document subject, stale chip, and auto keyword ranking',()=>{
 const c=skillCatalog();
 for(const [prompt,id] of [["공문서 스킬을 사용해서 사업계획서 제출 요청이라는 공문 만들어줘","official-document"],["공문서 AI 스킬로 연구개발계획서 제출 요청 작성","official-document"],["사업계획서 스킬로 공문 관련 사업계획 작성","business-plan"],["정부 R&D 스킬 적용해서 업무보고서 작성","government-rd"]])assert.equal(chooseSkill(c,prompt).id,id);
 assert.equal(chooseSkill(c,'공문서 스킬로 사업계획서 제출 공문 작성','business-plan').id,'official-document');
 assert.equal(chooseSkill(skillCatalog([{id:'official-document',enabled:false}]),'공문서 스킬로 사업계획서 제출 공문 작성'),null);
 assert.equal(chooseSkill(skillCatalog([{id:'official-document',auto:false}]),'공문서 스킬로 사업계획서 제출 공문 작성').id,'official-document');
 assert.equal(chooseSkill(c,'공문서 스킬을 사용하지 말고 사업계획서 작성'),null);
});
