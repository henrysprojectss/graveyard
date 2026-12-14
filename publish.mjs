import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {measure} from './metrics.mjs'
import {eligible,minimumFDV} from './eligibility.mjs'
const read=name=>JSON.parse(readFileSync(name,'utf8'))
const data=read('history.json')
const registry=read('registry.json')
const details=read('details.json')
const pools={}
const heroes=[]
for(const [address,raw] of Object.entries(data.pools)){
  const d=registry[raw.mint]
  if(!eligible(raw.token)||d?.pool!==address) continue
  const m=measure(raw,data.day)
  delete m.token.image
  pools[address]=m
  const facts=details[address]?.day===data.day?details[address]:{}
  heroes.push({
    mint:d.mint,pool:address,symbol:d.symbol,quote:d.quote,dex:d.dex,created:d.created,
    slug:d.slug,portrait:d.portrait,fallback:d.fallback,
    holders:facts.holders??null
  })
}
if(!heroes.length)throw Error('Empty candidate set')
const snapshot={day:data.day,asOf:data.asOf,minimumFDV,pools,heroes}
writeFileSync('activity.js.tmp','const snapshot = '+JSON.stringify(snapshot)+'\n')
renameSync('activity.js.tmp','activity.js')
console.log('Screened in',heroes.length,'qualified',Object.values(pools).filter(m=>m.qualified).length)
