// MH370 research replay. All likelihood combinations were computed by ABYSSAL.
// The browser reconstructs the losslessly packed display codes and looks up full-grid areas.
(()=>{
"use strict"
const root=document.getElementById("m2-map")
if(!root)return
const el=id=>root.querySelector('[data-id="'+id+'"]')
const base=new URL(root.dataset.dir,document.baseURI)
const catalogue="c0c734c9aba390946bbc6ad2ea7aef41b8b2d01c2db29a80d8ff5b3fc7d6975b"
const format=n=>Math.round(n).toLocaleString('en-GB')
const area=n=>n===null?'Beyond grid':format(n)+' km²'
const pct=(n,d=2)=>n>0&&n<.00001?'<0.001%':(100*n).toFixed(d)+'%'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const fields=['terminal','surface','a','b','shield']
const descriptions={
  r:'80% steady, 15% changing, 5% broad.',
  s:'95% steady families, 5% broad.',
  t:'95% changing flight, 5% broad.',
  b:'Equal weight per kilometre along the reference arc.'
}
const canvas=el('plot'),ctx=canvas.getContext("2d")
const cache=new Map()
const tmp=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
const text=(id,value)=>{el(id).textContent=value}
const pressed=(id,v)=>el(id).setAttribute('aria-pressed',String(v))
const watch=(id,f)=>el(id).addEventListener('click',f)
const options=()=>({flight:el('flight').value,inside:fields.map(k=>el(k).checked),detect:el('detection').value,outside:el('outsidePrior').value})
const restore=s=>{
 el('flight').value=s.flight
 fields.forEach((id,i)=>{el(id).checked=s.inside[i]})
 el('detection').value=s.detect
 el('outsidePrior').value=s.outside
}
const signature=s=>{
 const bits=s.inside.reduce((a,v,i)=>a+(v?1<<i:0),0)
 return s.flight+String(bits).padStart(2,'0')+(bits<4?'c':s.detect)
}
const first={flight:"r",inside:[true,true,true,true,true],detect:"c",outside:"2"}
let last=first,ledger=[],serial=0,data,ocean,support,feed,current,rendered
let kind='density',explain=false,extent='all',position=[2220,2018],zoom=1
let scale=1,width=0,height=0,x0=0,y0=0,tracking,box,cross,anchor,measuring=false
function check(value){if(!value)throw new Error("Map check failed")}
async function bytes(file,expected){
 const res=await fetch(new URL(file,base),{credentials:"omit",cache:"default",referrerPolicy:"no-referrer"})
 check(res.ok)
 const body=await res.arrayBuffer()
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",body)),c=>c.toString(16).padStart(2,"0")).join("")
 check(hash===expected)
 return body
}
async function picture(name){
 const buf=await bytes(name,data.assets[name])
 const im=new Image()
 const url=URL.createObjectURL(new Blob([buf],{type:name.endsWith('png')?'image/png':'image/webp'}))
 try{im.src=url;await im.decode();return im}finally{URL.revokeObjectURL(url)}
}
function pixels(name){
 if(cache.has(name))return cache.get(name)
 const load=picture(name).then(im=>{
  const w=data.grid.grid.width/data.step,h=data.grid.grid.height/data.step
  check(im.naturalWidth===w&&im.naturalHeight===h)
  const c=tmp(w,h).getContext("2d")
  c.drawImage(im,0,0)
  return c.getImageData(0,0,w,h).data
 }).catch(e=>{cache.delete(name);throw e})
 if(cache.size>=8)cache.delete(cache.keys().next().value)
 cache.set(name,load)
 return load
}
async function setup(){
 if(!data){
  const value=JSON.parse(new TextDecoder().decode(await bytes("index.json",catalogue)))
  check(value.status==="Context"&&value.packet==='astra63-map-packets-1'&&value.version==='astra63-map-switches-2'&&value.step===4&&value.grid.grid.width===4248&&value.grid.grid.height===4384)
  data=value
 }
 if(!ocean||!support){
  const [sea,v]=await Promise.all([picture("ocean.webp"),pixels("support.png")])
  ocean=sea
  const w=data.grid.grid.width/4,h=data.grid.grid.height/4,outline=tmp(w,h)
  const c=outline.getContext('2d'),im=c.createImageData(w,h)
  // Display the generalised campaign edges at half support in 4 km blocks.
  for(let i=0;i<v.length;i+=4){
    for(let k=0;k<3;k++){
      const j=i+k
      if(v[j]>=128&&(v[j-4]<128||v[j+4]<128||v[j-w*4]<128||v[j+w*4]<128)){
        im.data.set([253,255,250,246],i);break
      }
    }
  }
  c.putImageData(im,0,0);support=outline
 }
}
// 24-bit predictor + signed integer residual = original 14-bit log code.
// The two five-bit counts are the numbers of 1 km² cells passing each cutoff.
function unpack(a,b,row){
 const len=a.length/4
 const v=new Float64Array(len),inner=new Uint8Array(len),outer=new Uint8Array(len)
 let p50=0,p90=0,total=0
 for(let i=0;i<len;i++){
   const j=4*i
   const prior=a[j]*65536+a[j+1]*256+a[j+2]
   const prediction=prior===0?0:Math.floor((prior-1)*16382/16777214+row.bias+.5)+1
   const residual=b[j]+(b[j+1]>>2)*256
   const code=prediction+((residual&1)?-((residual+1)/2):residual/2)
   const group=(b[j+1]&3)*256+b[j+2]
   const x=group>>5,y=group&31
   check(code>=0&&code<=16383&&x<=y&&y<=16&&(!y||code>0))
   inner[i]=x;outer[i]=y;p50+=x;p90+=y
   if(code>0){v[i]=Math.pow(10,(code-1)*27/16382-27);total+=v[i]*16}
 }
 check(p50===row.c50&&p90===row.c90&&Math.abs(total-1)<=data.bound+1e-9)
 return {v,inner,outer}
}
// Same five Ember stops as ABYSSAL's probability-texture module.
const colours=[[66,10,104],[147,38,103],[221,81,58],[252,165,10],[250,232,110]]
const ramp=Array.from({length:256},(_,i)=>{
 const t=i/255*4,k=Math.min(3,Math.floor(t)),a=t-k
 return colours[k].map((x,n)=>Math.round(x+(colours[k+1][n]-x)*a)).concat(Math.min(255,Math.floor(128+207*i/255)))
})
function repaint(){
 if(!current||!feed)return
 const w=data.grid.grid.width/4,h=data.grid.grid.height/4
 const layer=tmp(w,h),c=layer.getContext('2d'),im=c.createImageData(w,h)
 for(let i=0;i<feed.v.length;i++){
  if(!feed.v[i])continue
  if(kind==='density'){
   const n=Math.round(255*clamp((Math.log10(feed.v[i]*current.mapped)+9)/5,0,1))
   im.data.set(ramp[n],i*4)
  }else{
   const y=feed.outer[i]
   if(y){
    const t=feed.inner[i]/y
    im.data.set([81+174*t,178-11*t,206-137*t,250*y/16],i*4)
   }
  }
 }
 c.putImageData(im,0,0)
 rendered=layer
 draw()
}
function measure(){
 el('reading').hidden=!box&&!measuring
 el('clear').hidden=!box&&!anchor
 if(!box){text('measurement',anchor?'Set the opposite corner.':'Drag a box or tap two corners. Use Enter and the arrow keys on the map.');return}
 let sum=0
 const [l,t,r,b]=box
 const stride=data.grid.grid.width/4
 const left=Math.max(0,l),right=Math.min(stride,r),top=Math.max(0,t),bottom=Math.min(feed.v.length/stride,b)
 if(left>=right||top>=bottom){text('measurement','This selection lies outside the mapped rectangle. The model assigns no position to outside probability.');return}
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)sum+=feed.v[y*stride+x]
 const mass=16*sum*current.mapped
 text('measurement',format(16*(bottom-top)*(right-left))+' km² inside the grid · '+(mass?(mass<.00001?'less than 0.001%':'about '+pct(mass,mass<.01?3:2)):'0%')+' of all probability on represented cells.')
}
// Marginal effects averaged over every order of the selected observations.
// Each subset is a complete fitted model. Overlaps use the stored joint term.
function contributions(states,flight,level,allocation,mask,metric){
 const factorial=[1,1,2,6,24,120]
 const number=n=>{let k=0;while(n){n&=n-1;k++}return k}
 function measure(subset){
  const row=states[flight+String(subset).padStart(2,'0')+(subset<4?'c':level)]
  const outside=row.by[allocation][0]
  return [row.c50,row.c90,100*outside,100*(1-outside)*row.four,100*(1-outside)*row.gaps][metric]
 }
 const n=number(mask),count=factorial[n]
 const initial=measure(0),final=measure(mask)
 const values=[]
 let total=0
 for(let i=0;i<5;i++){
  const flag=1<<i
  if(!(mask&flag)){values.push([0,0,0,0]);continue}
  const rest=mask^flag
  let mean=0,lo=Infinity,hi=-Infinity
  for(let before=rest;;before=(before-1)&rest){
   const change=measure(before|flag)-measure(before),k=number(before)
   mean+=change*factorial[k]*factorial[n-k-1]/count
   lo=Math.min(lo,change);hi=Math.max(hi,change)
   if(!before)break
  }
  values.push([mean,lo,hi,final-measure(rest)])
  total+=mean
 }
 check(Math.abs(total-(final-initial))<1e-8)
 return {values,initial,final,count}
}
function drawContributions(){
 const choice=options(),metric=Number(el('outcome').value)
 const mask=choice.inside.reduce((s,on,i)=>on?s|(1<<i):s,0)
 const {initial,final,values,count}=contributions(data.states,choice.flight,choice.detect,data.choices.indexOf(Number(choice.outside)),mask,metric)
 const digits=metric===4?5:3
 const km=metric<2
 const m=v=>km?area(v):v.toFixed(metric===4?5:2)+'%'
 const diff=v=>{
  if(Math.abs(v)<1e-12)return '0'
  const x=Math.abs(v)
  const a=km?(x<.5?x.toFixed(2):format(x)):x<.5*10**(-digits)?x.toExponential(1):x.toFixed(digits)
  return (v>0?'+':'−')+a
 }
 const unit=km?'km²':'percentage points'
 text('impactTotals',m(initial)+' → '+m(final))
 text('impactLabel',!mask?'No updates selected':count>1?count+' possible orders':'One observation')
 text('impactUnit','Average change in '+unit)
 const scale=Math.max(...values.map(v=>Math.abs(v[0])),1e-12)
 for(let i=0;i<5;i++){
  const [mean,lo,hi,last]=values[i]
  const row=el('contribution-'+fields[i])
  const on=!!(mask&(1<<i))
  row.dataset.sign=!on?'off':mean>0?'increase':'decrease'
  const bar=row.querySelector('i')
  bar.style.width=(on?50*Math.abs(mean)/scale:0)+'%'
  row.querySelector('strong').textContent=on?diff(mean):'Off'
  row.querySelector('small').textContent=on?'Range '+diff(lo)+' to '+diff(hi)+'  ·  Added last '+diff(last):'Excluded from this result'
 }
}
function results(prev){
 const s=current
 text("mapped",pct(s.mapped));text("outside",pct(s.out))
 el("bar").style.width=100*s.mapped+"%"
 for(const key of ["c50","c90","f50","f90"])text(key,area(s[key]))
 for(const key of ["four","ceiling","gaps"])text(key,pct(s.row[key]*s.mapped,key==='gaps'?3:2))
 const ref=data.states.r31c
 let line='Reference assumptions. The shaded regions use mapped probability.'
 if(s.key!=='r31c-2'){
  const gap=s.c50-ref.c50
  const shift=(s.out-ref.by[3][0])*100
  line='Compared with the reference, mapped 50% area '+(gap?(gap>0?'+':'−')+format(Math.abs(gap))+' km²':'unchanged')+'. Outside '+(shift>0?'+':'')+shift.toFixed(2)+' percentage points.'
 }
 if(prev&&s.key!==prev.key&&s.key!=='r31c-2'&&prev.c50!==s.c50){
   line+=' Previous 50% area '+area(prev.c50)+'.'
 }
 text('change',line)
 drawContributions()
 measure()
}
function status(waiting,failure=false){
 if(waiting){
  const h=el("chart").offsetHeight
  if(h){el("chart").parentElement.style.minHeight=h+"px";el("stats").parentElement.style.minHeight=el("stats").parentElement.offsetHeight+"px"}
  el("share").hidden=true;el("copy").setAttribute("aria-expanded","false")
 }
 if(!waiting){
  el("chart").parentElement.style.minHeight="";el("stats").parentElement.style.minHeight=""
 }
 el("copy").disabled=waiting||failure
 for(const k of ['stats','chart','targets','impact'])el(k).hidden=waiting||failure
 root.setAttribute('aria-busy',String(waiting))
 root.dataset.failed=failure?'yes':'no'
 el('notice').hidden=!waiting&&!failure
 el('retry').hidden=!failure
 text('notice',failure?'I could not verify this map. The figures below the map in the article are still available. Try loading the map again.':'Loading this combination…')
}
async function load(){
 const choice=options(),id=signature(choice),my=++serial
 el('detection').disabled=!choice.inside.slice(2).some(Boolean)
 el('undo').disabled=!ledger.length
 text('weight',descriptions[choice.flight])
 root.dataset.ready=''
 status(true)
 try{
  await setup()
  const row=data.states[id],n=data.choices.indexOf(Number(choice.outside))
  const [out,f50,f90]=row.by[n]
  const prefix=id[0]+(choice.inside[0]?'1':'0')
  const [prior,plane]=await Promise.all([pixels(prefix+'.png'),pixels(id+'.png')])
  if(my!==serial)return
  const previous=current
  const next=unpack(prior,plane,row)
  feed=next
  current={key:id+'-'+choice.outside,row,mapped:1-out,out,c50:row.c50,c90:row.c90,f50,f90}
  status(false)
  results(previous)
  repaint()
  root.dataset.ready=current.key
  if(firstJump){firstJump=false;showImpact()}
 }catch(e){
  if(my!==serial)return
  cache.clear();feed=undefined;current=undefined;rendered=undefined
  ctx.clearRect(0,0,canvas.width,canvas.height)
  status(false,true)
 }
}
function change(){ledger.push(last);if(ledger.length>100)ledger.shift();last=options();load()}
for(const input of root.querySelectorAll('.m2m-inputs select,.m2m-inputs input'))input.addEventListener('change',change)
el('outcome').addEventListener('change',()=>{if(current)drawContributions()})
watch('undo',()=>{if(ledger.length){last=ledger.pop();restore(last);load()}})
watch('before',()=>{for(const k of fields.slice(1))el(k).checked=false;change()})
watch('retry',load)
function controls(){
 for(const k of ["all","south"])pressed(k,extent===k)
 for(const k of ["regions","density"])pressed(k,kind===k)
 pressed("footprints",explain);pressed("measure",measuring)
 el("densityKey").hidden=kind!=="density";el("regionKey").hidden=kind!=="regions";el("supportKey").hidden=!explain
 canvas.dataset.measuring=String(measuring)
 el("zoomOut").disabled=zoom<=1
 el("zoomIn").disabled=zoom>=34
}
function draw(){
 if(!rendered||el('chart').hidden)return
 width=canvas.clientWidth;height=canvas.clientHeight
 if(!width||!height)return
 controls()
 const ratio=Math.min(devicePixelRatio||1,2)
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
 ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
 scale=Math.min(width/4610,height/4690)*zoom
 const grid=data.grid
 let [left,top,right,bottom]=grid.relief_extent
 position[0]=clamp(position[0],Math.min(2220,left+.5*width/scale),Math.max(2220,right-.5*width/scale))
 position[1]=clamp(position[1],Math.min(2018,top+.5*height/scale),Math.max(2018,bottom-.5*height/scale))
 x0=width/2-position[0]*scale;y0=height/2-position[1]*scale
 const X=x=>x0+x*scale,Y=y=>y0+y*scale
 ctx.fillStyle="#0b1118";ctx.fillRect(0,0,width,height)
 ctx.drawImage(ocean,X(left),Y(top),(right-left)*scale,(bottom-top)*scale)
 for(const x of [X(left),X(right)]){
  if(x<0||x>width)continue
  const edge=x===X(left)?1:-1,w=Math.min(62,width*.08)
  const fade=ctx.createLinearGradient(x,0,x+w*edge,0)
  fade.addColorStop(0,"#0b1118");fade.addColorStop(1,"#0b111800")
  ctx.fillStyle=fade;ctx.fillRect(x,0,w*edge,height)
 }
 ctx.imageSmoothingEnabled=kind==='density'&&scale<1
 ctx.drawImage(rendered,x0,y0,grid.grid.width*scale,grid.grid.height*scale)
 if(explain){
   ctx.imageSmoothingEnabled=true
   ctx.shadowColor="#fff";ctx.shadowBlur=1.5
   ctx.drawImage(support,x0,y0,grid.grid.width*scale,grid.grid.height*scale)
   ctx.shadowBlur=0
 }
 function line(a,b,c,d,col,lineWidth=1,dashes=[]){
   ctx.strokeStyle=col;ctx.lineWidth=lineWidth;ctx.setLineDash(dashes)
   ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()
 }
 function label(msg,x,y,align='left',size=11,color="#d5dce0"){
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=size+'px "JetBrains Mono",monospace'
  ctx.lineWidth=3;ctx.lineJoin='round';ctx.setLineDash([])
  ctx.strokeStyle="#0c151fd1";ctx.strokeText(msg,x,y);ctx.fillStyle=color;ctx.fillText(msg,x,y)
 }
 const tick=zoom>=9?1:zoom>=3?2:zoom>=1.6?5:10
 for(let lng=70;lng<=124;lng+=tick){
  const x=X(grid.equator_x+grid.east_step*lng)
  if(x<22||x>width-22)continue
  line(x,0,x,height-23,"#d0e7fc2a")
  label(lng+"°E",x,height-13,'center')
 }
 let latAt=0,dist=Infinity
 for(const [key,offset] of Object.entries(grid.lat_y)){
  const lat=Number(key),y=Y(offset)
  if(Math.abs(y-height+44)<dist){latAt=lat;dist=Math.abs(y-height+44)}
  if(lat%tick||y<27||y>height-36)continue
  line(40,y,width,y,"#d0e7fc2a")
  label(-lat+"°S",7,y)
 }
 label("N ↑",11,16)
 if(extent==='all'){
   label("JAVA",X(3880),Y(-45),"center",10)
   if(width>470)label('INDIAN OCEAN',X(1420),Y(1550),"center",11,'#acc0c8')
 }
 const pe=grid.east_step*scale/(111.31949*Math.cos(Math.PI*latAt/180)/Math.sqrt(1-.00669438*Math.sin(Math.PI*latAt/180)**2))
 const km=[1000,500,250,100,50,25,10,5].find(k=>k*pe<width*.25)||5
 const rightX=width-14,by=height-37
 line(rightX-km*pe,by,rightX,by,"#ffffff",2)
 label(km+" km at "+(-latAt)+"°S",rightX,by-11,"right",10)
 if(box){
  const [l,t,r,b]=box
  ctx.fillStyle='#fee6a72e';ctx.fillRect(X(l*4),Y(t*4),4*(r-l)*scale,4*(b-t)*scale)
  ctx.strokeStyle="#fff";ctx.lineWidth=1.8;ctx.strokeRect(X(l*4),Y(t*4),4*(r-l)*scale,4*(b-t)*scale)
 }
 if(measuring&&cross){
  const x=X((cross[0]+.5)*4),y=Y((cross[1]+.5)*4)
  line(x-13,y,x+13,y,'#fff',1.5);line(x,y-13,x,y+13,'#fff',1.5)
 }
}
function focus(which){
 extent=which
 position=which==='south'?[2016,3532]:[2220,2018]
 zoom=which==='south'?3.25:1
 draw()
}
function changeZoom(by){
 zoom=clamp(zoom*by,1,34)
 extent=''
 if(zoom===1)focus('all');else draw()
}
function switchMode(next){kind=next;repaint()}
function coord(x,y){return [Math.floor((x-x0)/scale/4),Math.floor((y-y0)/scale/4)]}
function locate(ev){
 const rect=canvas.getBoundingClientRect()
 return coord(ev.clientX-rect.left,ev.clientY-rect.top)
}
function region(v){
 if(!anchor)return
 box=[Math.min(anchor[0],v[0]),Math.min(anchor[1],v[1]),Math.max(anchor[0],v[0])+1,Math.max(anchor[1],v[1])+1]
 measure()
}
function clear(){anchor=box=cross=tracking=null;measuring=false;measure();draw()}
function startAt(v){anchor=v;box=null;cross=v;measure();draw()}
function finishAt(v){region(v);measuring=false;anchor=cross=null;draw()}
function toggleMeasure(){
 if(measuring){clear();return}
 measuring=true;box=anchor=null;cross=coord(width/2,height/2);measure();draw()
}
for(const id of ["density","regions"])watch(id,()=>switchMode(id))
for(const id of ["all","south"])watch(id,()=>focus(id))
watch('footprints',()=>{explain=!explain;draw()})
watch('zoomIn',()=>changeZoom(1.65))
watch('zoomOut',()=>changeZoom(1/1.65))
watch('measure',toggleMeasure);watch('clear',clear)
watch('reset',()=>{
 last=first;ledger=[];restore(first)
 kind="density";explain=false
 clear();focus('all');load()
})
canvas.addEventListener("pointerdown",ev=>{
 if(!ev.isPrimary||ev.button!==0)return
 canvas.setPointerCapture(ev.pointerId)
 tracking={x:ev.clientX,y:ev.clientY,origin:[...position],id:ev.pointerId,second:!!anchor,drag:false}
 if(measuring&&!anchor)startAt(locate(ev))
})
canvas.addEventListener('pointermove',ev=>{
 if(!tracking||ev.pointerId!==tracking.id)return
 const dx=ev.clientX-tracking.x,dy=ev.clientY-tracking.y
 if(!tracking.drag&&Math.hypot(dx,dy)<4)return
 tracking.drag=true
 if(measuring){cross=locate(ev);region(cross)}
 else if(zoom>1){position=[tracking.origin[0]-dx/scale,tracking.origin[1]-dy/scale];extent=''}
 draw()
})
canvas.addEventListener('pointerup',ev=>{
 if(!tracking||ev.pointerId!==tracking.id)return
 if(measuring&&(tracking.drag||tracking.second))finishAt(locate(ev))
 tracking=null
})
canvas.addEventListener('pointercancel',()=>{tracking=null;if(measuring)clear()})
canvas.addEventListener('lostpointercapture',()=>{tracking=null})
canvas.addEventListener("keydown",ev=>{
 const offsets={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}
 if(ev.key in offsets){
  const [dx,dy]=offsets[ev.key]
  if(measuring){
    const step=ev.shiftKey?16:1
    cross=[clamp(cross[0]+dx*step,0,1061),clamp(cross[1]+dy*step,0,1095)]
    if(anchor)region(cross)
  }else if(zoom>1){
    position=[position[0]+dx*55/scale,position[1]+dy*55/scale];extent=''
  }
  draw()
 }else if(ev.key==='Enter'){
  if(!measuring)toggleMeasure()
  if(anchor)finishAt(cross);else startAt(cross)
 }else if(ev.key==='Escape')clear()
 else if(ev.key==='+'||ev.key==='=')changeZoom(1.65)
 else if(ev.key==='-')changeZoom(1/1.65)
 else return
 ev.preventDefault()
})
new ResizeObserver(draw).observe(canvas)
watch('copy',()=>{
 if(!current)return
 const address=new URL(location.pathname,document.baseURI)
 address.searchParams.set('p2',current.key)
 address.hash="experimental-map"
 el('permalink').href=address.href
 text('permalink',"Replay "+current.key)
 el('share').hidden=!el('share').hidden
 el('copy').setAttribute('aria-expanded',String(!el('share').hidden))
})
const incoming=new URL(location.href).searchParams.get('p2')||''
const parts=/^([rstb])(0[0-9]|[12][0-9]|3[01])([clh])-(0|0\.5|1|2|5|10|20)$/.exec(incoming)
if(parts){
 const selected={flight:parts[1],inside:fields.map((_,i)=>!!(Number(parts[2])&(1<<i))),detect:parts[3],outside:parts[4]}
 if(incoming===signature(selected)+'-'+selected.outside)last=selected
}
let firstJump=location.hash==='#contributions'
function showImpact(){
 if(location.hash!=='#contributions')return
 if(!current){firstJump=true;if(!serial)load();return}
 el('impact').open=true
 requestAnimationFrame(()=>el('impact').scrollIntoView({block:'start'}))
}
window.addEventListener('hashchange',showImpact)
restore(last)
if(firstJump)load()
else if(window.IntersectionObserver){
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){observer.disconnect();if(serial===0)load()}
 },{rootMargin:'1100px'})
 observer.observe(root)
}else load()
})()
