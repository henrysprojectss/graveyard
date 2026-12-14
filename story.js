const records = snapshot.heroes
function date(iso) {
  return new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
}
function ledger(data) {
  const fdv = new Intl.NumberFormat('en-US', {notation:'compact', maximumFractionDigits:2}).format(data.ath * data.supply)
  const m = snapshot.pools[data.pool]
  const last = m.lastActiveDay != null ? dayLabel(m.lastActiveDay) : m.activeThreshold == null ? 'Unavailable' : 'None observed'
  return [date(data.created),last,'$'+data.ath.toLocaleString('en-US',{maximumSignificantDigits:7}),'≈ $'+fdv,Math.abs(data.drawdown).toFixed(2)+'%']
}
const dialog = document.querySelector('dialog')
const labels = ['Pool created','Last active day','Peak price','Peak valuation (FDV)','Drawdown from peak']
function revival(m) {
  if (!Number.isFinite(m.score) || m.score <= 0 || !Number.isFinite(m.ratio)) return null
  return [m.score.toFixed(1)+'× usual daily volume',percent(m.ratio)+' of peak 30-day volume']
}
function openStory(card,data) {
    copy.textContent='Copy story link'
    manual.hidden=true
    const m=snapshot.pools[data.pool]
    const values = ledger(data)
    const name = card.querySelector('h2').textContent
    dialog.querySelector('img').className = card.querySelector('img').className
    const portrait=card.querySelector('img').getAttribute('src')
    if(portrait)dialog.querySelector('img').src=portrait
    else dialog.querySelector('img').removeAttribute('src')
    dialog.querySelector('#title').style.fontSize = Math.max(4.2,Math.min(9,60/(name.length+1)))+'cqw'
    dialog.querySelector('#title').textContent = '$'+name
    dialog.querySelector('#venue').textContent = card.querySelector('p').textContent
    dialog.querySelector('dl').innerHTML = labels.map((label,j)=>
      `<div><dt>${label}</dt><dd>${values[j]}</dd></div>`).join('')
    dialog.querySelector('#tribute').textContent = data.holders == null ? 'Holder count unavailable' : 'Remembered by '+data.holders.toLocaleString('en-US')+' holders'
    const activity = 'Active day threshold: '+usd(m.activeThreshold)+' in daily volume.'
    dialog.querySelector('#story').textContent =
      'Peak day: '+usd(m.high)+' on '+dayLabel(m.highDate)+'. Best 30 days: '+usd(m.peak)+' from '+dayLabel(m.peakEnd-29*86400)+' to '+dayLabel(m.peakEnd)+'. '+activity
    const comparison=revival(m)
    if(comparison){
      const lead=document.createElement('b')
      lead.textContent=dayLabel(snapshot.day-86400)+' UTC · '+usd(m.volume)+' traded · '+comparison.join(' · ')
      dialog.querySelector('#story').prepend(lead)
    }
    dialog.querySelector('#basis').textContent = 'Price peak · '+date(data.peakDate)+' · Estimated FDV at that price uses supply reported '+date(data.updated)+'.'
    const urls = [card.dataset.source,card.dataset.source+'#:~:text=Transactions,Holders',
      'https://www.coingecko.com/en/coins/'+data.slug]
    dialog.querySelectorAll('nav a').forEach((a,j)=>{a.href=urls[j]})
    dialog.querySelector('#stats').open=false
    dialog.querySelector('.volume').replaceChildren()
    describe(dialog,data)
    dialog.showModal()
    playHand()
    dialog.scrollTop=0
}
function closeStory(){
  dialog.close()
  if(history.state?.fromGallery) history.back()
  else history.replaceState(null,'',location.href.split('#')[0])
}
dialog.querySelector('.close').onclick=closeStory
dialog.oncancel=e=>{e.preventDefault();closeStory()}
dialog.onclick=e=>{if(e.target===dialog)closeStory()}

const gallery = document.querySelector('section')
const size = document.querySelector('#size')
const numbers = document.querySelector('#numbers')
const template = document.querySelector('#hero')

