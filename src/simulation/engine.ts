import {DAY,eventNames,eventTypes,unitFor,type Conflict,type HistoryPack,type HistoryRow,type RegionalPack,type Snapshot,type WarEvent,type LonLat} from '../../shared/types'
import {clamp,through} from '../../shared/time'
import {violenceOf} from '../../shared/violence'
import {modelOf} from '../../shared/models'
import {mapsAt,decodeMaps,hasTerritory,type ControlPack} from '../../shared/territory'
import {openingPhase} from './airOpening'
import {archivePacing,jetRoute,overviewNext} from './playback'
import {store,rangeOf} from '../app/store'
import {campaign} from '../../data/historical/campaigns'
import {attachAtlas,type ReplayAtlas} from './comparison'
import {generateTraining} from '../../data/simulated/strait'
// Enumerate the lazy chunks at build time as well as in Vite's dev server.
const comparisons=import.meta.glob<ReplayAtlas>('../../data/historical/replay/*.json',{import:'default'})
const source='https://ucdp.uu.se/downloads/'
export const byTime=(a:WarEvent,b:WarEvent)=>a.timestamp-b.timestamp
function decodeRegional(c:Conflict,pack:RegionalPack,url:string):WarEvent[]{
  const {names}=pack
  return pack.rows.map(([id,date,x,y,place,actors,action])=>{
    const calendarPrecision=date.length===4?'year':date.length===7?'month':undefined
    const timestamp=Date.parse(date),first=new Date(timestamp)
    const end=calendarPrecision?Date.UTC(first.getUTCFullYear(),calendarPrecision==='year'?12:first.getUTCMonth()+1,0):undefined
    const air=names[action]==='Air raid'||names[action]==='Aerial strafing'
    const coordinates:LonLat|null=x===null||y===null?null:[x,y]
    const record=url+'/query?where=IdCaso%3D%27'+id+'%27&outFields=IdCaso,Anio_hecho,mes_hecho,dia_hecho,Nombre_Municipio,Nombre_Departamento,Modalidad,Grupo_Armado_1,Grupo_Armado_2,Grupo_Armado_3&returnGeometry=false&f=html'
    return {id:'cnmh-'+id,conflictId:c.id,timestamp,end,calendarPrecision,precision:end===undefined?'day':'range',
      title:names[action]+(names[place]?' · '+names[place]:''),place:names[place],actor:names[actors],
      coordinates,precisionKm:null,event_type:air?'airstrike':'clash',unit_type:air?'strike':null,
      source_urls:[record],source:'CNMH',confidence:null,status:'dataset'}
  })
}
export function decode(c:Conflict,d:HistoryPack):WarEvent[]{
  // Packed day offsets are relative to the original UCDP anchor, even when the replay starts earlier.
  const start=Date.parse(c.history?.epoch??c.start),base=Math.floor(start/DAY)*DAY
  if((c.attacks??0)!==(d.attacks?.length??0))throw Error('Missing attacks on civilians for '+c.id)
  const records:[...HistoryRow,number?][]=d.attacks?[...d.rows,...d.attacks]:d.rows
  const ucdp=records.map(([days,x,y,region,code,actors,precisionKm,id,sources,prec,duration,violence]):WarEvent=>{
    const timestamp=Math.max(start,base+days*DAY)
    const event_type=violence===3?'civilian_attack':eventTypes[code]
    const candidate=timestamp>=Date.UTC(2026,0,1)
    return {id:'ucdp-'+id,conflictId:c.id,timestamp,end:duration?timestamp+duration*DAY:undefined,event_type,unit_type:unitFor[event_type],actor:d.names[actors],title:eventNames[event_type]+' · '+d.names[region],place:d.names[region],coordinates:[x,y],precisionKm,precision:prec===1?'day':'range',source_urls:[source],source:d.names[sources]||'UCDP',confidence:null,status:candidate?'candidate':'dataset'}
  })
  if(!c.history)return d.attacks?ucdp.sort(byTime):ucdp
  const {regional,milestones}=c.history
  if(regional&&regional.count!==d.regional?.rows.length)throw Error('Missing regional history for '+c.id)
  const prior=regional&&d.regional?decodeRegional(c,d.regional,regional.url):[]
  return [...prior,...ucdp,...milestones].sort(byTime)
}
async function loadJSON<T>(path:string,signal:AbortSignal,version=''):Promise<T>{
  const alternate='/api/packs'+path.slice(0,-5)+version
  let r=await fetch(alternate,{signal:AbortSignal.any([signal,AbortSignal.timeout(6000)])}).catch(()=>null)
  if(!r?.ok||!r.headers.get('content-type')?.includes('json'))r=await fetch(path+version,{signal})
  if(!r.ok||r.headers.get('content-type')?.includes('html'))throw new Error('Unavailable: '+path)
  return r.json()
}
async function loadHistory(c:Conflict,signal:AbortSignal){
  const path='/history/'+c.id+'.json',expected=c.history?.regional?.count
  const query=[expected&&'regional='+expected,c.attacks&&'attacks='+c.attacks].filter(Boolean).join('&')
  const version=query&&'?'+query
  let pack=await loadJSON<HistoryPack>(path,signal,version)
  // During a rolling deployment R2 or the browser can still have the previous pack.
  if(expected&&pack.regional?.rows.length!==expected||c.attacks&&pack.attacks?.length!==c.attacks){
    const fresh=await fetch(path+version,{signal,cache:'reload'})
    if(fresh.ok)pack=await fresh.json()
  }
  return decode(c,pack)
}
export async function snapshots(c:Conflict,signal:AbortSignal):Promise<Snapshot[]>{
  if(!hasTerritory(c.id))return []
  const raw=await loadJSON<ControlPack>('/territory/'+c.id+'.json',signal)
  return decodeMaps(c,raw)
}
export async function loadTheater(c:Conflict,signal:AbortSignal){
  try{
    const params=new URLSearchParams(location.search)
    const control=snapshots(c,signal)
    const load=c.mode==='archive'?comparisons['../../data/historical/replay/'+c.id+'.json']:undefined
    const atlas=load?.().catch(err=>{
      if(!signal.aborted)console.warn('Archive comparison data unavailable',err)
      return null
    })??null
    const events=c.emerging?loadJSON<WarEvent[]>('/history/'+c.id+'.json',signal):c.mode==='monitored'?loadHistory(c,signal):c.mode==='archive'?campaign(c):generateTraining(Date.now()).records
    const [rows,frames,raw]=await Promise.all([events,control,atlas])
    if(signal.aborted||store().selected?.id!==c.id)return
    const data=raw?attachAtlas(raw,frames,c):null
    store().set({events:rows,snapshots:frames,atlas:data,phase:'ready'})
    const s=store()
    if(!data||s.mapAction||s.playing||s.focus)return
    const requested=params.get('compare')
    const pair=data.pairs.find(p=>p.id===requested)
    if(pair)s.compareMaps(pair.id,params.has('t')?s.time:undefined,false)
  }catch(e){if(!signal.aborted){console.error(e);store().set({phase:'error'})}}
}
export function eventCursor(events:WarEvent[],time:number){return through(events,time,e=>e.timestamp)}
export function snapshotAt(snapshots:Snapshot[],time:number,view='all'){return mapsAt(snapshots,time,view)[0] as Snapshot|undefined}
export function merged(events:WarEvent[],extra:WarEvent[]|undefined){
  if(!extra?.length)return events
  const toAdd=new Map(extra.map(e=>[e.id,e]))
  return [...events.filter(e=>!toAdd.has(e.id)),...toAdd.values()].sort(byTime)
}
export function samplePath(path:LonLat[],t:number){
  if(path.length===1)return {position:path[0],yaw:0}
  const last=path.length-1,loop=last>2&&path[0][0]===path[last][0]&&path[0][1]===path[last][1]
  const at=(i:number)=>path[loop?(i%last+last)%last:clamp(i,0,last)]
  const k=clamp(t)*last,i=Math.min(Math.floor(k),last-1),u=k-i
  const p=at(i-1),a=at(i),b=at(i+1),q=at(i+2)
  function component(d:number){
    const c1=.5*(b[d]-p[d]),c2=p[d]-2.5*a[d]+2*b[d]-.5*q[d],c3=.5*(q[d]-p[d])+1.5*(a[d]-b[d])
    return [a[d]+u*(c1+u*(c2+u*c3)),c1+u*(2*c2+3*u*c3)]
  }
  const [x,dx]=component(0),[y,dy]=component(1)
  return {position:[x,y] as LonLat,yaw:Math.atan2(dy,dx*Math.cos(y*Math.PI/180))*180/Math.PI}
}

