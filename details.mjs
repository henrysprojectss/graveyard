import {get} from './provider.mjs'
import {measure} from './metrics.mjs'
import {readFileSync,existsSync,writeFileSync,renameSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const details=existsSync('details.json')?read('details.json'):{}
const queue=Object.values(read('registry.json')).filter(({pool,mint})=>{
 const path='.cache/'+pool
 if(!existsSync(path))return false
 const row=read(path)
 return row.mint===mint && row.day===Math.floor(Date.now()/86400000)*86400 &&
   details[pool]?.day!==row.day && measure(row,row.day).qualified
})
let next=0
async function query(path){
 for(let i=0;i<3;i++){
  const time=Math.max(next,Date.now())
  next=time+400
  await wait(time-Date.now())
  try{return await get(path)}catch(e){
   if(/40[13]/.test(e.message))throw e
   if(i===2)return null
   await wait(e.message.includes('429')?30000:1800)
  }
 }
}
async function worker(){
 while(queue.length){
  const {pool,mint}=queue.shift()
  const token=await query('tokens/'+mint+'/info')
  const holders=token?.attributes.address===mint?token.attributes.holders?.count:null
  details[pool]={day:read('.cache/'+pool).day,holders:holders??null}
  writeFileSync('details.tmp',JSON.stringify(details))
  renameSync('details.tmp','details.json')
 }
}
console.log('Updating stories',queue.length)
await Promise.all(Array.from({length:4},worker))