const sort = document.querySelector('#sort')
const usd = n => Number.isFinite(n) ? n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}) : 'Unavailable'
const percent = n => n>0 && n<0.00005 ? '<0.01%' : n<1 && n>0.99995 ? '>99.99%' : (100*n).toFixed(2)+'%'
const utc = iso => date(iso)+' '+iso.slice(11,16)+' UTC'
const dayLabel = seconds => date(seconds*1000)
for(const d of records) Object.assign(d,snapshot.pools[d.pool]?.token)
const qualified = records.filter(d=>snapshot.pools[d.pool]?.qualified===true)
const unknown = records.filter(d=>snapshot.pools[d.pool]?.qualified==null).length
const rankings = {
  score:(d,m)=>m.score,
  crossing:(d,m)=>m.crossing,
  fdv:d=>d.ath!=null && d.supply!=null ? d.ath*d.supply : null,
  ath:d=>d.ath,
  holders:d=>d.holders,
  drop:(d,m)=>1-m.ratio,
  peak:(d,m)=>m.peak
}
function rankValue(key,d) {
  const n = rankings[key](d,snapshot.pools[d.pool])
  return Number.isFinite(n) ? n : -Infinity
}
function ordered(key = sort.value) {
  return [...qualified].sort((a,b)=>rankValue(key,b)-rankValue(key,a)
    || a.symbol.localeCompare(b.symbol) || a.mint.localeCompare(b.mint))
}

// Resolve category leaders once across the entire snapshot, before pagination.
const awards = new Map()
const categories = {
  score: ['Trending','again','#55f6df'],
  crossing: ['Most recently','buried','#ffda19'],
  fdv: ['Highest peak','FDV (est.)','#ff9d43'],
  ath: ['Highest','peak price','#caabff'],
  holders: ['Most','holders','#ff86c8'],
  drop: ['Biggest','volume drop','#ff8276'],
  peak: ['Most traded','at peak','#74ccff']
}
for (const key of Object.keys(categories)) {
  const winner = ordered(key)[0]
  if (!winner || !Number.isFinite(rankValue(key,winner))) continue
  if (!awards.has(winner.mint)) awards.set(winner.mint,[])
  awards.get(winner.mint).push(key)
}

