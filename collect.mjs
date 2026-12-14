import {get} from './provider.mjs'
import {writeFileSync,readFileSync,renameSync,existsSync,mkdirSync} from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'
if(!process.argv.includes('--resume')){
  await import('./discover.mjs')
  await import('./pools.mjs')
}
mkdirSync('.cache',{recursive:true})
const registry=JSON.parse(readFileSync('registry.json'))
const screen=JSON.parse(readFileSync('screen.json'))
const heroes=screen.filter(c=>registry[c.mint] && eligible(c)).map(c=>({...registry[c.mint],token:c}))
const D=86400, now=Date.now(),day=Math.floor(now/86400000)*D
const prior=!existsSync('history.json') || process.argv.includes('--backfill') ? {} : JSON.parse(readFileSync('history.json','utf8'))
const cache={day,asOf:new Date(now).toISOString(),pools:{}}
let nextRequest=0
async function fetchData(...args){
  for(let i=0;i<3;i++){
    const time=Math.max(Date.now(),nextRequest)
    nextRequest=time+240
    await pause(time-Date.now())
    try{return await get(...args)}catch(e){
      if(i===2 || /40[13]/.test(e.message)) throw e
      await pause(e.message.includes('429')?30000:2000*(i+1))
    }
  }
}
async function collect({pool,mint,symbol,created,token}){
  const file='.cache/'+pool
  if(process.argv.includes('--resume') && existsSync(file)){
    const cached=JSON.parse(readFileSync(file))
    if(cached.day===day && cached.mint===mint){cache.pools[pool]=cached;return}
  }
  const root='pools/'+pool
  const start=Math.max(Date.UTC(2021,8,1)/1000,Math.floor(Date.parse(created)/86400000)*D)
  const saved=prior.version===2 && prior.pools[pool]?.mint===mint ? prior.pools[pool].daily : []
  const series=new Map(saved)
  const gap=saved.findIndex(([t],i)=>i>0 && t!==saved[i-1][0]+D)
  const stop=gap>0 ? saved[gap-1][0] : saved.length ? Math.max(start,saved.at(-1)[0]-D) : start
  for(let end=day;end>stop;end-=170*D){
    const limit=Math.min(180,(end-stop)/D+3)
    const data=await fetchData(root+'/ohlcv/day?currency=usd&include_empty_intervals=true&limit='+limit+'&before_timestamp='+(end-1))
    for(const [t,,,,,v] of data.attributes.ohlcv_list){
      if(t>=start && t<day && t%D===0 && Number.isFinite(v) && v>=0)series.set(t,v)
    }
  }
  const daily=[...series].sort((a,b)=>a[0]-b[0])
  const info=await fetchData(root)
  if(info.attributes.address!==pool || info.relationships.base_token.data.id!=='solana_'+mint)throw Error('Pool mismatch')
  const row={day,mint,daily,token,traders:info.attributes.transactions?.h24?.unique_traders??null,at:new Date().toISOString()}
  writeFileSync(file,JSON.stringify(row))
  cache.pools[pool]=row
}
const queue=[...heroes]
let completed=0
async function worker(){
  while(queue.length){
    const d=queue.shift()
    try{await collect(d)}catch(e){
      if(!/HTTP 404/.test(e.message))throw e
      console.warn('Pool unavailable',d.symbol)
    }
    if(++completed%50===0)console.log(completed,'of',heroes.length)
  }
}
await Promise.all(Array.from({length:8},worker))
if(!Object.keys(cache.pools).length)throw Error('No verified pools')
cache.version=2
writeFileSync('daily.tmp',JSON.stringify(cache))
renameSync('daily.tmp','history.json')
if(!process.argv.includes('--data-only')){
  await import('./repair.mjs')
  execFileSync('python3',['portraits.py'],{stdio:'inherit'})
  await import('./details.mjs')
  await import('./publish.mjs')
}
