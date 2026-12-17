import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const {pick,ideas,forms,weights}=Function(readFileSync('app/src/main/assets/bank.js','utf8')+';return {pick,ideas,forms,weights}')()
test('bank shape and prompts',()=>{
 assert.equal(ideas.length,10);assert.equal(forms.length,8)
 assert.equal(weights.length,10);assert(weights.every(row=>/^[1-3]{8}$/.test(row)))
 assert(!JSON.stringify([ideas,forms]).includes('글감'))
})
test('avoid previous pair and current form across year boundary',()=>{
 for(let i=0;i<10;i++)for(let f=0;f<8;f++)for(let n=0;n<100;n++){
  let res=pick('2027-01-01',{'2026-12-31':{i,f,done:true}},{em:['a'],note:'n'},i,(f+1)%8)
  assert.equal(res.i,i);assert(![f,(f+1)%8].includes(res.f));assert(res.form)
 }
})
test('keyword only and reroll',()=>{
 for(let n=0;n<1000;n++){
  let res=pick('2026-12-01',{},{em:[],note:''},-1,1)
  assert(![1,4,6,7,8].includes(res.i));assert(res.idea&&res.form)
 }
})
