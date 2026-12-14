import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {eligible} from './eligibility.mjs'
const read=name=>JSON.parse(readFileSync(name,'utf8'))
const s=JSON.parse(readFileSync('activity.js','utf8').split('const snapshot = ')[1])
const {pools,heroes}=s
const cache=read('history.json')
const candidates=read('screen.json')
assert.equal(cache.day,s.day)
assert.equal(new Set(heroes.map(d=>d.mint)).size,heroes.length)
assert.equal(new Set(heroes.map(d=>d.pool)).size,heroes.length)
let qualified=0,unknown=0,missing=0,fallback=0,trending=0
for(const hero of heroes){
 const {pool,mint}=hero
 const m=pools[pool]
 assert.ok(eligible(m.token))
 assert.ok(candidates.some(c=>c.mint===mint&&c.id===m.token.id))
 assert.equal(cache.pools[pool].mint,mint)
 if(m.qualified===null){unknown++;continue}
 const list=cache.pools[pool].daily
 assert.equal(list.at(-1)[0],s.day-86400)
 const rolling=list.slice(29).map((_,i)=>list.slice(i,i+30).reduce((sum,row)=>sum+row[1],0))
 assert.equal(m.peak,Math.max(...rolling))
 assert.equal(m.recent,rolling.at(-1))
 assert.equal(m.qualified,m.recent<=m.peak*.1)
 if(!m.qualified)continue
 qualified++
 if(m.score!=null)trending++
 if(hero.fallback)fallback++
 const threshold=Math.max(10000,m.peak/30*0.05)
 assert.equal(m.lastActiveDay,list.filter(([,v])=>v>=threshold).at(-1)?.[0]??null)
 if(hero.holders==null||!hero.portrait)missing++
 if(hero.portrait)assert.ok(existsSync('tokens/'+hero.portrait))
}
console.log({candidates:candidates.length,tracked:heroes.length,qualified,trending,unknown,missing,fallback})
