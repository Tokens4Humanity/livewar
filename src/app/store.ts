import {create} from 'zustand'
import {clipDuration,droneEvent,type EventClip} from '../simulation/eventReplay'
import {havana,openingEvent} from '../simulation/airOpening'
import {lookup,route,formPaths,embedded} from '../../shared/routes'
import {parseBlocs,parseCard,pickBloc,blocById,type WorldFact} from '../../shared/blocs'
import {applyUpdates,type BlocUpdates} from '../../shared/membership'
import {parseForces,pickCountry,forcesQuery,type ForceFact,type Measure} from '../../shared/forces'
import {archive,monitored} from '../../shared/catalog'
import {archivePath,parseEraDate} from '../../shared/era'
import type {Conflict,WarEvent,LiveState,Reading,Snapshot} from '../../shared/types'
import type {Violence} from '../../shared/violence'
import {baseline} from '../../worker/intelligence/escalation'
import {clamp} from '../../shared/time'
import type {StatusKind,Period} from '../../shared/insight'
import {pairForMap,replayPath,type ReplayAtlas,type Comparison} from '../simulation/comparison'
export const isSmall=()=>window.matchMedia('(max-width: 760px)').matches
const shortScreen=()=>window.matchMedia('(max-height: 590px)').matches
export const archiveDrawer=()=>isSmall()&&store().selected?.mode==='archive'&&(!!store().comparison||shortScreen())
export const resizePanel=(expanded:boolean)=>store().set({expanded,...(!expanded&&archiveDrawer()?{collapsed:true}:{})})
export type Toggles={borders:boolean; streets:boolean; labels:boolean;lights:boolean;control:boolean;markers:boolean;paths:boolean;units:boolean;rings:boolean}
export type Page='active'|'archive'|'forces'
export type Panel='overview'|'countries'|'reports'|'outlook'
export const speeds=[1,5,10,50]
export type Section='sources'|'coverage'|'guide'|'alerts'|'unsubscribe'|null
export const defaults:Toggles={borders:true,streets:true,labels:true,lights:true,control:true,markers:true,paths:true,units:true,rings:true}
export const initialReadings=Object.fromEntries(monitored.map(c=>[c.id,baseline(c)]))
export type Stream='connecting'|'connected'|'offline'|'cached'
type Action='zoomIn'|'zoomOut'|'campaign'|'locate'|'home'|'north'|'focus'|'clip'|'reset'
interface Store{
  selected:Conflict|null; page:Page; panel:Panel; collapsed:boolean; expanded:boolean; hovered:string|null; query:string
  archiveDate:number|null; setArchiveDate:(day:number|null,write?:boolean)=>void; eraHeight:number
  hide:StatusKind[]; period:Period; embed:boolean
  section:Section; blocs:string[]; toggleBloc:(id:string)=>void
  card:string|null; openCard:(id:string|null)=>void; world:WorldFact[]|'failed'|null; loadWorld:()=>void
  blocUpdates:BlocUpdates|null; loadBlocUpdates:()=>void
  measure:Measure; compare:string[]; toggleCompare:(code:string)=>void; forces:ForceFact[]|'failed'|null; loadForces:()=>void
  toggles:Toggles; focus:WarEvent|null; focusHeight:number; mapAction:{kind:Action;token:number}|null; loaded:boolean
  atlas:ReplayAtlas|null; comparison:Comparison|null; compareMaps:(id:string|null,time?:number,write?:boolean)=>void
  only:Violence|null; view:string; switchView:(id:string,at?:number)=>void
  clip:EventClip|null; replayEvent:(e:WarEvent)=>void; setClip:(elapsed:number,running:boolean)=>void; endClip:(timeline?:boolean)=>void
  replay:boolean; playing:boolean; time:number; speed:number; realTime:boolean; pan:boolean
  events:WarEvent[]; snapshots:Snapshot[]; phase:'idle'|'loading'|'ready'|'error'; live:Record<string,LiveState>; readings:Record<string,Reading>; stream:Stream; checked:number; service?:import('./live').Stamp
  set:(v:Partial<Store>)=>void; setToggle:(k:keyof Toggles)=>void; select:(c:Conflict|null,at?:number,write?:boolean)=>void
  seek:(t:number,play?:boolean)=>void; goLive:()=>void; action:(what:Action)=>void; showEvent:(e:WarEvent)=>void
}
let loadingForces=false,loadingWorld=false
export const useStore=create<Store>((set,get)=>({
  measure:'spending',compare:[],forces:null,card:null,world:null,blocUpdates:null,
  selected:null,hide:[],period:'all',embed:false,page:'active',panel:'overview',collapsed:false,expanded:false,query:'',hovered:null,section:null,blocs:[],toggles:defaults,focus:null,focusHeight:0,mapAction:null,loaded:false,
  clip:null,atlas:null,comparison:null,view:'all',replay:false,playing:false,time:Date.now(),speed:1,realTime:false,pan:true,
  events:[],only:null,snapshots:[],phase:'idle',live:{},readings:initialReadings,stream:'connecting',checked:0,
  archiveDate:null,eraHeight:0,
  setArchiveDate:(day,write=true)=>{
    const s=get()
    if(s.page!=='archive'||s.selected)return
    if(s.archiveDate!==day)set({archiveDate:day,hovered:null})
    // Scrubbing can fire much faster than the browser permits history writes.
    // Commit the shareable URL on release without filling the back stack.
    const chosen=get().blocs
    if(write)history.replaceState(null,'',archivePath(day)+(day!==null&&chosen.length?'&blocs='+chosen.join(','):''))
  },
  set:v=>set(v),
  toggleBloc:id=>set(s=>({blocs:pickBloc(s.blocs,id)})),
  // A bloc's card also marks its members on the globe.
  openCard:id=>set(s=>id?{card:id,blocs:s.blocs.includes(id)?s.blocs:pickBloc(s.blocs,id),hovered:null}:{card:null}),
  loadWorld:()=>{
    if(loadingWorld||Array.isArray(get().world))return
    loadingWorld=true
    set({world:null})
    fetch('/api/world').then(r=>r.ok?r.json():Promise.reject(Error('Unavailable')))
      .then(body=>set({world:(body as {facts:WorldFact[]}).facts}),()=>set({world:'failed'}))
      .finally(()=>{loadingWorld=false})
  },
  // Applies the changes the daily check published to every bloc, then hands out
  // a new list of chosen blocs so the map and the panels count again.
  loadBlocUpdates:()=>{
    if(get().blocUpdates)return
    fetch('/api/blocs').then(r=>r.ok?r.json():Promise.reject(Error('Unavailable'))).then((body:unknown)=>{
      const {checks,changes}=body as BlocUpdates
      const updates={checks:checks.filter(c=>blocById.has(c.bloc)),changes:changes.filter(c=>blocById.has(c.bloc))}
      applyUpdates(updates)
      // A new list only when members changed: other effects reload on it.
      set(s=>({blocUpdates:updates,blocs:updates.changes.some(c=>c.status==='published')?[...s.blocs]:s.blocs}))
    },()=>{})
  },
  toggleCompare:code=>set(s=>({compare:pickCountry(s.compare,code)})),
  loadForces:()=>{
    if(loadingForces||Array.isArray(get().forces))return
    loadingForces=true
    set({forces:null})
    fetch('/api/forces').then(r=>r.ok?r.json():Promise.reject(Error('Unavailable')))
      .then(body=>set({forces:(body as {forces:ForceFact[]}).forces}),()=>set({forces:'failed'}))
      .finally(()=>{loadingForces=false})
  },
  setToggle:k=>set(s=>({toggles:{...s.toggles,[k]:!s.toggles[k]}})),
  action:kind=>set(s=>({mapAction:{kind,token:(s.mapAction?.token??0)+1}})),
  compareMaps:(id,at,write=true)=>{
    const s=get(),c=s.selected
    if(!c||c.mode!=='archive')return
    const comparison=s.atlas?.pairs.find(p=>p.id===id)??null
    if(id&&!comparison)return
    const view=comparison?.theater??s.view
    const time=comparison?(at===comparison.times[0]?at:comparison.times[1]):s.time
    const keep=!!comparison&&comparison===s.comparison&&!s.focus
    set({view,time,comparison,clip:null,focus:null,section:null,playing:false,expanded:false,
      ...(comparison&&(isSmall()||shortScreen())?{collapsed:true}:{}),
      ...(keep?{}:{mapAction:{kind:comparison?'campaign':'home',token:(s.mapAction?.token??0)+1}})})
    if(write&&!s.embed)history.replaceState(null,'',replayPath(c,time,view,comparison))
  },
  switchView:(id,at)=>{
    const s=get()
    if(s.selected?.mode!=='archive'||id!=='all'&&!s.selected.views?.some(v=>v.id===id))return
    const [start,end]=rangeOf(s.selected)
    const pair=at===undefined?null:pairForMap(s.atlas,id,at)
    if(pair){s.compareMaps(pair.id,at);return}
    history.replaceState(null,'',replayPath(s.selected,at??s.time,id,null))
    set({comparison:null,view:id,clip:null,focus:null,section:null,expanded:false,
      ...(at===undefined?{}:{time:clamp(at,start,end),playing:false}),
      mapAction:{kind:at===undefined?'home':'campaign',token:(s.mapAction?.token??0)+1}})
  },
  select:(c,at,write=true)=>{
    const s=get()
    const page=c?(c.mode==='archive'?'archive':'active'):s.page
    const archiveDate=write&&page==='archive'?s.archiveDate:null
    // The fictional demo plays once. Direct links to a moment always open
    // paused and visitors who prefer reduced motion keep the live controls.
    const playDemo=c?.mode==='simulation'&&at===undefined&&typeof window!=='undefined'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const replay=playDemo||c?.mode==='archive'||at!==undefined
    const now=Date.now(),start=c?Date.parse(c.start):now,finish=c?.end?Date.parse(c.end):now
    const time=replay?clamp(at??start,start,finish):now
    const view=write?'all':c?.views?.find(v=>v.id===new URLSearchParams(location.search).get('view'))?.id??'all'
    set({selected:c,hide:[],period:'all',page,view,only:null,atlas:null,comparison:null,mapAction:null,panel:'overview',section:null,hovered:null,collapsed:c?.mode==='archive'&&shortScreen(),expanded:false,pan:true,
      archiveDate,query:write&&page==='archive'?s.query:'',focus:null,clip:null,playing:playDemo,replay,time,speed:1,realTime:false,phase:c?'loading':'idle',events:[],snapshots:[]})
    if(write)history.pushState(null,'',c?route(c)+(at!==undefined?'?t='+Math.round(time):''):page==='archive'?archivePath(archiveDate):page==='forces'?forcesPath():'/')
  },
  seek:(t,play=false)=>{
    const {selected:c,view,comparison,clip}=get()
    if(!c)return
    const time=clamp(t,Date.parse(c.start),c.end?Date.parse(c.end):Date.now())
    if(comparison||c.id==='cuba'&&location.search.includes('event='))history.replaceState(null,'',replayPath(c,time,view,null))
    set({comparison:null,replay:true,time,playing:play,focus:null,clip:null,...(clip?{collapsed:clip.previous.collapsed}:{})})
  },
  goLive:()=>{
    const c=get().selected
    if(c&&location.search)history.replaceState(null,'',route(c))
    set({replay:false,time:Date.now(),playing:false,focus:null,clip:null})
  },
  replayEvent:e=>{
    const s=get()
    if(s.selected?.id!==e.conflictId)return
    if(openingEvent(e)){
      s.seek(havana.order.timestamp,true)
      set({expanded:false,speed:1,realTime:false})
      s.action('home')
      return
    }
    if(!droneEvent(e)){s.seek(e.timestamp);return}
    const previous=s.clip?.previous??{time:s.time,replay:s.replay,collapsed:s.collapsed}
    set({clip:{event:e,elapsed:0,running:true,previous},focus:null,playing:false,replay:true,time:e.timestamp,
      collapsed:isSmall()||shortScreen()||s.collapsed,expanded:false,mapAction:{kind:'clip',token:(s.mapAction?.token??0)+1}})
  },
  setClip:(elapsed,running)=>{
    const clip=get().clip
    if(clip)set({clip:{...clip,elapsed:clamp(elapsed,0,clipDuration),running:running&&elapsed<clipDuration}})
  },
  endClip:(timeline=false)=>{
    const s=get(),clip=s.clip
    if(!clip)return
    if(s.selected&&location.search.includes('event='))history.replaceState(null,'',route(s.selected))
    if(timeline){s.seek(clip.event.timestamp);return}
    set({...clip.previous,clip:null,focus:null,playing:false,time:clip.previous.replay?clip.previous.time:Date.now()})
  },
  showEvent:e=>{get().endClip();set({focus:e,playing:false,expanded:false});if(e.coordinates)get().action('focus')}
}))
export const store=useStore.getState
// The year whose members the blocs show: Archive's chosen date, or null for today.
export const useBlocYear=()=>useStore(s=>s.page==='archive'&&!s.selected&&s.archiveDate!==null?new Date(s.archiveDate).getUTCFullYear():null)
export function openRoute(){
  const legacy=location.hash.startsWith('#/')
  const url=legacy?new URL(location.hash.slice(1),location.origin):new URL(location.href)
  const framed=embedded(url.pathname.replace(/\/+$/,''))
  if(framed){
    // The embed keeps its own address. The page around it owns the history.
    store().select(framed,undefined,false)
    store().set({embed:true,collapsed:true})
    return
  }
  const path=url.pathname.replace(/\/+$/,'')||'/'
  const c=lookup(path)??null
  const archiveDate=path==='/archive'?parseEraDate(url.searchParams.get('date')):null
  const at=url.searchParams.get('t')
  const event=url.searchParams.get('event')
  const opening=!!c&&!!event&&openingEvent({id:event,conflictId:c.id})
  const cursor=opening?havana.order.timestamp:c&&at&&Number.isFinite(Number(at))?Number(at):undefined
  const canonical=c?route(c):path==='/archive'||path==='/forces'||formPaths.includes(path)?path:'/'
  if(legacy||location.pathname!==canonical||path==='/archive'&&url.searchParams.has('date')&&archiveDate===null){
    const secret=path==='/unsubscribe'?url.searchParams.get('token'):null
    const query=new URLSearchParams()
    if(c&&event)query.set('event',event)
    if(archiveDate!==null)query.set('date',url.searchParams.get('date')!)
    else if(cursor!==undefined&&!opening)query.set('t',String(cursor))
    if(c?.mode==='archive'){
      for(const field of ['view','compare']){
        const value=url.searchParams.get(field)
        if(value&&/^[a-z0-9-]+$/.test(value))query.set(field,value)
      }
    }
    history.replaceState(null,'',canonical+(secret?'#token='+encodeURIComponent(secret):query.size?'?'+query:''))
  }
  // Archive shows blocs only for a chosen date, with that year's members. A link
  // without blocs leaves the comparison as it was, for the way back.
  if(!c&&(path==='/'||path==='/forces'||archiveDate!==null&&url.searchParams.has('blocs')))store().set({blocs:parseBlocs(url.search)})
  // A bloc card opens from its own link, on Active only.
  const card=!c&&path==='/'?parseCard(url.search):null
  if(card)store().openCard(card)
  else store().set({card:null})
  if(!c&&path==='/forces')store().set(parseForces(url.search))
  store().select(c,cursor,false)
  if(!c)store().set({archiveDate,page:path==='/archive'?'archive':path==='/forces'?'forces':'active',section:path==='/unsubscribe'?'unsubscribe':path==='/alerts'?'alerts':null})
}
export const rangeOf=(c:Conflict)=>[Date.parse(c.start),c.end?Date.parse(c.end):Date.now()] as const
export const archived=archive
export const forcesPath=()=>{
  const {measure,compare,blocs}=store(),query=forcesQuery(measure,compare)
  return '/forces'+(query||blocs.length?'?'+[query,blocs.length?'blocs='+blocs.join(','):''].filter(Boolean).join('&'):'')
}
