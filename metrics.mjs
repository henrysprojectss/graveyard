const D=86400
const sum=xs=>xs.reduce((a,b)=>a+b,0)
export function measure({daily,traders,at,token},day) {
  const first=daily[0]?.[0]
  const result={first,at,traders,token,lift:null,score:null,crossing:null,qualified:null}
  if(daily.length<30 || daily.at(-1)[0]!==day-D ||
    daily.some(([t,v],i)=>t!==first+i*D || t%D!==0 || !Number.isFinite(v) || v<0)) return result
  const days=daily.map(row=>row[1])
  const high=Math.max(...days)
  result.high=high
  result.highDate=first+days.indexOf(high)*D
  let peak=0,previous=null,crossing=null
  for(let i=30;i<=days.length;i++){
    const recent=sum(days.slice(i-30,i))
    const end=first+(i-1)*D
    if(recent>peak){
      peak=recent
      result.peakEnd=end
    }
    const qualified=peak>0 ? recent<=peak*0.1 : null
    if(!qualified) crossing=null
    else if(previous===false) crossing=end
    Object.assign(result,{peak,recent,qualified,crossing,ratio:peak>0?recent/peak:null})
    previous=qualified
  }
  // 5% of the strongest 30-day window's daily average, without rounding.
  result.activeThreshold=Math.max(10000,peak/600)
  result.lastActiveDay=daily.findLast(([,v])=>v>=result.activeThreshold)?.[0] ?? null
  const volume=days.at(-1)
  const average=days.length>=31 ? sum(days.slice(-31,-1))/30 : null
  Object.assign(result,{volume,average})
  if(average>0){
    result.lift=volume/average
    if(result.qualified && volume>=1000 && result.lift>=2 && (traders==null || traders>=10))
      result.score=result.lift
  }
  return result
}
