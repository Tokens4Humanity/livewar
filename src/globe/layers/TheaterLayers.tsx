import {useEffect,useMemo,useRef,useState} from 'react'
import type {Map as MapGL} from 'maplibre-gl'
import {MapLibreOverlay} from '@deck.gl/maplibre'
import {AmbientLight,DirectionalLight,LightingEffect,type Layer,type PickingInfo} from '@deck.gl/core'
import {PathLayer,ScatterplotLayer,GeoJsonLayer,IconLayer} from '@deck.gl/layers'
import {TripsLayer} from '@deck.gl/geo-layers'
import {ScenegraphLayer} from '@deck.gl/mesh-layers'
import {DAY,type Model,type Conflict,type WarEvent,type Snapshot,type LonLat} from '../../../shared/types'
import {dateOf,atUTC,clamp} from '../../../shared/time'
import {simUnits,surfaceHeading} from '../../../data/simulated/movements'
import {store,useStore,type Toggles,isSmall} from '../../app/store'
import {mapsAt} from '../../../shared/territory'
import {isAttack} from '../../../shared/violence'
import {mapEvents,sampleJet,samplePath} from '../../simulation/engine'
import {jetRoute} from '../../simulation/playback'
import {useEvents} from '../../simulation/hooks'
import {reduced} from '../camera'
import {attachRelief} from './relief'
import {attackLayers} from './attacks'
import {historicalLayers} from './historical'
import {archiveLabels} from './annotations'
import {Mini} from '../../components/Shared'
import {flightGlyphs,type Glyph} from './flight'
import {styledUnit,unitShadow} from './unitStyle'
import {modelOf} from '../../../shared/models'
import {regionalSymbol,regionalAt} from '../../../shared/regional'
import {countryLabel,outlineOf,regionGlyph} from './regional'
import {havana,openingFrame,openingPhase} from '../../simulation/airOpening'
import {clipFrame,type EventClip} from '../../simulation/eventReplay'
import {isClaim} from '../../../shared/insight'

