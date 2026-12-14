import {eligible} from './eligibility.mjs'
import {get} from './provider.mjs'
import {writeFileSync,renameSync} from 'node:fs'
const platforms=new Map((await get('list?include_platform=true',true)).map(c=>[c.id,c.platforms?.solana]))
const matches=new Map()
let scanned=0
for(let page=1;;page++){
 const rows=await get('markets?vs_currency=usd&category=solana-meme-coins&order=id_asc&per_page=250&page='+page,true)
 scanned+=rows.length
 for(const c of rows){
   const mint=platforms.get(c.id)
   if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)||!eligible({ath:c.ath,supply:c.total_supply}) || !c.ath_date || !Number.isFinite(c.ath_change_percentage))continue
   matches.set(mint,{mint,id:c.id,symbol:c.symbol.toUpperCase(),image:c.image,ath:c.ath,supply:c.total_supply,drawdown:c.ath_change_percentage,peakDate:c.ath_date,updated:c.last_updated})
 }
 if(rows.length<250)break
}
if(!matches.size)throw Error('Empty discovery response')
console.log(scanned,'screened',matches.size,'above threshold')
writeFileSync('screen.tmp',JSON.stringify([...matches.values()]))
renameSync('screen.tmp','screen.json')
