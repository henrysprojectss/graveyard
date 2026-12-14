import {heroes,get} from './provider.mjs'
import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
const screen=JSON.parse(readFileSync('screen.json'))
const registry=existsSync('registry.json')?JSON.parse(readFileSync('registry.json')):{}
for(const d of heroes)registry[d.mint]??=d
const missing=screen.filter(c=>!registry[c.mint])
const valid=s=>/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)
function pin(c,p){
 if(!p||p.relationships.base_token.data.id!=='solana_'+c.mint)return
 const {address:pool,pool_created_at:created,name}=p.attributes
 if(!valid(pool)||!Number.isFinite(Date.parse(created)))return
 const quote=name.split(' / ')[1]?.split(' ')[0]||'pair'
 const dex=p.relationships.dex.data.id.replaceAll('_',' ').replace(/^./,s=>s.toUpperCase())
 registry[c.mint]={mint:c.mint,pool,created,symbol:c.symbol,quote,dex,slug:c.id}
}
for(let i=0;i<missing.length;i+=30){
 const batch=missing.slice(i,i+30)
 const res=await get('tokens/multi/'+batch.map(c=>c.mint).join(',')+'?include=top_pools')
 for(const c of batch){
  const token=res.data.find(t=>t.attributes.address===c.mint)
  if(token?.attributes.coingecko_coin_id && token.attributes.coingecko_coin_id!==c.id)continue
  const first=token?.relationships.top_pools.data[0]?.id
  pin(c,res.included?.find(p=>p.id===first))
 }
}
for(const c of missing.filter(c=>!registry[c.mint])){
 const pools=await get('tokens/'+c.mint+'/pools')
 pin(c,pools.find(p=>p.relationships.base_token.data.id==='solana_'+c.mint))
}
writeFileSync('registry.tmp',JSON.stringify(registry))
renameSync('registry.tmp','registry.json')
console.log('Pinned',screen.filter(c=>registry[c.mint]).length)