type P=[number,number,number]
type Color=[number,number,number,number]
// Claims are diamonds that read by shape, as in the panel: filled when
// corroborated, outlined when reported, half filled when disputed.
const diamonds=new Map<string,{id:string;url:string;width:number;height:number}>()
export function diamond(status:string,[r,g,b,a]:Color){
  const id=status+':'+[r,g,b,a].join(',')
  let icon=diamonds.get(id)
  if(!icon){
    const ink='rgba('+r+','+g+','+b+','+(a/255).toFixed(3)+')',rim='rgba(255,234,226,.85)',hollow='rgba(6,10,16,.6)'
    const outer='M24 2 46 24 24 46 2 24Z',inner='M24 7 41 24 24 41 7 24Z'
    const body=status==='corroborated'?'<path d="'+outer+'" fill="'+ink+'" stroke="'+rim+'" stroke-width="3"/>':
      '<path d="'+outer+'" fill="'+rim+'"/><path d="'+inner+'" fill="'+hollow+'" stroke="'+ink+'" stroke-width="6"/>'+
      (status==='disputed'?'<path d="M24 7 41 24 24 41Z" fill="'+ink+'"/>':'')
    icon={id,url:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">'+body+'</svg>'),width:48,height:48}
    diamonds.set(id,icon)
  }
  return icon
}
const colors=[[74,161,255],[255,95,84],[255,202,99]] as const
const color=(n:number|undefined,a=255):Color=>[...(colors[n??1]??colors[2]),a]
const trailLength=29
const durationOf=(e:WarEvent)=>e.end?Math.max(1,e.end-e.timestamp):DAY
function glyph(e:WarEvent,t:number,meter:number,chosen:boolean):Glyph{
  const path=e.path??[e.coordinates!]
  const air=['airforce','drone','helicopter'].includes(e.unit_type??'')
  const elapsed=clamp((t-e.timestamp)/durationOf(e))
  const moving=e.status==='simulated'&&path.length>1
  const progress=moving&&!air?elapsed*elapsed*(3-2*elapsed):elapsed
  const sample=jetRoute(e)?sampleJet:samplePath
  const {position,yaw}=sample(path,progress)
  const size=(chosen?1.27:1)*(isSmall()?.68:1)*(e.status==='simulated'?20.5:e.status==='reconstruction'?17:e.unit_type==='strike'?19.5:13)
  const altitude=(r:number)=>meter*(air?size*(.6+1.15*Math.sin(r*Math.PI)):size*.26)
  const loc:P=[...position,altitude(progress)]
  const verts:P[]=[],timestamps:number[]=[]
  if(path.length>1){
    const steps=(path.length-1)*12
    // On a closed flight path the tail can belong to the previous lap.
    // Rotate the sampling start so the trail never vanishes at the seam.
    const loop=air&&path[0][0]===path.at(-1)![0]&&path[0][1]===path.at(-1)![1]
    const first=loop?Math.min(0,Math.floor((progress-trailLength/100)*steps)):0
    for(let i=first;i<=first+steps;i++){
      const u=(i<0?i+steps:i)/steps
      const {position:p}=sample(path,u)
      verts.push([...p,air?altitude(u):meter*.9])
      timestamps.push((i/steps-progress)*100)
    }
  }
  let bank=0
  if(moving&&jetRoute(e)){
    const turn=(sample(path,progress+.045).yaw-sample(path,progress-.045).yaw)*Math.PI/180
    bank=clamp(35*Math.sin(turn),-26,26)
  }
  const angle=path.length>1?yaw:chosen?28:-24
  return {e,pos:loc,angle:e.status==='simulated'&&!air?surfaceHeading(e,elapsed,angle):angle,bank,progress,path:verts,timestamps,size,air,chosen}
}
// A viewport-relative entrance is visual context, never a new geographic
// observation. Keep it out of WarEvent.path, the feed and the saved record.
function droneGlyph(clip:EventClip,map:MapGL):Glyph{
  const {event:e,elapsed}=clip,{travel}=clipFrame(elapsed)
  const dest=map.project(e.coordinates),padding=map.getPadding()
  const space=map.getContainer().clientWidth-(padding.left??0)-(padding.right??0)
  const room=map.getContainer().clientHeight-(padding.top??0)-(padding.bottom??0)
  const width=Math.max(98,Math.min(440,space*(isSmall()?.64:.72)))
  const height=Math.min(98,room*.22)
  const meter=40075016.68*Math.cos(e.coordinates[1]*Math.PI/180)/(512*2**map.getZoom())
  const size=isSmall()?19.5:24
  const recorded=e.path&&e.path.length>1?e.path:null
  const at=(t:number):P=>{
    const point=recorded?samplePath(recorded,t).position:map.unproject([
      dest.x-width*(1-t),dest.y+height*((1-t)*.65-.76*Math.sin(Math.PI*t))
    ]).toArray()
    const z=meter*(size*1.35+Math.min(52,room*.1)*Math.sin(Math.PI*t))
    return [point[0],point[1],z]
  }
  const pos=at(travel)
  const path=Array.from({length:41},(_,i)=>at(i/40))
  const angle=recorded?samplePath(recorded,travel).yaw:35-map.getBearing()+16*Math.cos(Math.PI*travel)
  return {e,pos,angle,path,timestamps:path.map((_,i)=>(i/40-travel)*100),size,air:true,progress:travel,chosen:true}
}

function selectDrawables(c:Conflict,events:WarEvent[],time:number,focus:WarEvent|null,map:MapGL,replay:boolean){
  const clip=store().clip
  if(clip)return {pins:[],models:[droneGlyph(clip,map)]}
  const list=mapEvents(c,events,time)
  const sim=c.mode==='simulation'
  const actors=sim?simUnits(time,replay&&!store().realTime):[]
  // A report marks a place. Never clone the moving unit at the report's
  // coordinates or leave a finished mission on the map while a card is open.
  let selected=focus
  if(sim&&focus){
    const active=actors.find(a=>a.id===focus.id)??list.find(a=>a.id===focus.id)
    selected=active??(focus.id.startsWith('mock-')?{...focus,unit_type:null}:null)
  }
  const all=selected?[selected,...actors,...list]:[...actors,...list]
  const known=new Set<string>()
  const used:{x:number;y:number}[]=[]
  const pins:WarEvent[]=[],models:Glyph[]=[]
  const meter=40075016.68*Math.cos(map.getCenter().lat*Math.PI/180)/(512*2**map.getZoom())
  const phase=replay&&openingPhase(c,time)
  if(phase){
    const p=map.getPadding(),el=map.getContainer()
    models.push(...flightGlyphs(time,meter,Math.min(el.clientWidth-(p.left??0)-(p.right??0),el.clientHeight-(p.top??0)-(p.bottom??0))))
  }
  for(const item of all){
    if(phase&&time<havana.impact.timestamp&&item.id===havana.impact.id)continue
    if(known.has(item.id)||!item.coordinates)continue
    known.add(item.id)
    const chosen=focus?.id===item.id
    const g=glyph(item,time,meter,chosen)
    const p=map.project(g.pos.slice(0,2) as LonLat)
    const collides=used.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<(isSmall()?29:42))
    const local=p.x>0&&p.x<map.getContainer().clientWidth&&p.y>0&&p.y<map.getContainer().clientHeight
    const show=modelOf(item)&&(chosen||c.mode==='simulation'||(!collides&&local&&models.length<11))
    if(show){models.push(g);used.push(p)}
    else pins.push(item)
  }
  return {pins,models}
}
function controlLayer(frame:Snapshot){
  return new GeoJsonLayer({id:'territory-'+(frame.theater??'all'),data:frame.display??frame.data,pickable:false,filled:true,stroked:true,
    getFillColor:f=>color(f.properties?.side,f.properties?.contextKm?(f.properties.side===0?10:12):f.properties?.side===0?45:72),
    getLineColor:f=>f.properties?.contextKm?[0,0,0,0]:f.properties?.side===-1?[255,224,175,238]:color(f.properties?.side,178),
    getLineWidth:f=>f.properties?.side===-1?2.45:1.04,lineWidthUnits:'pixels',lineJointRounded:true,
    parameters:{depthWriteEnabled:false,depthCompare:'always'}})
}
function scene(c:Conflict,items:WarEvent[],time:number,focus:WarEvent|null,map:MapGL,replay:boolean,options:Toggles,
               frames:Snapshot[],animated:boolean,annotate?:ReturnType<typeof archiveLabels>,region?:Glyph){
  const {pins:places,models}=selectDrawables(c,items,time,focus,map,replay)
  if(region)models.push(region)
  const [attacks,pins]=[places.filter(isAttack),places.filter(p=>!isAttack(p))]
  annotate?.(frames[0],[
    ...models.map(g=>({xy:[g.pos[0],g.pos[1]] as LonLat,radius:options.units?g.size*(c.mode==='simulation'?1.15:1.35):6})),
    ...options.rings?places.map(p=>({xy:p.coordinates!,radius:7})):[]
  ])
  const layers:Layer[]=[],units:Layer[]=[]
  const opening=replay&&!store().clip&&openingPhase(c,time)
  const impact=c.mode==='simulation'&&models.find(g=>g.e.unit_type==='strike')
  const tick=impact?impact.progress:opening?openingFrame(time).aftermath:animated?(performance.now()%2200)/2200:.4
  if(options.control)for(const frame of frames){
    if(c.mode==='archive')layers.push(...historicalLayers(frame,store().atlas,store().comparison))
    else layers.push(controlLayer(frame))
  }
  const nonCombat=(p:WarEvent)=>p.id.startsWith('milestone-')&&['ceasefire','diplomatic_shift','statement'].includes(p.event_type)
  const spot=(p:WarEvent):Color=>nonCombat(p)?[114,213,243,235]:p.status==='simulated'||p.status==='reconstruction'?color(p.side):p.status==='reported'?[255,196,84,219]:p.event_type==='clash'?[255,126,82,216]:[255,76,80,224]
  const depth={depthWriteEnabled:false,depthCompare:'always' as const}
  const clip=store().clip
  if(clip){
    const {event,elapsed}=clip,{pulse}=clipFrame(elapsed)
    const location=event.coordinates
    const amber:Color=[255,207,119,233]
    if(options.rings){
      const base=event.precisionKm??0
      if(base>0)layers.push(new ScatterplotLayer({id:'replay-area',data:[location],getPosition:location,radiusUnits:'meters',getRadius:base*1000,
        getFillColor:[255,205,119,22],stroked:true,getLineColor:[255,221,167,134],lineWidthUnits:'pixels',getLineWidth:1.6,parameters:depth}))
      layers.push(new ScatterplotLayer({id:'replay-center',data:[location],getPosition:location,radiusUnits:'pixels',getRadius:11,
        getFillColor:[255,173,66,100],stroked:true,getLineColor:amber,lineWidthUnits:'pixels',getLineWidth:2,parameters:depth}))
      if(pulse>0&&pulse<1)layers.push(new ScatterplotLayer({id:'replay-pulse',data:[location],getPosition:location,radiusUnits:'pixels',getRadius:13+59*pulse,
        filled:false,stroked:true,getLineColor:[255,213,138,Math.round(245*(1-pulse))],lineWidthUnits:'pixels',getLineWidth:3,parameters:depth}))
    }
    const pt=models[0].pos
    if(options.paths)layers.push(new PathLayer({id:'flight-height',data:[pt],getPath:()=>[[pt[0],pt[1],0],pt],getColor:[215,238,255,170],
      getWidth:1.5,widthUnits:'pixels',parameters:depth}))
  }
  if(focus?.coordinates&&focus.precisionKm){
    layers.push(new ScatterplotLayer<WarEvent>({id:'location-precision',data:[focus],getPosition:e=>e.coordinates!,radiusUnits:'meters',getRadius:e=>(e.precisionKm??10)*1000,lineWidthUnits:'pixels',getLineWidth:1.45,stroked:true,getLineColor:[255,230,178,180],getFillColor:[255,213,167,24],parameters:depth}))
  }
  if(options.rings&&pins.length){
    layers.push(new ScatterplotLayer<WarEvent>({id:'area-glow',data:pins,getPosition:e=>e.coordinates!,radiusUnits:'meters',getRadius:e=>(e.precisionKm??10)*1000,radiusMinPixels:8,radiusMaxPixels:28,
      getFillColor:e=>[...spot(e).slice(0,3),e.id===focus?.id?90:17] as Color,parameters:depth}))
    const claims=pins.filter(isClaim),dots=pins.filter(p=>!isClaim(p))
    const radius=(e:WarEvent)=>e.id===focus?.id?8:3.3+Math.min(5,Math.log(e.weight??1))
    if(claims.length)layers.push(new IconLayer<WarEvent>({id:'event-claims',data:claims,pickable:true,getPosition:e=>e.coordinates!,
      getIcon:e=>diamond(e.status,spot(e)),sizeUnits:'pixels',getSize:e=>radius(e)*2.9,updateTriggers:{getSize:focus?.id},parameters:depth}))
    layers.push(new ScatterplotLayer<WarEvent>({id:'events',data:dots,pickable:true,getPosition:e=>e.coordinates!,radiusUnits:'pixels',getRadius:radius,stroked:true,lineWidthUnits:'pixels',getLineWidth:1.05,getLineColor:[255,230,221,202],getFillColor:spot,parameters:depth}))
    const pulses=pins.slice(0,6).filter(p=>p.status!=='simulated'&&!nonCombat(p))
    layers.push(new ScatterplotLayer<WarEvent>({id:'event-ripples',data:pulses,getPosition:e=>e.coordinates!,radiusUnits:'pixels',getRadius:7+22*tick,stroked:true,filled:false,lineWidthUnits:'pixels',getLineWidth:1.5,getLineColor:[255,132,79,Math.round(222*(1-tick))],parameters:depth}))
  }
  if(options.rings&&attacks.length)layers.push(...attackLayers(attacks,[...pins,...models.map(g=>g.e)].flatMap(e=>e.coordinates?[e.coordinates]:[]),focus?.id))
  if(options.paths){
    const paths=models.filter(g=>g.path.length)
    const meters=40075016.68*Math.cos(map.getCenter().lat*Math.PI/180)/(512*2**map.getZoom())
    const vectors=paths.filter(g=>g.visual!=='airforce'&&(c.mode!=='simulation'||g.chosen||!g.air&&g.progress<.9))
    const arrows=vectors.filter(g=>!g.air&&g.progress<.9).map(g=>{
      const idx=Math.min(g.path.length-1,Math.floor((g.path.length-1)*g.progress)+Math.max(3,Math.floor(g.path.length*.22)))
      const [x,y,z]=g.path[idx],prev=g.path[idx-1]
      const scale=meters*7.5/111320,co=Math.cos(y*Math.PI/180)
      const theta=Math.atan2(y-prev[1],(x-prev[0])*co)
      const wing=(angle:number):P=>[x-scale*Math.cos(angle)/co,y-scale*Math.sin(angle),z]
      return {e:g.e,vertices:[wing(theta-.55),g.path[idx],wing(theta+.55)]}
    })
    if(arrows.length)layers.push(new PathLayer<(typeof arrows)[number]>({id:'arrow-heads',data:arrows,getPath:g=>g.vertices,widthUnits:'pixels',getWidth:2,getColor:g=>color(g.e.side,251),capRounded:true,jointRounded:true,parameters:depth}))
    if(paths.length){
      if(vectors.length&&!opening&&(!clip||clip.event.path))layers.push(new PathLayer<Glyph>({id:'vectors',data:vectors,
        getPath:g=>c.mode==='simulation'&&!g.chosen?g.path.slice(Math.floor(g.progress*(g.path.length-1))):g.path,
        widthUnits:'pixels',getWidth:g=>g.air?1.65:1.55,getColor:g=>color(g.e.side,119),capRounded:true,jointRounded:true,parameters:depth}))
      layers.push(new TripsLayer<Glyph>({id:'moving-trails',data:paths,getPath:g=>g.path,getTimestamps:g=>g.timestamps,currentTime:0,trailLength:opening?100:clip?52:trailLength,fadeTrail:true,widthUnits:'pixels',getWidth:g=>g.visual==='glide'?4.5:g.visual?2.45:clip?4.5:3.3,getColor:g=>g.visual==='glide'?[255,192,87]:g.visual||clip||g.e.side===0?[143,218,255]:[255,191,116],capRounded:true,jointRounded:true,parameters:depth}))
    }
  }
  if(options.rings){
    const ground=models.filter(g=>!g.visual&&g.e.unit_type!=='strike')
    layers.push(new ScatterplotLayer<Glyph>({id:'unit-feet',data:ground,getPosition:g=>[g.pos[0],g.pos[1]],getRadius:g=>clip?7:g.size*1.1,radiusUnits:'pixels',stroked:true,getLineWidth:1.45,lineWidthUnits:'pixels',
      getFillColor:g=>clip?[151,216,255,65]:color(g.e.side,55),
      getLineColor:g=>clip?[176,223,255,212]:color(g.e.side,218),parameters:depth}))
    const targets=models.filter(g=>!g.visual&&g.e.unit_type==='strike')
    if(targets.length)layers.push(new ScatterplotLayer<Glyph>({id:'impact',data:targets,getPosition:g=>[g.pos[0],g.pos[1]],getRadius:12+tick*37,radiusUnits:'pixels',stroked:true,getLineWidth:2,lineWidthUnits:'pixels',getFillColor:[255,103,23,Math.round(59*(1-tick))],getLineColor:[255,146,82,Math.round(244*(1-tick))],parameters:depth}))
  }
  if(options.units){
    const groups=new Map<Model,Glyph[]>()
    for(const g of models){
      const k=clip?'drone':g.visual??modelOf(g.e)!
      if(!groups.has(k))groups.set(k,[])
      groups.get(k)!.push(g)
    }
    for(const [key,data] of groups){
      const size=data[0].size
      const target=styledUnit(key)?units:layers
      target.push(new ScenegraphLayer<Glyph>({id:'models-'+key,data,scenegraph:'/models/'+key+'.glb',getPosition:g=>g.pos,
        sizeScale:1,sizeMinPixels:size,sizeMaxPixels:size,getScale:g=>[g.size/size,g.size/size,g.size/size],
        getOrientation:g=>[g.pitch??0,g.angle,90+(g.bank??0)],pickable:true,_lighting:'pbr',_animations:animated?{'*':{speed:1}}:null,
        parameters:{depthCompare:'less-equal',depthWriteEnabled:true}}))
    }
  }else if(models.length){
    layers.push(new ScatterplotLayer<Glyph>({id:'unit-dots',data:models,pickable:true,getPosition:g=>g.pos,getRadius:4,radiusUnits:'pixels',getFillColor:g=>g.visual==='glide'?[255,197,72,255]:g.visual?color(0):color(g.e.side),parameters:depth}))
  }
  return {layers,units}
}
function count(layers:Layer[],id:string){
  const data=layers.find(l=>l.id===id)?.props.data
  return Array.isArray(data)?data.length:0
}
function picked(info:PickingInfo|null):WarEvent|null{
  const obj=info?.object
  return obj?.e??(obj?.event_type?obj:null)
}
export default function TheaterLayers({map,c}:{map:MapGL;c:Conflict}){
  const events=useEvents(),ref=useRef(events)
  ref.current=events
  const reports=useMemo(()=>c.mode==='monitored'?events.flatMap(e=>regionalSymbol(c,e)??[]):[],[events,c])
  const regional=useRef(reports),button=useRef<HTMLButtonElement>(null)
  regional.current=reports
  const [tip,setTip]=useState<{e:WarEvent;x:number;y:number}|null>(null)
  const [issue,setIssue]=useState(false)
  const annotations=useRef<HTMLDivElement>(null)
  const toggles=useStore(s=>s.toggles)
  useEffect(()=>{
    const release=attachRelief(map,c)
    const annotate=annotations.current?archiveLabels(map,c,annotations.current):undefined
    const lighting=()=>new LightingEffect({
      ambient:new AmbientLight({color:[245,250,255],intensity:1.5}),
      sun:new DirectionalLight({color:[255,246,236],intensity:2.65,direction:[-.6,.45,-1]}),
      bounce:new DirectionalLight({color:[155,197,255],intensity:1.7,direction:[.55,-.8,-.4]})
    })
    let lastId=''
    const hovered:[PickingInfo|null,PickingInfo|null]=[null,null]
    const makeOverlay=(index:0|1)=>new MapLibreOverlay({
      id:index?'unit-models':'theater-map',interleaved:false,layers:[],effects:[lighting()],useDevicePixels:Math.min(2,devicePixelRatio),
      style:index?{filter:unitShadow}:undefined,
      onHover:(info)=>{
        hovered[index]=info.picked?info:null
        const hit=hovered[1]??hovered[0]
        const e=hit&&!store().focus&&!store().clip?picked(hit):null
        const id=e?.id??''
        if(id===lastId)return
        lastId=id;setTip(e&&hit?{e,x:hit.x,y:hit.y}:null)
        map.getCanvas().style.cursor=e?'pointer':''
      },
      onError:err=>{console.warn('3D layer',err.message);setIssue(true)}
    })
    const overlay=makeOverlay(0)
    // Only the models receiving a shadow go on this transparent canvas. Allocate
    // it on demand, so a theater with only reports or impacts uses one overlay.
    let icons:MapLibreOverlay|undefined
    map.addControl(overlay)
    const canvas=map.getCanvas()
    let down:PointerEvent|null=null
    const press=(e:PointerEvent)=>{down=e.isPrimary&&e.button===0?e:null}
    const clear=()=>{down=null;hovered.fill(null);lastId='';setTip(null);canvas.style.cursor=''}
    const releasePick=(e:PointerEvent)=>{
      const start=down
      clear()
      if(!start||start.pointerId!==e.pointerId||Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)>5)return
      const rect=canvas.getBoundingClientRect()
      const at={x:e.clientX-rect.left,y:e.clientY-rect.top,radius:e.pointerType==='touch'?12:5}
      const info=icons?.pickObject(at)??overlay.pickObject(at)
      const item=picked(info)
      if(store().clip)return
      if(item)store().showEvent(item)
      else if(store().focus)store().set({focus:null})
    }
    canvas.addEventListener('pointerdown',press)
    canvas.addEventListener('pointerup',releasePick)
    canvas.addEventListener('pointercancel',clear)
    canvas.addEventListener('pointerleave',clear)

    let handle=0,last=0,dirty=true,stopped=false,flying=false,orbitTime=0
    let anchor:LonLat|undefined,shown:WarEvent|undefined,ring:LonLat[]|undefined,loadingShape=false
    const badge=button.current
    if(badge)countryLabel(map,c.flags[0]).then(point=>{anchor=point;dirty=true}).catch(()=>{})
    const openReport=()=>{if(shown)store().showEvent(shown)}
    badge?.addEventListener('click',openReport)
    const mark=()=>{dirty=true}
    const moving=()=>{dirty=true;if(lastId)clear()}
    const un=useStore.subscribe(mark)
    map.on('move',moving)
    function draw(now:number){
      if(stopped)return
      handle=requestAnimationFrame(draw)
      const s=store()
      if(s.selected?.id!==c.id||document.hidden)return
      const anim=!reduced()&&(!s.replay||s.playing||!!s.clip?.running)
      const opening=s.replay&&!s.clip&&openingPhase(c,s.time)
      if(!dirty&&!anim||now-last<(s.clip||opening||flying?16:isSmall()?65:42))return
      if(anim)orbitTime+=Math.min(now-last,100)
      dirty=false;last=now
      const time=s.replay?s.time:Date.now(),frames=mapsAt(s.snapshots,time,s.view)
      const item=badge&&anchor&&s.toggles.units&&!s.clip?regionalAt(regional.current,time):undefined
      if(item?.model==='airforce'&&!loadingShape){
        loadingShape=true
        outlineOf(c.flags[0]).then(points=>{ring=points;orbitTime=0;dirty=true}).catch(()=>{})
      }
      const region=item&&anchor&&badge?regionGlyph(map,anchor,ring,item,badge,isSmall(),orbitTime,s.focus?.id===item.event.id):undefined
      shown=region?.e
      if(badge&&badge.hidden===!!shown)badge.hidden=!shown
      const {layers,units}=scene(c,ref.current,time,s.focus,map,s.replay,s.toggles,frames,anim,annotate,region)
      flying=region?.visual==='airforce'||units.some(l=>l.id==='models-airforce')&&(s.playing||c.mode==='simulation'&&!s.replay)
      overlay.setProps({layers,_animate:anim})
      if(units.length&&!icons){
        icons=makeOverlay(1)
        map.addControl(icons)
      }
      icons?.setProps({layers:units,_animate:anim&&units.length>0})
      const d=map.getContainer().dataset
      d.clip=s.clip?.event.id??''
      d.opening=opening||''
      const aircraft=layers.find(l=>l.id==='models-fighter')?.props.data
      d.aircraft=String(Array.isArray(aircraft)?aircraft.length:0)
      d.gliding=String(layers.some(l=>l.id==='models-glide'))
      d.strike=String(layers.some(l=>l.id==='models-strike'||l.id==='impact'))
      d.comparison=s.comparison?.id??''
      if(c.attacks){
        d.fighting=String(count(layers,'events'))
        d.attacks=String(count(layers,'attacks'))
      }
      d.hatched=String(layers.some(l=>l.id.endsWith('-change')))
      d.deep=String(map.getZoom()>=9.6&&c.mode==='monitored')
      d.models=String(units.length+layers.filter(l=>l.id.startsWith('models-')).length);d.snapshot=frames.map(f=>f.id).join(',');d.view=s.view
    }
    handle=requestAnimationFrame(draw)
    return ()=>{
      badge?.removeEventListener('click',openReport)
      canvas.removeEventListener('pointerdown',press)
      canvas.removeEventListener('pointerup',releasePick)
      canvas.removeEventListener('pointercancel',clear)
      canvas.removeEventListener('pointerleave',clear)
      for(const field of ['deep','clip','opening','aircraft','gliding','strike','comparison','hatched','models','fighting','attacks','view','snapshot'])delete map.getContainer().dataset[field]
      stopped=true;un();cancelAnimationFrame(handle);map.off('move',moving);map.getCanvas().style.cursor=''
      icons?.finalize();overlay.finalize();release()
    }
  },[map,c])
  useEffect(()=>{
    if(map.getLayer('replay-names'))map.setLayoutProperty('replay-names','visibility',toggles.labels?'visible':'none')
    if(map.getLayer('period-borders'))map.setLayoutProperty('period-borders','visibility',toggles.borders?'visible':'none')
  },[map,toggles.labels,toggles.borders])
  const tipModel=tip&&(regionalSymbol(c,tip.e)?.model??modelOf(tip.e))
  return <>
    {c.mode==='monitored'&&<button ref={button} className="region-report" hidden/>}
    {(c.mode==='archive'||c.mode==='simulation')&&<div className={'historical-labels'+(c.mode==='simulation'?' simulation':'')} ref={annotations}/>}
    {tip&&!isSmall()&&<div className="unit-tip glass" style={{left:clamp(tip.x+12,12,innerWidth-246),top:clamp(tip.y-73,12,innerHeight-107)}}>{tipModel&&<Mini kind={tipModel} size={36}/>}<div><b>{tip.e.title}</b><small>{tip.e.actor} · {dateOf(tip.e.timestamp,c.mode!=='archive')} {tip.e.precision==='minute'&&atUTC(tip.e.timestamp)}</small></div></div>}
    {issue&&<div className="map-warning">One or more 3D layers could not be drawn.</div>}
  </>
}