function addAwards(card,data) {
  const keys = awards.get(data.mint)
  if (!keys) return
  const [first,second,color] = categories[keys[0]]
  const label = first+' '+second
  card.insertAdjacentHTML('beforeend',`
    <svg class="sash" role="img" aria-label="${label}" viewBox="0 0 200 200">
      <g stroke="#080c06" stroke-width="3" stroke-linejoin="round" fill="${color}">
        <path d="M2 18Q4 3 21 3L40 18ZM182 198Q197 196 197 179L182 160Z"/>
        <path fill="#0008" d="M2 18Q4 3 21 3L40 18ZM182 198Q197 196 197 179L182 160Z"/>
        <path d="M14 6Q17 3 22 3H89Q97 3 103 9L191 97Q197 103 197 111V178Q197 183 194 186Z"/>
        <path fill="#0003" stroke="none" d="M14 6Q17 3 22 3H89Q97 3 103 9L112 18H26ZM182 174V88L191 97Q197 103 197 111V178Q197 183 194 186Z"/>
        <path fill="none" stroke="#fff7" stroke-width="2" d="M31 17H103M183 97V169"/>
      </g>
      <g transform="translate(125 75) rotate(45)" fill="#080c06" text-anchor="middle">
        <text y="-2" font-size="${first.length>11?20:23}">${first}</text>
        <text y="22" font-size="23">${second}</text>
      </g>
    </svg>`)
  // Keep simultaneous wins readable without covering the portrait.
  for(const key of keys.slice(1)){
    const [a,b,fill]=categories[key]
    const tag=document.createElement('div')
    tag.className='additional-award'
    tag.style.backgroundColor=fill
    tag.textContent=a+' '+b
    card.append(tag)
  }
}
function extra(data,m) {
  switch(sort.value){
    case 'score': return m.score ? 'Trending again · '+m.score.toFixed(2)+'×' : ''
    case 'crossing': return m.crossing ? 'Buried '+dayLabel(m.crossing) : 'Crossing unknown'
    case 'fdv': return 'Peak FDV '+ledger(data)[3]
    case 'ath': return 'Peak price '+ledger(data)[2]
    case 'holders': return data.holders==null ? 'Holders unknown' : data.holders.toLocaleString('en-US')+' holders'
    case 'drop': return percent(1-m.ratio)+' volume drop'
    default: return ''
  }
}
function describe(card,data){
  const m=snapshot.pools[data.pool]
  const lift=m.lift==null ? 'No baseline' : m.lift.toFixed(2)+'× avg'
  const items=[extra(data,m),
    '30d '+usd(m.recent)+' · '+percent(m.ratio)+' of peak',
    'Peak 30d '+usd(m.peak),dayLabel(snapshot.day-86400).split(' ').slice(0,2).join(' ')+' · '+usd(m.volume)+' · '+lift,
    m.traders==null?'Trader count unavailable':m.traders.toLocaleString('en-US')+' traders · rolling 24h',
    utc(m.at)]
  for(const text of items.filter(Boolean)){
    const line=document.createElement('div')
    line.textContent=text
    card.querySelector('.volume').append(line)
  }
}
document.querySelector('#coverage').textContent='CoinGecko Pro · All available daily history for each linked pool through '+dayLabel(snapshot.day-86400)+' UTC. A complete 30-day window and a positive peak are required. '+unknown+' unclassified.'
document.querySelector('#fresh').textContent='Saved '+utc(snapshot.asOf)+'. Trader counts cover the latest rolling 24 hours at collection. Holder counts are sampled during the daily refresh. Estimated FDV uses the token price high and reported supply.'
for(const d of [...records].sort((a,b)=>a.symbol.localeCompare(b.symbol))){
  const m=snapshot.pools[d.pool]
  const row=document.querySelector('#history tbody').insertRow()
  const values=[d.symbol,m.first==null?'—':dayLabel(m.first),m.high==null?'—':usd(m.high)+' · '+dayLabel(m.highDate),
    m.peakEnd?usd(m.peak)+' · '+dayLabel(m.peakEnd):'—',
    m.ratio==null?'—':usd(m.recent)+' · '+percent(m.ratio),
    ledger(d)[2]+' · '+date(d.peakDate),ledger(d)[3]]
  for(const value of values)row.insertCell().textContent=value
}
sort.onchange=()=>render(1,false)

function render(page, focus = true) {

  const items = ordered()
  document.querySelector('.pages').hidden = !items.length
  const count = Math.min(21,Number(size.value) || 9)
  const start = (page - 1) * count
  const pages = Math.ceil(items.length / count)
  const heroes = items.slice(start, start + count)
  gallery.replaceChildren(...heroes.map(data => {
    const card = template.content.firstElementChild.cloneNode(true)
    card.dataset.source = 'https://www.geckoterminal.com/solana/pools/' + data.pool
    const image = card.querySelector('img')
    if (data.symbol === 'FARTCOIN') image.className = 'wide'
    if(data.portrait) image.src = 'tokens/' + data.portrait
    if (data.fallback) image.title = 'CoinGecko portrait · mint image unavailable'
    const title = card.querySelector('h2')
    title.textContent = data.symbol
    if (data.symbol.length > 11) title.style.fontSize = '12cqw'
    else if (data.symbol.length > 6) title.style.fontSize = (140 / data.symbol.length)+'cqw'
    const dot = document.createElement('span')
    dot.textContent = '•'
    card.querySelector('p').append(data.symbol+'/'+data.quote+' ',dot,' '+data.dex)
    addAwards(card,data)
    const comparison=revival(snapshot.pools[data.pool])
    if(comparison){
      const insight=document.createElement('div')
      insight.className='revival'
      const lift=document.createElement('b')
      lift.textContent=comparison[0]
      insight.append(lift,comparison[1])
      card.querySelector('strong').before(insight)
    }
    card.dataset.mint=data.mint
    card.onclick = () => {
      history.pushState({fromGallery:true},'', '#story='+data.mint)
      syncStory()
    }
    return card
  }))
  numbers.replaceChildren()
  const first = Math.max(1,Math.min(page-1,pages-2))
  for (let n = 1; n <= pages; n++) {
    if(n!==1 && n!==pages && (n<first || n>=first+3)){
      if(n===first-1 || n===first+3) numbers.append('…')
      continue
    }
    const button = document.createElement('button')
    button.textContent = n
    button.setAttribute('aria-label','Page '+n)
    if (page === n) button.setAttribute('aria-current','page')
    button.onclick = () => render(n)
    numbers.append(button)
  }
  document.querySelector('output').textContent = (start+1)+'–'+(start+heroes.length)+' of '+items.length
  if (focus && items.length) {
    gallery.firstElementChild.focus({preventScroll:true})
    gallery.scrollIntoView({block:'start'})
  }
}
size.onchange = () => render(1)
render(1,false)

