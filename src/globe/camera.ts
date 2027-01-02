import type {Map as MapGL} from 'maplibre-gl'
import type {Conflict,LonLat} from '../../shared/types'
import bbox from '@turf/bbox'
import {clamp} from '../../shared/time'
import {DAY} from '../../shared/types'
import {start as simulationStart} from '../../data/simulated/campaign'
import {openingPhase,havana} from '../simulation/airOpening'
import {store,isSmall} from '../app/store'
import {archiveRows} from '../app/archive'
import {landmark,type Bounds} from '../simulation/comparison'
import {mapsAt} from '../../shared/territory'
import places from '../../data/historical/places.json'
export const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const HOME:LonLat=[-24,26.5]
function archiveCenter():LonLat{
  const {archiveDate,query}=store()
  const rows=archiveRows(archiveDate,query)
  if(archiveDate===null&&!query.trim()||!rows.length)return [-10,5]
  if(rows.length===1)return rows[0].center
  // Center simultaneous wars along the globe, including across the date line.
  const rad=Math.PI/180
  let x=0,y=0,z=0
  for(const {center:[lng,lat]} of rows){
    x+=Math.cos(lat*rad)*Math.cos(lng*rad)
    y+=Math.cos(lat*rad)*Math.sin(lng*rad)
    z+=Math.sin(lat*rad)
  }
  if(Math.hypot(x,y,z)<1e-6)return rows[0].center
  return [Math.atan2(y,x)/rad,Math.atan2(z,Math.hypot(x,y))/rad]
}
export function padding(w:number,h:number,selected=store().selected){
  const small=isSmall()
  const left=small||store().collapsed?0:Math.round(clamp(w*.256,318,370))+36
  const focused=store().focus
  if(!selected&&store().page==='archive'){
    const side=small&&w>=555&&h<=520
    const sheet=small&&!store().collapsed&&!side?Math.min(h*.45,376):0
    const bottom=Math.min(Math.max(0,h-110),Math.round(sheet+store().eraHeight+(small?13:22)))
    return {left:side&&!store().collapsed?274:Math.min(left,Math.max(0,w-74)),right:small&&!side?0:56,top:Math.min(small?46:50,Math.max(0,h-bottom-90)),bottom}
  }
  if(store().clip){
    const base=small||store().collapsed?0:left
    const right=small?30:62
    const bottom=Math.min(h*.35,small?176:138)
    return {left:Math.min(w-right-1,base+Math.max(0,w-base-right)*.29),right,top:Math.min(h*.2,small?102:106),bottom}
  }
  if(selected?.mode==='archive'&&!focused&&store().collapsed&&w>=580&&h<=590){
    const bottom=Math.min(118,Math.max(0,h-82))
    return {left:315,right:62,top:Math.max(0,Math.min(62,h-bottom-80)),bottom}
  }
  if(selected&&store().comparison&&!focused){
    const right=small?22:64
    const base=small?190:161
    const top=small?176:w-left<706?186:137
    const available=Math.max(0,h-125)
    const bottom=Math.min(available,Math.ceil(base))
    return {left:Math.min(left+10,Math.max(0,w-right-1)),right:Math.min(right,Math.max(0,w-1)),top:Math.min(top,available-bottom),bottom}
  }
  if(store().replay&&openingPhase(selected,store().time)&&!focused){
    // Leave the entire flight between the top controls and timeline, including
    // on landscape phones that use the desktop sidebar.
    const top=Math.round(Math.min(h*.19,small?62:68)),right=small?0:54
    const sheet=small?(store().collapsed?54:Math.min(h*.44,351)):0
    const bottom=Math.round(clamp(h-top-84,0,sheet+(small?134:174)))
    return {left:Math.min(left,Math.max(0,w-right-1)),right:Math.min(right,Math.max(0,w-1)),top,bottom}
  }
  // Keep the southern Gulf approach above the timeline and the easterly
  // Falklands entry clear of the phone's zoom and pan controls.
  const phoneReplay=small&&!focused&&store().replay
  const south=phoneReplay&&selected?.id==='gulf'
  const east=phoneReplay&&selected?.id==='falklands'
  const timeline=south?140:selected&&store().replay?108:0
  const bottom=small?(focused?Math.min(h*.67,store().focusHeight||255)+9:store().collapsed?44+timeline:selected?Math.min(h*.44,351)+timeline:Math.min(h*.45,376)):selected?(store().replay?117:40):0
  if(selected?.id==='iran-war'){
    const top=Math.min(small?53:64,Math.max(0,h-bottom-90))
    return {left:Math.min(left,Math.max(0,w-75)),right:Math.min(small?40:65,Math.max(0,w-1)),top,
      bottom:Math.round(clamp(h-top-80,0,bottom+(focused?0:small?43:48)))}
  }
  // A hidden or still-sizing container can report zero height during startup.
  const topSpace=south?106:selected?.mode==='archive'&&!focused?130:timeline&&!focused?75:45
  const right=clamp(w-1,0,east?68:small?0:17),top=small?clamp(h-1,0,topSpace):0
  return {left:Math.min(left,Math.max(0,w-right-1)),right,top,bottom:Math.round(clamp(h-100,0,bottom))}
}
export function earthZoom(w:number,h:number,lat=HOME[1]){
  const p=padding(w,h,null)
  const r=Math.min((w-p.left-p.right)*(isSmall()?.466:.432),(h-p.bottom-p.top)*(isSmall()?.47:.414))
  const v=r/(1.5*Math.max(1,h))
  const min=store().page==='archive'?38:100
  return Math.log2(Math.max(min,r*(v+Math.sqrt(1+v*v)))*Math.cos(lat*Math.PI/180)*2*Math.PI/512)
}
export function theaterZoom(w:number,h:number,c:Conflict,zoom?:number){
  const pad=padding(w,h)
  const view=c.views?.find(v=>v.id===store().view)
  return Math.max(c.views?1.52:4.62,(zoom??view?.zoom??c.zoom)+Math.log2(Math.min(Math.max(1,w-pad.left-pad.right)/915,Math.max(1,h-pad.bottom-pad.top)/704)))
}
function campaignTarget(c:Conflict,fitMap:boolean){
  const {time,view,snapshots}=store()
  if(time===Date.parse(c.start))return
  const jump=c.jumps?.find(j=>Date.parse(j.date)===time&&(j.view??'all')===view)
  if(jump)return jump
  if(!fitMap)return
  const frame=snapshots.find(f=>f.timestamp===time&&f.theater===view)
  if(!frame)return
  const [west,south,east,north]=bbox(frame.data)
  const center:LonLat=[(west+east)/2,(south+north)/2]
  const width=Math.max(.2,east-west),height=Math.max(.2,(north-south)/Math.cos(center[1]*Math.PI/180))
  const zoom=clamp(Math.log2(360/512*Math.min(713/width,477/height)),2,8.48)
  return {center,zoom}
}
// Both dates use exactly the same Mercator extent, including when a URL
// is opened on a narrow phone. Never fit a comparison to one front alone.
function fitTarget(w:number,h:number,bounds:Bounds,inset=padding(w,h)){
  const [west,south,east,north]=bounds
  const toY=(lat:number)=>Math.asinh(Math.tan(lat*Math.PI/180))
  const y1=toY(south),y2=toY(north)
  const center:LonLat=[(west+east)/2,Math.atan(Math.sinh((y1+y2)/2))*180/Math.PI]
  const horizontal=Math.max(1,w-inset.left-inset.right)/(east-west)
  const vertical=Math.max(1,h-inset.top-inset.bottom)/((y2-y1)*180/Math.PI)
  const zoom=clamp(Math.log2(360/512*Math.min(horizontal,vertical)*.955),1.52,12)
  return {center,zoom,pitch:0,bearing:0,padding:inset}
}
// Fit a selected mission to its route. The first waypoint can be a
// long way from the aircraft, especially just before a turn.
export function patrolTarget(map:MapGL,path:LonLat[]){
  const {clientWidth:w,clientHeight:h}=map.getContainer()
  const pad=padding(w,h),room={...pad}
  const card=document.querySelector('.event-focus')?.getBoundingClientRect()
  if(card&&!isSmall()){
    if(card.left>pad.left)room.right=w-card.left
    room.top=document.querySelector('.territory-key')?.getBoundingClientRect().bottom??pad.top
    room.bottom=Math.max(room.bottom,84)
  }
  const x=path.map(p=>p[0]),y=path.map(p=>p[1])
  const fit=fitTarget(w,h,[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)],room)
  const offset:[number,number]=[(pad.right-room.right)/2,(room.top-pad.top+pad.bottom-room.bottom)/2]
  return {center:fit.center,padding:pad,offset,zoom:Math.min(fit.zoom-.6,Math.max(8.2,map.getZoom()))}
}
type Jump='campaign'|'locate'|'initial'|null
// Hold each view long enough to read the front. Interpolate only when the
// action changes islands, independent of frame rate or playback speed.
const views:[number,number,number,number][]=[
  [0,9.12,41.35,0],[.7,9.12,41.35,0],
  [1.71,9.19,41.162,.72],[2.65,9.19,41.162,.72],
  [3.77,9.148,41.334,1.08],[5.3,9.148,41.334,1.08],
  [5.82,9.18,41.242,.58],[6.24,9.18,41.242,.58],
  [7.28,9.109,41.65,1.26],[14.67,9.109,41.65,1.26],
  [15.55,9.09,41.721,1.53],[16.18,9.09,41.721,1.53],
  [16.95,9.152,41.525,.86],[17.78,9.19,41.32,0]
]
export function simulationView(time:number){
  const day=(time-simulationStart)/DAY
  const i=views.findIndex(v=>v[0]>day)
  const [a,x,y,z]=views[i<0?views.length-1:Math.max(0,i-1)]
  const [b,u,v,w]=views[Math.max(0,i)]
  const t=i>0?(day-a)/(b-a):0,f=t*t*(3-2*t)
  return {center:[x+f*(u-x),y+f*(v-y)] as LonLat,zoom:z+f*(w-z)}
}
export function cameraTarget(w:number,h:number,c:Conflict|null,jump:Jump){
  const {comparison,atlas,snapshots,time,view:sector}=store()
  if(c?.mode==='simulation'&&store().replay&&!store().clip){
    const view=simulationView(time)
    const inset=padding(w,h,c),room=h-inset.bottom-inset.top
    const zoom=theaterZoom(w,h,c)+view.zoom*(room<260?1.26:1)
    return {center:view.center,zoom,pitch:isSmall()?26:35,bearing:0,padding:inset}
  }
  if(store().replay&&openingPhase(c,time)&&!store().clip){
    // Frame the Straits with both the Florida coast and the Havana area in view.
    const inset=padding(w,h,c),width=w-inset.left-inset.right,height=h-inset.bottom-inset.top
    const [lon,lat]=havana.city
    const px=Math.max(20,Math.min(width/5.05,height/4.18))
    const center:LonLat=[lon+1.23,lat+1.13]
    return {center,zoom:Math.log2(px*360/512),pitch:height<290?22:34,bearing:0,padding:inset}
  }
  if(c&&comparison)return fitTarget(w,h,comparison.bounds)
  // Fit the whole mainland even when the phone sheet is open. The usual
  // city-detail zoom floor crops both sides of Iran on a narrow screen.
  if(c?.id==='iran-war'){
    const frame=fitTarget(w,h,[43.9,24.8,63.5,40.1],padding(w,h,c))
    return {...frame,pitch:isSmall()?15:26}
  }
  // Follow the dated front without changing the replay clock or selecting
  // a comparison. It can be far from the war's original camera position.
  if(c?.mode==='archive'&&jump==='locate'){
    const frame=mapsAt(snapshots,time,sector)[0]
    const focus=landmark(atlas,frame,null)
    const towns:Record<string,Record<string,number[]>>=places
    const point=focus&&towns[c.id]?.[focus.place]
    if(frame&&point){
      const [x,y]=point,[w1,s,e,n]=bbox(frame.data)
      const dx=Math.max(e-w1,.25)*.21,dy=Math.max(n-s,.2)*.24
      return fitTarget(w,h,[Math.min(w1,x)-dx,Math.min(s,y)-dy,Math.max(e,x)+dx,Math.max(n,y)+dy])
    }
  }
  const view=c?.views?.find(v=>v.id===store().view)
  const area=jump&&c?.views?campaignTarget(c,jump==='campaign'):undefined
  const center=area?.center??view?.center??c?.center??(store().page==='archive'?archiveCenter():HOME)
  return {center,zoom:c?theaterZoom(w,h,c,area?.zoom):earthZoom(w,h,center[1]),pitch:c?.views?12:c?(isSmall()?26:35):0,bearing:0,padding:padding(w,h,c)}
}
export function home(map:MapGL,c:Conflict|null,ms=1550,jump:Jump=null){
  const target=cameraTarget(map.getContainer().clientWidth,map.getContainer().clientHeight,c,jump)
  if(!ms||reduced())map.jumpTo(target)
  else map.flyTo({...target,duration:ms,curve:1.04,essential:false})
}
export function installOrbit(map:MapGL){
  const canvas=map.getCanvas()
  let dragging=false,px=0,py=0
  const orbit=(dx:number,dy:number)=>{
    const z=map.getZoom(),center=map.getCenter()
    if(z<4.4){
      const lat=center.lat
      const scale=clamp(360*Math.cos(lat*Math.PI/180)/(512*2**z),.01,.92)
      const next=clamp(lat+dy*scale,-83.9,83.9)
      const zoom=z+Math.log2(Math.cos(next*Math.PI/180)/Math.cos(lat*Math.PI/180))
      map.jumpTo({center:[center.lng-dx*scale,next],zoom})
    }else{
      map.jumpTo({bearing:map.getBearing()+dx*.39,pitch:clamp(map.getPitch()-dy*.35,0,68)})
    }
  }
  const down=(e:PointerEvent)=>{
    if(e.pointerType==='touch'||e.button!==0||e.shiftKey||store().pan)return
    dragging=true;px=e.clientX;py=e.clientY;map.stop()
    canvas.focus({preventScroll:true})
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor='grabbing'
    e.preventDefault()
  }
  const move=(e:PointerEvent)=>{
    if(!dragging||e.pointerType==='touch')return
    const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY
    if(dx||dy)orbit(dx,dy)
  }
  const up=(e:PointerEvent)=>{
    if(!dragging)return
    dragging=false;canvas.style.cursor=''
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)
  }
  const key=(e:KeyboardEvent)=>{
    if(e.altKey||e.ctrlKey||e.metaKey||store().section||!(e.target===canvas||e.target===document.body))return
    const dir:Record<string,LonLat>={ArrowRight:[22,0],ArrowLeft:[-22,0],ArrowUp:[0,-22],ArrowDown:[0,22]}
    const d=dir[e.key]
    if(d){
      e.preventDefault();map.stop()
      if(store().pan||e.shiftKey)map.panBy([-d[0],-d[1]],{duration:0})
      else orbit(...d)
    }
    else if(e.key==='+'||e.key==='=')map.zoomIn()
    else if(e.key==='-')map.zoomOut()
  }
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerup',up)
  canvas.addEventListener('pointercancel',up)
  canvas.addEventListener('lostpointercapture',up)
  window.addEventListener('keydown',key)
  return ()=>{
    canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move)
    canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up)
    window.removeEventListener('keydown',key)
  }
}
