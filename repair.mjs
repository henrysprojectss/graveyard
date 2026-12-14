import {get} from './provider.mjs'
import fs from 'node:fs'
const data=JSON.parse(fs.readFileSync('history.json'))
const D=86400
for(const [pool,row] of Object.entries(data.pools)){
 const series=new Map(row.daily)
 for(const [i,[t]] of row.daily.entries()){
   if(i===0||series.has(t-D))continue
   const result=await get('pools/'+pool+'/ohlcv/day?currency=usd&include_empty_intervals=true&limit=180&before_timestamp='+(Math.min(data.day,t+30*D)-1))
   for(const [time,,,,,v] of result.attributes.ohlcv_list){
     if(time<t&&time>row.daily[i-1][0]&&time%D===0&&Number.isFinite(v)&&v>=0)series.set(time,v)
   }
 }
 if(series.size>row.daily.length){
   console.log(row.token.symbol,series.size-row.daily.length)
   row.daily=[...series].sort((a,b)=>a[0]-b[0])
   fs.writeFileSync('.cache/'+pool,JSON.stringify(row))
 }
}
fs.writeFileSync('daily.tmp',JSON.stringify(data))
fs.renameSync('daily.tmp','history.json')
