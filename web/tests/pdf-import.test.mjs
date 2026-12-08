import test from 'node:test'
import assert from 'node:assert/strict'
import {structurePage} from '../src/pdf-import.js'
const viewport={convertToViewportPoint:(x,y)=>[x,y]}
const item=(str,x,y)=>({str,width:str.length*5,height:10,transform:[1,0,0,10,x,y]})
test('PDF ruled grid preserves merged header, blank cells and section guidance',()=>{
 const p=structurePage([item('1-1. 연구개발의 개요',10,15),item('최종 목표',15,42),item('항목',15,62),item('작성요령(제출 시 삭제할 것)',10,85),item('1-1. 연구개발의 개요',10,100),item('용도를 제시',10,115),item('1-2. 국내외 현황',10,130)],viewport,[{"h":true,"k":30,"a":10,"b":110},{"h":true,"k":50,"a":10,"b":110},{"h":true,"k":70,"a":10,"b":110},{"h":false,"k":10,"a":30,"b":70},{"h":false,"k":60,"a":50,"b":70},{"h":false,"k":110,"a":30,"b":70}])
 assert.equal(p.tableCount,1);const t=p.blocks.find(b=>b.type==='table');assert.equal(t.rows[0][0].colspan,2);assert.equal(t.rows[1][1].text,'');assert.match(p.blocks.find(b=>b.type==='guidance').text,/용도를 제시/);assert.ok(p.blocks.find(b=>b.type==='heading'&&b.section==='1-2'))
})