// Equal time per waypoint slows jets down in the turns. Measure each spline
// once and use distance along it for both the aircraft and its fading trail.
const distances=new WeakMap<LonLat[],number[]>()
export function sampleJet(path:LonLat[],t:number){
  if(path.length<2||t<=0||t>=1)return samplePath(path,t)
  let lengths=distances.get(path)
  if(!lengths){
    lengths=[0]
    const steps=32*(path.length-1)
    let [x,y]=path[0]
    for(let i=1;i<=steps;i++){
      const {position:[lon,lat]}=samplePath(path,i/steps)
      const dx=(lon-x)*Math.cos((lat+y)*Math.PI/360)
      lengths.push(lengths[i-1]+Math.hypot(dx,lat-y))
      x=lon;y=lat
    }
    distances.set(path,lengths)
  }
  const last=lengths.length-1,target=t*lengths[last]
  const i=through(lengths,target,d=>d)
  if(i>last)return samplePath(path,1)
  const u=(target-lengths[i-1])/(lengths[i]-lengths[i-1])
  return samplePath(path,(i-1+u)/last)
}
export const replayWindow=(c:Conflict)=>c.views?120*DAY:c.mode==='archive'?13*DAY:c.mode==='simulation'?100*60000:30*DAY
function recentMarkers(c:Conflict,events:WarEvent[],time:number){
  const end=eventCursor(events,time)
  // Simulation positions come from the mission schedule. Only an impact
  // within its authored time window adds a separate model to the map.
  if(c.mode==='simulation'){
    const last=events[end-1]
    return last?.unit_type==='strike'&&last.end&&time<last.end?[last]:[]
  }
  const count=c.mode==='monitored'?850:45
  const points=new Map<string,WarEvent>()
  const stopAt=new Set<string>()
  const lookback=replayWindow(c)
  // In an active view the latest available observations stay visible, with their dates.
  const replay=c.mode==='archive'||store().replay
  const reference=replay?time:events[end-1]?.timestamp??time
  for(let i=end-1;i>=Math.max(0,end-count);i--){
    const e=events[i]
    // Archive flights can outlast the map history window. Remove them at
    // arrival without removing the record from the timeline or detail view.
    if(c.mode==='archive'){
      const expired=jetRoute(e)&&e.end ? time>=e.end : e.timestamp<reference-lookback
      if(expired)continue
    }else if(e.timestamp<reference-lookback&&(points.size||replay))break
    // Month/year-only cases are available in the event list, never as a particular day's map activity.
    if(!e.coordinates||e.calendarPrecision)continue
    const key=e.coordinates.join('/')+(c.mode==='archive'&&!c.views?e.id:'')
    if(e.status==='disputed'||e.event_type==='ceasefire')stopAt.add(key)
    const match=points.get(key)
    if(match){
      if(c.views)continue
      const weight=(match.weight??1)+1
      // Generic coverage in the same rounded cell shouldn't erase a recent,
      // located report. Keep its own source, status, time and equipment together.
      // Never revive it across a denial, a ceasefire or a day of inactivity.
      if(c.mode==='monitored'&&time-e.timestamp<DAY&&match.event_type==='clash'&&
        !stopAt.has(key)&&e.precision==='minute'&&(e.status==='reported'||e.status==='corroborated')&&
        !!e.unit_type&&!modelOf(match)&&modelOf(e))points.set(key,{...e,weight})
      else match.weight=weight
      continue
    }
    points.set(key,{...e,weight:1})
    if(c.mode==='archive'&&points.size>=7)break
  }
  return [...points.values()]
}
// Merged into one marker, an attack on civilians would vanish behind fighting in
// the same place. In the live view newer news would also hide both record types.
export function mapEvents(c:Conflict,events:WarEvent[],time:number){
  if(!c.attacks)return recentMarkers(c,events,time)
  return (['fighting','attacks',undefined] as const).flatMap(type=>recentMarkers(c,events.filter(e=>violenceOf(e)===type),time))
}
export function advanceRealOrReplay(){
  let handle=0,previous=0
  let lastArchive:WarEvent[]|undefined,intervals:ReturnType<typeof archivePacing>=[]
  function loop(now:number){
    const s=store()
    if(s.clip?.running&&!document.hidden&&!s.section){
      const dt=now-(previous||now)
      if(dt>=16){s.setClip(s.clip.elapsed+Math.min(100,dt),true);previous=now}
    }else if(s.selected&&s.playing&&s.replay&&s.phase==='ready'&&s.loaded&&!document.hidden&&!s.section){
      const [start,end]=rangeOf(s.selected)
      const archive=s.selected.mode==='archive'?s.events:undefined
      if(archive!==lastArchive){
        lastArchive=archive
        intervals=archive?archivePacing(s.selected,archive):[]
      }
      const dt=Math.min(250,now-(previous||now))
      const fast=s.selected.shortOperation||s.selected.mode==='simulation'||openingPhase(s.selected,s.time)||
        intervals.some(f=>s.time>=f.start&&s.time<f.end)
      if(now-previous>=(fast?16:38)){
        const delta=dt*s.speed
        const next=Math.min(end,s.realTime?s.time+delta:overviewNext(s.selected,start,end,s.time,delta,intervals))
        if(s.selected.mode==='simulation'&&next>=end)s.goLive()
        else s.set({time:next,playing:next<end})
        previous=now
      }
    }else previous=now
    handle=requestAnimationFrame(loop)
  }
  handle=requestAnimationFrame(loop)
  return ()=>cancelAnimationFrame(handle)
}
