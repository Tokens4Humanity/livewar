import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Layers,LocateFixed,Plus,Minus,Maximize2,Minimize2,Info,Compass,Hand,Orbit,Check,Radio,BookOpen,Sun,Moon} from 'lucide-react'
import {useNow} from '../app/clock'
import {atUTC,dateOf} from '../../shared/time'
import {hasTerritory} from '../../shared/territory'
import {levels} from '../../worker/intelligence/escalation'
import {store,useStore,type Toggles} from '../app/store'
import {Tick} from './Shared'
import {datasetDate} from '../../shared/catalog'
import {age,stale} from '../../shared/insight'
// How old each layer's newest data is. Month-old data stays visible, marked and dated.
function useFreshness(){
  const now=useNow(),chosen=useStore(s=>s.selected)
  const live=useStore(s=>s.selected?s.live[s.selected.id]:undefined)
  const packed=useStore(s=>s.events.at(-1)?.timestamp??0),frames=useStore(s=>s.snapshots)
  const last=Math.max(packed,live?.events.at(-1)?.timestamp??0)
  const frame=frames.filter(f=>f.timestamp<=now).at(-1)
  const note=(key:keyof Toggles):[string,number]|null=>{
    if(!chosen)return key==='markers'?['UCDP through '+dateOf(datasetDate),Date.parse(datasetDate+'T23:59:59Z')]:null
    if(chosen.mode!=='monitored')return null
    if(key==='rings'&&last)return ['Latest event '+age(last,now),last]
    if(key==='control'&&frame)return ['Map of '+dateOf(frame.timestamp,true)+', '+age(frame.timestamp,now),frame.timestamp]
    return null
  }
  return {note,now,checked:chosen?.mode==='monitored'?live?.lastCheck:undefined}
}
export function IconButton({title,click,children,on=false}:{title:string;click:()=>void;children:ReactNode;on?:boolean}){
  return <button aria-label={title} title={title} className={'tool '+(on?'chosen':'')} onClick={click}>{children}</button>
}
function Status(){
  const archive=useStore(s=>!s.selected&&s.page==='archive')
  const time=useStore(s=>s.replay?s.time:0),now=useNow(),sel=useStore(s=>s.selected),stream=useStore(s=>s.stream),replay=useStore(s=>s.replay),checked=useStore(s=>s.checked)
  if(archive)return <button className="status glass" onClick={()=>store().set({section:'sources'})} title="Historical coverage and sources"><BookOpen size={15}/><b>Archive</b></button>
  return <button className="status glass" onClick={()=>store().set({section:'sources'})} title="Time and data sources">
    <i className={sel?.mode==='simulation'?'purple':replay?'blue':stream!=='connected'?'amber':''}/>
    <b>{sel?.mode==='simulation'?'Simulation':replay?'Replay':stream==='connected'?'Live':stream==='connecting'?'Connecting':'Snapshot'}</b>
    <span>{replay?dateOf(time):atUTC(now,true)+' UTC'}</span>
  </button>
}
const options:[keyof Toggles,string][]=[['lights','Earth imagery'],['borders','Borders'],['labels','Place names'],['markers','Conflict markers'],['control','Territory'],['units','3D units'],['paths','Movement paths'],['rings','Event rings'],['streets','Street detail']]
function ThemeButton(){
  const [day,setDay]=useState(()=>document.documentElement.dataset.theme==='light')
  return <IconButton title={day?'Dark theme':'Light theme'} click={()=>{
    const theme=day?'dark':'light'
    document.documentElement.dataset.theme=theme
    try{localStorage.setItem('theme',theme)}catch{/* private mode keeps the choice for this visit only */}
    setDay(!day);window.dispatchEvent(new Event('themechange'))
  }}>{day?<Moon/>:<Sun/>}</IconButton>
}
export function Controls(){
  const [open,setOpen]=useState(false),[full,setFull]=useState(false)
  const ref=useRef<HTMLDivElement>(null)
  const fresh=useFreshness()
  const t=useStore(s=>s.toggles),chosen=useStore(s=>s.selected),pan=useStore(s=>s.pan),onActive=useStore(s=>s.page==='active')
  useEffect(()=>{
    const close=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false)}
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)}
    const fs=()=>setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',fs);window.addEventListener('pointerdown',close);window.addEventListener('keydown',key)
    return ()=>{document.removeEventListener('fullscreenchange',fs);window.removeEventListener('pointerdown',close);window.removeEventListener('keydown',key)}
  },[])
  return <>
    <div className="screen-tools"><Status/><div className="tool-set glass"><ThemeButton/></div><div className="tool-set glass" ref={ref}>
    <IconButton title="Map layers" click={()=>setOpen(!open)} on={open}><Layers/></IconButton>
    {document.fullscreenEnabled&&<IconButton title={full?'Exit full screen':'Full screen'} click={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen()}}>{full?<Minimize2/>:<Maximize2/>}</IconButton>}
    {open&&<div className="layers glass"><strong>Map layers</strong>
    {options.filter(([key],i)=>i<3||key==='streets'&&chosen?.mode!=='simulation'||(!chosen?key==='markers':i>3)).filter(([key])=>chosen?.mode!=='simulation'||!['borders','streets'].includes(key)).filter(([key])=>key!=='control'||hasTerritory(chosen?.id??'')).map(([key,title])=>{
      const note=fresh.note(key),old=!!note&&stale(note[1],fresh.now)
      return <button key={key} role="switch" aria-checked={t[key]} onClick={()=>store().setToggle(key)}><span className="layer-name">{key==='borders'&&chosen?.views?chosen.id==='ww1'?'1914 borders':chosen.id==='ww2'?'1938 borders':'Country outline':title}
        {note&&<small className={old?'old':''} title={old?'Older than 30 days. Still shown, with its date.':undefined}>{note[0]}</small>}</span><Tick on={t[key]}/></button>
    })}
    {fresh.checked&&<p className={'layer-check'+(stale(fresh.checked,fresh.now)?' old':'')}>News feeds checked {age(fresh.checked,fresh.now)}</p>}
    <button className="help-link" onClick={()=>{setOpen(false);store().set({section:'guide'})}}><BookOpen size={15}/>Map guide</button></div>}</div></div>
    <div className="nav-tools">
      <div className="tool-set glass">
        {chosen&&<IconButton title="North up" click={()=>store().action('north')}><Compass/></IconButton>}
        <IconButton title={pan?'Switch to orbit':'Switch to pan'} on={pan} click={()=>store().set({pan:!pan})}>{pan?<Hand/>:<Orbit/>}</IconButton>
        <IconButton title="Recenter map" click={()=>store().action('home')}><LocateFixed/></IconButton>
      </div>
      <div className="tool-set glass"><IconButton title="Zoom in" click={()=>store().action('zoomIn')}><Plus/></IconButton><IconButton title="Zoom out" click={()=>store().action('zoomOut')}><Minus/></IconButton></div>
    </div>
    {!chosen&&onActive&&<button className="legend glass" title="How escalation is calculated" onClick={()=>store().set({section:'sources'})}>
      {levels.map(l=><span key={l.name}><i style={{background:l.color}}/>{l.name}</span>)}
    </button>}
    <button className="sources-link" onClick={()=>store().set({section:'sources'})}><Info size={14}/>Sources</button>
  </>
}