const copy=document.querySelector('#copy')
const manual=document.querySelector('#link')
const notice=document.querySelector('#notice')
copy.onclick=async()=>{
  const url=location.href
  try{
    await navigator.clipboard.writeText(url)
    if(location.href===url) copy.textContent='Link copied!'
  }catch{
    if(location.href!==url)return
    manual.value=url
    manual.hidden=false
    manual.select()
    if(document.execCommand('copy')){
      manual.hidden=true
      copy.textContent='Link copied!'
      copy.focus()
    }else copy.textContent='Select and copy below'
  }
}

function syncStory(){
  notice.hidden=true
  if(dialog.open)dialog.close()
  if(!location.hash.startsWith('#story='))return
  const mint=location.hash.slice(7)
  const items=ordered()
  const index=items.findIndex(d=>d.mint===mint)
  if(index<0){
    notice.textContent=records.some(d=>d.mint===mint)
      ? 'This pool is outside the current gallery. Browse the latest stories below.'
      : 'This story is unavailable. Browse the latest stories below.'
    notice.hidden=false
    history.replaceState(null,'',location.href.split('#')[0])
    return
  }
  const currentCard=()=>Array.from(gallery.children).find(c=>c.dataset.mint===mint)
  if(!currentCard()) render(Math.floor(index/Number(size.value))+1,false)
  if(document.documentElement.classList.contains('loading'))return
  const card=currentCard()
  card.focus({preventScroll:true})
  if(!history.state?.fromGallery) card.scrollIntoView({block:'center'})
  openStory(card,items[index])
}
window.addEventListener('hashchange',syncStory)
window.addEventListener('DOMContentLoaded', async () => {
  syncStory() // Select the linked story's page before collecting portraits.
  const loader=document.querySelector('#loader')
  const meter=loader.querySelector('progress')
  const artwork=['night.svg','hill.svg','west.svg','east.svg','bone.svg','skull.svg','ledger.png','tombstone.png']
  const images=artwork.map(file=>{
    const image=new Image()
    image.src='art/'+file
    return image
  })
  images.push(...gallery.querySelectorAll('img[src]'))
  const tasks=[...document.fonts].map(font=>font.load())
  for(const image of images){
    image.loading='eager'
    tasks.push(image.decode().catch(()=>{
      if(image.isConnected && !image.naturalWidth) image.removeAttribute('src')
    }))
  }
  meter.max=tasks.length
  meter.value=0
  await Promise.allSettled(tasks.map(task=>task.finally(()=>meter.value++)))
  await document.fonts.ready
  requestAnimationFrame(()=>{
    loader.remove()
    document.documentElement.classList.remove('loading')
    syncStory()
    schedule(1300+Math.random()*3000)
  })
})
