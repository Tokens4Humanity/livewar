import {useState,useRef,useEffect,useLayoutEffect,type CSSProperties} from 'react'
import {Map as MapGL,setWorkerUrl} from 'maplibre-gl'
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import {monitored} from '../../shared/catalog'
import type {Conflict} from '../../shared/types'
import {level} from '../../worker/intelligence/escalation'
import {store,useStore,isSmall,useBlocYear} from '../app/store'
import {archivePeriod,useArchiveRows} from '../app/archive'
import {Duration,Flags,Score} from '../components/Shared'
import {earthStyle,localDetail,styleOptions} from './style'
import {openingPhase} from '../simulation/airOpening'
import {cameraTarget,earthZoom,home,installOrbit,padding,patrolTarget,reduced} from './camera'
import {positionPins,type Box} from './markers'
import {attachStreets,streetVisibility,detailZoom} from './streets'
import {stars} from './stars'
import {useBlocLayer,blocColors} from './layers/blocs'
import {useForcesLayer} from './layers/forces'
import {measures} from '../../shared/forces'
import {format,useRanking} from '../components/Forces'
import {blocs,blocsOf,membersIn} from '../../shared/blocs'
import {countryName} from '../components/Blocs'
import {lazy,Suspense} from 'react'
const TheaterLayers=lazy(()=>import('./layers/TheaterLayers'))
setWorkerUrl(worker)
const noWars:Conflict[]=[]
function Pins({map}:{map:MapGL}){
  const root=useRef<HTMLDivElement>(null)
  const hover=useStore(s=>s.hovered),readings=useStore(s=>s.readings),selected=useStore(s=>s.selected)
  const show=useStore(s=>s.toggles.markers)
  const browsing=useStore(s=>s.page==='archive'&&!s.selected)
  // Forces shades whole countries, so conflict markers step aside there.
  const forces=useStore(s=>s.page==='forces'&&!s.selected)
  const historical=useArchiveRows()
  const wars=forces?noWars:browsing?historical:monitored
  const c=wars.find(k=>k.id===hover)
  useLayoutEffect(()=>{
    let tools:Box[]=[]
    const draw=()=>{if(root.current)positionPins(map,wars,root.current,hover,!show||!!selected,browsing,tools)}
    // Measure the floating controls on layout changes only, never per orbit frame.
    const measure=()=>{
      const buttons=browsing?document.querySelectorAll('.screen-tools,.nav-tools,.mobile-brand,.sources-link,.reopen'):[]
      tools=Array.from(buttons,el=>el.getBoundingClientRect()).filter(r=>r.width>0)
        .map(r=>[r.left-3,r.top-3,r.right+3,r.bottom+3])
      draw()
    }
    measure()
    map.on('move',draw);map.on('resize',measure)
    return ()=>{map.off('move',draw);map.off('resize',measure)}
  },[map,hover,show,selected,wars,browsing])
  useEffect(()=>{
    // An archived war can be on the far hemisphere. Allow a deliberate
    // list or timeline hover to reveal it without opening the replay.
    if(!browsing||!show||!c||isSmall())return
    const timer=setTimeout(()=>{
      if(!root.current?.querySelector<HTMLElement>('[data-pin="'+c.id+'"]')?.hidden)return
      const el=map.getContainer()
      map.easeTo({center:c.center,zoom:earthZoom(el.clientWidth,el.clientHeight,c.center[1]),
        pitch:0,bearing:0,duration:reduced()?0:610})
    },380)
    return ()=>clearTimeout(timer)
  },[browsing,show,c,map])
  return <div ref={root} className="pin-wrap">
    {wars.map((c,i)=><div className={'pin '+(hover===c.id?'hot':'')} data-pin={c.id} key={c.id} style={{'--tone':browsing?'#88c4ff':level(readings[c.id].score).color,'--delay':-i*1.336+'s'} as CSSProperties}>
      <span className="leader"/>
      <button className="pin-button" aria-label={'Open '+c.name} onMouseEnter={()=>store().set({hovered:c.id})} onMouseLeave={()=>store().set({hovered:null})}
      onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))store().set({hovered:c.id})}} onBlur={()=>store().set({hovered:null})}
      onClick={()=>store().select(c)}><i/></button>
      <span className="pin-label">{browsing&&c.mode==='archive'&&!c.shortOperation&&c.id!=='falklands'?c.name:c.label}</span>
    </div>)}
    {c&&show&&!selected&&!isSmall()&&<div className="map-tip glass" role="tooltip">
      <div className="tip-heading"><Flags c={c}/><strong>{c.name}</strong></div>
      <p>{c.parties.join(' · ')}</p>
      <div className="row-between">{browsing?<span className="duration-small">{archivePeriod(c)}</span>:<><Duration c={c} compact/><Score value={readings[c.id].score} words/></>}</div>
    </div>}
  </div>
}
const none:string[]=[]
function BlocTip({map}:{map:MapGL}){
  const chosen=useStore(s=>s.selected||s.page==='archive'&&s.archiveDate===null?none:s.blocs)
  const year=useBlocYear()
  // On Forces the blocs only outline their members, over the shading of the measure.
  const forces=useStore(s=>s.page==='forces')
  const hover=useBlocLayer(map,chosen,forces,year)
  if(!hover||forces)return null
  const all=year===null?blocsOf(hover.code):blocs.filter(b=>{const m=membersIn(b,year);return m.dated.includes(hover.code)||m.undated.includes(hover.code)})
  const unsure=(id:string)=>year!==null&&membersIn(blocs.find(b=>b.id===id)!,year).undated.includes(hover.code)
  return <div className="bloc-tip glass" role="tooltip" style={{left:hover.x+14,top:hover.y+14}}>
    <strong>{countryName(hover.code)}{year!==null&&' · '+year}</strong>
    <div>{all.map(b=><span key={b.id}>{chosen.includes(b.id)&&<i style={{background:blocColors[chosen.indexOf(b.id)]}}/>}{b.name}{unsure(b.id)&&' (joining year not recorded)'}</span>)}{!all.length&&<em>In none of the listed blocs</em>}</div>
  </div>
}
function ForcesTip({map}:{map:MapGL}){
  const on=useStore(s=>!s.selected&&s.page==='forces'),measure=useStore(s=>s.measure),compare=useStore(s=>s.compare)
  const rows=useRanking(measure)
  const hover=useForcesLayer(map,on,measure,rows,compare)
  if(!hover)return null
  const r=rows?.find(x=>x.code===hover.code)
  return <div className="bloc-tip glass" role="tooltip" style={{left:hover.x+14,top:hover.y+14}}>
    <strong>{countryName(hover.code)}</strong>
    <p>{r?measures[measure].title+': '+format(measure,r.value)+' · #'+r.rank+' · '+r.year:'No '+measures[measure].label.toLowerCase()+' data'}</p>
    <small>{compare.includes(hover.code)?'Click to remove from the comparison':'Click to compare'}</small>
  </div>
}
export function Globe(){
  const target=useRef<HTMLDivElement>(null),background=useRef<HTMLCanvasElement>(null)
  const [map,setMap]=useState<MapGL|null>(null),[error,setError]=useState('')
  const [preview,setPreview]=useState(true)
  const selected=useStore(s=>s.selected),collapsed=useStore(s=>s.collapsed||!!s.comparison&&s.expanded&&isSmall()),action=useStore(s=>s.mapAction)
  const toggles=useStore(s=>s.toggles),replay=useStore(s=>s.replay)
  const comparing=useStore(s=>!!s.comparison)
  const browsing=useStore(s=>!s.selected&&s.page==='archive')
  const eraHeight=useStore(s=>!s.selected&&s.page==='archive'?s.eraHeight:0)
  const historical=useArchiveRows()
  const world=browsing?'archive:'+historical.map(c=>c.id).join(','):'world'
  const inClip=useStore(s=>!!s.clip)
  const inOpening=useStore(s=>s.replay&&!s.clip&&!!openingPhase(s.selected,s.time))
  const previousOpening=useRef(false)
  const focusHeight=useStore(s=>s.focus?s.focusHeight:0)
  const focusPadding=action?.kind==='focus'?focusHeight:0
  const previous=useRef<string|undefined>(undefined)
  useEffect(()=>{
    const el=target.current!,w=el.clientWidth,h=el.clientHeight
    stars(background.current!)
    const {padding:inset,...camera}=cameraTarget(w,h,store().selected,'initial')
    let instance:MapGL
    try{
      instance=new MapGL({container:el,style:earthStyle(),...camera,minZoom:-3,maxZoom:18.9,maxPitch:68,attributionControl:false,keyboard:false,dragRotate:false,renderWorldCopies:false,zoomSnap:0,canvasContextAttributes:{antialias:true,alpha:true},pixelRatio:Math.min(devicePixelRatio,2)})
    }catch{setError('The 3D globe needs WebGL 2. Enable hardware acceleration and reload.');return}
    instance.setPadding(inset)
    instance.getCanvas().setAttribute('aria-label','Earth. Drag the map to move it. Use arrow keys or plus and minus to navigate.')
    const release=installOrbit(instance)
    const update=()=>{
      const c=instance.getCenter(),s=store()
      if(instance.getZoom()>=detailZoom-.55&&!instance.getSource('streets')&&instance.getLayer('countries'))attachStreets(instance,s.toggles,s.selected?.mode==='simulation',s.selected?.mode==='archive')
      el.dataset.detail=instance.getZoom()>=detailZoom?'yes':'no'
      el.dataset.lon=c.lng.toFixed(5);el.dataset.lat=c.lat.toFixed(5);el.dataset.bearing=instance.getBearing().toFixed(3);el.dataset.pitch=instance.getPitch().toFixed(3);el.dataset.zoom=instance.getZoom().toFixed(3)
      if(instance.getZoom()>=3.65&&instance.isStyleLoaded()&&!instance.getSource('places')){
        localDetail(instance);styleOptions(instance,store().toggles,store().selected?.mode==='simulation',store().selected?.mode==='archive',!!store().selected?.views)
      }
    }
    instance.on('error',e=>{console.warn('Map layer:',e.error.message)})
    instance.on('move',update)
    instance.on('moveend',update)
    instance.on('load',()=>{
      if(reduced())setPreview(false)
      setMap(instance);store().set({loaded:true});update()
    })
    instance.on('idle',()=>{update();el.dataset.idle='yes'})
    const resize=()=>{
      stars(background.current!)
      instance.resize()
      const now=store()
      if((now.comparison||now.replay&&(openingPhase(now.selected,now.time)||now.selected?.mode==='simulation'))&&!now.focus&&!now.clip)home(instance,now.selected,0)
      else if(!now.selected&&instance.getZoom()<3.35)home(instance,null,0)
      else instance.setPadding(padding(el.clientWidth,el.clientHeight))
    }
    window.addEventListener('resize',resize)
    return ()=>{window.removeEventListener('resize',resize);release();instance.remove();store().set({loaded:false})}
  },[])
  useEffect(()=>{
    if(!map)return
    const id=selected?.id??world
    const wasOpening=previousOpening.current
    previousOpening.current=inOpening
    if(browsing){
      // Wait until the timeline's lanes have been measured. Re-padding an
      // in-flight return from a replay would otherwise cancel the flight.
      const frame=requestAnimationFrame(()=>{
        const from=previous.current
        previous.current=id
        if(!from?.startsWith('archive:'))home(map,null,from===undefined?0:1050)
        else if(id!==from&&historical.length){
          const el=map.getContainer()
          map.easeTo({...cameraTarget(el.clientWidth,el.clientHeight,null,null),duration:reduced()?0:480})
        }else if(id===from)home(map,null,reduced()?0:290)
      })
      return ()=>cancelAnimationFrame(frame)
    }
    if(previous.current!==id){
      home(map,selected,previous.current===undefined?0:1450,'initial')
      previous.current=id
      if(selected&&!map.getSource('places'))localDetail(map)
    }else if((inOpening||wasOpening||selected?.mode==='simulation')&&!store().focus&&!inClip){
      home(map,selected,550)
    }else if(store().comparison&&!store().focus){
      home(map,selected,reduced()?0:290)
    }else{
      const w=map.getContainer().clientWidth,h=map.getContainer().clientHeight
      map.easeTo({padding:padding(w,h),duration:reduced()?0:290,...(!selected&&map.getZoom()<3.35?{zoom:earthZoom(w,h,map.getCenter().lat)}:{})})
    }
  },[map,selected,collapsed,replay,focusHeight,comparing,inClip,inOpening,world,eraHeight])
  useEffect(()=>{
    if(!map||!replay||selected?.mode!=='simulation')return
    // Drag, wheel, keyboard and manual camera buttons take priority. Resume
    // following the campaign only on recenter or an explicit stage jump.
    const canvas=map.getCanvas()
    let follow=true
    const stop=()=>{follow=false}
    const key=(e:KeyboardEvent)=>{
      if((e.target===canvas||e.target===document.body)&&/^(Arrow|[+=-])/.test(e.key))stop()
    }
    canvas.addEventListener('pointerdown',stop)
    canvas.addEventListener('wheel',stop)
    window.addEventListener('keydown',key)
    const unsubscribe=useStore.subscribe((s,prev)=>{
      if(s.mapAction!==prev.mapAction)follow=s.mapAction?.kind==='home'
      if(!follow||s.selected!==selected||!s.replay||s.focus||s.clip||s.time===prev.time)return
      if(s.playing&&(map.isMoving()||reduced()))return
      const el=map.getContainer(),here=map.getCenter()
      const {center,zoom}=cameraTarget(el.clientWidth,el.clientHeight,selected,null)
      if(Math.abs(here.lng-center[0])+Math.abs(here.lat-center[1])+Math.abs(zoom-map.getZoom())>1e-7)map.jumpTo({center,zoom})
    })
    return ()=>{
      unsubscribe()
      canvas.removeEventListener('pointerdown',stop)
      canvas.removeEventListener('wheel',stop)
      window.removeEventListener('keydown',key)
    }
  },[map,selected,replay])
  useEffect(()=>{
    if(!map)return
    const sim=selected?.mode==='simulation',archive=selected?.mode==='archive'
    styleOptions(map,toggles,sim,archive,!!selected?.views)
    if(map.getZoom()>=detailZoom-.55)attachStreets(map,toggles,sim,archive)
    streetVisibility(map,toggles,sim,archive)
  },[map,toggles,selected])
  useEffect(()=>{
    if(!map||!action)return
    const s=store()
    if((action.kind==='clip'||action.kind==='home')&&s.clip){
      const event=s.clip.event
      const w=map.getContainer().clientWidth,h=map.getContainer().clientHeight
      const pad=padding(w,h)
      const km=Math.max(2,event.precisionKm??(event.path?35:25))
      const pixels=Math.max(54,Math.min(w-pad.left-pad.right,h-pad.top-pad.bottom)*.29)
      const zoom=Math.log2(40075*Math.cos(event.coordinates[1]*Math.PI/180)*pixels/(512*km))
      map.easeTo({center:event.coordinates,padding:pad,pitch:36,bearing:0,zoom:Math.max(6,Math.min(10,zoom)),duration:reduced()?0:540})
      return
    }
    if(action.kind==='home')home(map,s.selected,940)
    if(action.kind==='campaign'||action.kind==='locate')home(map,s.selected,940,action.kind)
    if(action.kind==='reset')home(map,null,900)
    if(action.kind==='zoomIn')map.zoomIn({duration:320})
    if(action.kind==='zoomOut')map.zoomOut({duration:320})
    if(action.kind==='north')map.easeTo({pitch:0,bearing:0,duration:450})
    if(action.kind==='focus'&&s.selected?.mode==='simulation'&&s.focus?.path&&s.focus.path.length>1){
      // Start after the touch gesture ends and the card has been measured.
      const path=s.focus.path
      const frame=requestAnimationFrame(()=>map.easeTo({...patrolTarget(map,path),duration:reduced()?0:760}))
      return ()=>cancelAnimationFrame(frame)
    }
    if(action.kind==='focus'&&s.focus?.coordinates)map.easeTo({center:s.focus.coordinates,padding:padding(map.getContainer().clientWidth,map.getContainer().clientHeight),zoom:s.selected?.views?Math.min(8.7,Math.max(map.getZoom(),s.selected.id==='vietnam'?6.52:5.86)):Math.max(s.selected?.mode==='monitored'?6.4:8.2,map.getZoom()),duration:reduced()?0:760})
  },[map,action,focusPadding])
  return <div className="world">
    <canvas className="stars" ref={background}/>
    <div className="map" ref={target}/>
    {map&&<div className="limb"/>}
    <div className="precision-cue">Markers show approximate areas</div>
    <div className="tile-credit"><a target="_blank" rel="noreferrer" href="https://openfreemap.org/">OpenFreeMap</a> · <a target="_blank" rel="noreferrer" href="https://openmaptiles.org/">© OpenMapTiles</a> · <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>{selected?.mode==='archive'?' · Present day':''}</div>
    {map&&<Pins map={map}/>}
    {map&&<BlocTip map={map}/>}
    {map&&<ForcesTip map={map}/>}
    {map&&selected&&<Suspense fallback={null}><TheaterLayers key={selected.id} map={map} c={selected}/></Suspense>}
    {error&&<div role="alert" className="gpu-error glass">{error}</div>}
    {preview&&!error&&<div className="boot-map" role="status" aria-label="Loading globe"
      aria-hidden={!!map} data-ready={!!map} onAnimationEnd={()=>setPreview(false)}><div className="boot-globe"/></div>}
  </div>
}
