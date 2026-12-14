import test from 'node:test'
import assert from 'node:assert/strict'
import {measure} from './metrics.mjs'
const D=86400
function run(volumes,traders=10){
  return measure({daily:volumes.map((v,i)=>[i*D,v]),traders},volumes.length*D)
}
const days=(n,v)=>Array(n).fill(v)
test('peak beyond 180 days, ties, inclusive threshold and exit',()=>{
 const history=[...days(31,100),...days(200,10)]
 const m=run(history)
 assert.equal(m.highDate,0)
 assert.equal(m.peakEnd,29*D)
 assert.equal(m.ratio,0.1)
 assert.equal(m.crossing,60*D)
 assert.equal(run([...history,11]).qualified,false)
 assert.equal(run([...history,11]).crossing,null)
 assert.equal(run([...history,11,9]).crossing,232*D)
})
test('zero volume, short history and missing coverage',()=>{
 assert.equal(run(days(29,10)).qualified,null)
 assert.equal(run(days(40,0)).qualified,null)
 assert.equal(run([10,...days(30,0)]).qualified,true)
 assert.equal(run([null,...days(30,1)]).qualified,null)
 assert.equal(measure({daily:[[0,1],[2*D,1]]},3*D).qualified,null)
})
test('daily lift excludes the latest day',()=>{
 const history=[...days(30,10000),...days(30,500),1000]
 assert.equal(run(history).score,2)
 assert.equal(run(history,9).score,null)
 assert.equal(run(history,null).score,2)
 assert.equal(run([...history,999]).score,null)
 assert.equal(run([...days(30,10000),...days(30,0),1000]).score,null)
})
import {eligible} from './eligibility.mjs'
test('strict valuation threshold and missing data',()=>{
  assert.equal(eligible({ath:0.35,supply:100000000}),false)
  assert.equal(eligible({ath:0.350001,supply:100000000}),true)
  assert.equal(eligible({ath:5}),false)
  assert.equal(eligible({ath:Infinity,supply:5}),false)
})
test('last active day uses the larger threshold, inclusive and most recent',()=>{
  assert.equal(run(days(30,9999)).lastActiveDay,null)
  assert.equal(run([...days(30,10000),9999]).lastActiveDay,29*D)
  const result=run([...days(30,400000),10000,20000,19999])
  assert.equal(result.activeThreshold,20000)
  assert.equal(result.lastActiveDay,31*D)
  assert.equal(run(days(29,50000)).lastActiveDay,undefined)
})
