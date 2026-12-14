const motion = matchMedia('(prefers-reduced-motion: reduce)')
const hand = document.createElementNS('http://www.w3.org/2000/svg','svg')
hand.setAttribute('viewBox','0 0 260 260')
hand.setAttribute('class','bones')
hand.setAttribute('aria-hidden','true')
hand.innerHTML = `
  <defs>
    <linearGradient id="ivory" x2="0" y2="1">
      <stop stop-color="#fffceb"/><stop offset=".58" stop-color="#ffefc4"/>
      <stop offset=".6" stop-color="#dcbf88"/><stop offset="1" stop-color="#a78b63"/>
    </linearGradient>
    <clipPath id="behindStone"><path d="M0 0H260V175L225 172 204 166 155 157 130 137 108 136 73 113 56 108 20 78 0 74Z"/></clipPath>
    <g id="phalanx" stroke="#090e08" stroke-linejoin="round">
      <path fill="url(#ivory)" stroke-width="4.5" d="M2 0C-2-10 9-16 16-10Q27-5 41-10C53-16 60-6 56 1C60 12 46 14 40 9Q28 5 17 10C7 16-3 9 2 0Z"/>
      <path d="M6-4Q9-9 14-7M41 4l5-3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
    </g>
  </defs>
  <g clip-path="url(#behindStone)"></g><g></g>`
dialog.querySelector('article').append(hand)
const back = hand.children[1], front = hand.children[2]
function bone(layer){
  const el=document.createElementNS(hand.namespaceURI,'use')
  el.setAttribute('href','#phalanx')
  layer.append(el)
  return (x,y,dx,dy,width)=>{
    el.setAttribute('transform',`translate(${x} ${y}) rotate(${Math.atan2(dy,dx)*180/Math.PI}) scale(${Math.hypot(dx,dy)/58} ${width})`)
  }
}
const arm=[bone(back),bone(back)]
const fingers = [[46,80,51],[94,87,59],[143,106,53],[189,126,40]].map(([x,y,length],i)=>({
  x,y,length,palm:bone(back),joints:[bone(front),bone(front),bone(front)]
}))
const thumb=[bone(back),bone(back)]
const smooth = n => {const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x)}
let frame
function stopHand(){
  cancelAnimationFrame(frame)
  hand.style.display='none'
}
function playHand(){
  stopHand()
  if(motion.matches)return
  hand.style.display='block'
  const start=performance.now()
  function reach(now){
    const t=(now-start)/1000
    if(t>=7.6 || !dialog.open)return stopHand()
    // Reverse the reach after five seconds on the rim.
    const phase=Math.min(t,7.6-t)
    const rise=smooth((phase-.08)/.8)
    const wristX=159+26*(1-rise), wristY=33+174*(1-rise)
    arm[0](wristX-15,wristY,69,146,1.38)
    arm[1](wristX+15,wristY,60,146,1.38)
    thumb[0](wristX,wristY,-68,22,1.12)
    thumb[1](wristX-68,wristY+22,-16,47,1)
    fingers.forEach(({x,y,length,palm,joints},i)=>{
      const grip=smooth((phase-.43-i*.085)/.61)
      const tap=Math.pow(Math.max(0,Math.sin(t*3.5-i*.86)),6)*grip
      let px=x+25*(1-rise)-6*grip,py=y+113*(1-rise)-6*tap
      palm(wristX+i*14-29,wristY,px-wristX-i*14+29,py-wristY,1.23)
      // Project each curling joint separately, with the fingertips following last.
      joints.forEach((draw,j)=>{
        const bend=smooth((grip-j*.12)/.76)
        const angle=-.32+bend*(1.84-j*.13)-tap*(.2+.32*j)
        const len=length*[1,.76,.58][j]
        const dx=len*((i-1.5)*.13-.23-j*.06)
        const dy=len*Math.sin(angle)
        draw(px,py,dx,dy,1.37-j*.17)
        px+=dx;py+=dy
      })
    })
    front.setAttribute('opacity',smooth((phase-.38)/.21))
    frame=requestAnimationFrame(reach)
  }
  frame=requestAnimationFrame(reach)
}
dialog.addEventListener('close',stopHand)
stopHand()

// A single strand and spider share one timeline, including the seven-second pause.
const spider=document.createElement('div')
spider.className='visitor'
spider.setAttribute('aria-hidden','true')
spider.hidden=true
spider.innerHTML=`<svg viewBox="0 0 64 62">
  <g class="legs" fill="none" stroke="#050805" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
    <path id="feet" d="M26 24 13 8 7 16M24 28 8 21 3 30M24 33 8 36 5 46M27 37 16 48 18 57"/>
    <use href="#feet" transform="translate(64) scale(-1 1)"/>
  </g>
  <ellipse cx="32" cy="24" rx="15" ry="18" fill="#252039" stroke="#06060b" stroke-width="4"/>
  <path d="M24 18Q26 12 32 12" fill="none" stroke="#856e9a" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="32" cy="37" rx="15" ry="12" fill="#090811"/>
  <g fill="#c8ff61"><circle cx="25" cy="36" r="6"/><circle cx="39" cy="36" r="6"/></g>
  <g><circle cx="27" cy="37" r="3"/><circle cx="37" cy="37" r="3"/></g>
</svg>`
document.body.append(spider)
let timer,flight
function schedule(delay){
  if(!motion.matches)timer=setTimeout(drop,delay)
}
function drop(){
  if(dialog.open || document.hidden)return schedule(1500)
  const depth=Math.round(innerHeight*(.14+Math.random()*.34))
  spider.style.left=(6+88*Math.random())+'%'
  spider.hidden=false
  const at=(y,angle=0)=>`rotate(${angle}deg) translateY(${y}px)`
  flight=spider.animate([
    {transform:at(-40),offset:0,easing:'cubic-bezier(.45,0,.8,1)'},
    {transform:at(depth),offset:.12},
    ...Array.from({length:7},(_,i)=>({transform:at(depth,(i%2?1:-1)*2),offset:.12+(i+1)*.1})),
    ...Array.from({length:12},(_,i)=>({transform:at(depth-(depth+40)*(i+1)/12),offset:.82+(i+1)*.015,easing:'ease-in-out'}))
  ],{duration:10000,fill:'both'})
  timer=setTimeout(()=>spider.classList.add('climbing'),8200)
  flight.onfinish=()=>{
    resetSpider()
    schedule(5000+Math.random()*13000)
  }
}
function resetSpider(){
  clearTimeout(timer)
  flight?.cancel()
  spider.hidden=true
  spider.classList.remove('climbing')
}
motion.addEventListener('change',()=>{
  stopHand()
  resetSpider()
  schedule(2000)
})
