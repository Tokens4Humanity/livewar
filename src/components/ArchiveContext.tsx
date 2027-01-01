import {useEffect,useState} from 'react'
import {SearchSelect} from './SearchSelect'
import {Info,X} from 'lucide-react'
import type {Conflict,LonLat,Snapshot} from '../../shared/types'
import {dateOf} from '../../shared/time'
import {store,useStore} from '../app/store'
import {landmark,dateButton,indexOfStage,period,type Bounds,type Comparison,type Insets,type Landmark} from '../simulation/comparison'
import places from '../../data/historical/places.json'

let cache:Insets|undefined
function Locator({c,focus,bounds}:{c:Conflict;focus:Landmark;bounds?:Bounds}){
  const [maps,setMaps]=useState(cache)
  useEffect(()=>{
    if(cache){setMaps(cache);return}
    const controller=new AbortController()
    void fetch('/maps/historical/locators.json',{signal:controller.signal})
      .then(async r=>{if(!r.ok)throw Error('Missing locator');return await r.json() as Insets})
      .then(m=>{if(!controller.signal.aborted){cache=m;setMaps(m)}})
      .catch(e=>{if(!controller.signal.aborted)console.warn('Archive locator unavailable',e)})
    return ()=>controller.abort()
  },[])
  const atlas=maps?.[focus.inset]
  const towns:Record<string,Record<string,number[]>>=places
  const xy=towns[c.id]?.[focus.place]
  if(!atlas||!xy)return null
  const {center:[cx,cy],scale:[dx,dy]}=atlas
  const project=(x:number,y:number):LonLat=>[64+(x-cx)*dx,44-(y-cy)*dy]
  const [x,y]=project(xy[0],xy[1])
  const a=bounds?project(bounds[0],bounds[3]):null
  const b=bounds?project(bounds[2],bounds[1]):null
  return <button className="archive-inset glass" onClick={()=>store().action(bounds?'home':'locate')}
    aria-label={'Recenter '+(bounds?'comparison':'map on '+focus.place)+' · '+atlas.title}
    title={focus.place+' · '+atlas.title+(atlas.year?' ('+atlas.year+' reference)':'')+' · Recenter'}>
    <svg viewBox="0 0 128 88" aria-hidden="true">
      <path d={atlas.path} fill="var(--land)" stroke="var(--coast)" strokeWidth="1.25" strokeLinejoin="round"/>
      {atlas.lines&&<path d={atlas.lines} fill="none" stroke="var(--border)" strokeWidth=".87"/>}
      {a&&b&&b[0]-a[0]<122&&b[1]-a[1]<86&&<rect x={a[0]} y={a[1]} width={b[0]-a[0]} height={b[1]-a[1]}
        fill="color-mix(in srgb,var(--high) 20%,transparent)" stroke="var(--high)" strokeWidth="1.5" rx=".8"/>}
      <circle cx={x} cy={y} r={4.5} fill="var(--high)" stroke="var(--space-bg)" strokeWidth={1.75}/>
    </svg>
    <span>{atlas.title}</span>
  </button>
}

function Choose({c,pair}:{c:Conflict;pair:Comparison|null}){
  const atlas=useStore(s=>s.atlas)
  if(!atlas?.pairs.length)return null
  const title=c.shortOperation?'Compare times':'Compare maps'
  const name=(p:Comparison)=>{
    const [a,b]=p.times.map(t=>new Date(t).getUTCFullYear())
    return p.name+(!c.views?'':' · '+a+(a===b?'':'–'+String(b).slice(-2)))
  }
  return <SearchSelect className="choose-front" label={title} value={pair?.id} search={c.shortOperation?'Search operations':'Search comparisons'}
    options={[...pair?[{id:'',label:'Full replay'}]:[],...atlas.pairs.map(p=>({id:p.id,label:name(p)}))]}
    onChange={id=>store().compareMaps(id||null)}>
    <strong>{pair?<>{pair.name}<span>{name(pair).slice(pair.name.length)}</span></>:title}</strong>
  </SearchSelect>
}

function Key({frames,pair,stage}:{frames:Snapshot[];pair:Comparison|null;stage:0|1}){
  const groups=new Map(frames.flatMap(f=>f.data.features.map(g=>[g.properties.side,g.properties.label] as const)))
  const frame=frames[0]
  if(!frame)return null
  const sides=pair?.sides??[groups.get(0),groups.get(1),groups.get(2)]
  const front=groups.get(-1)
  const label=front==='Frontline'||front==='Approximate front'?'Front':front
  const title=pair?'Map sources and comparison method':frame.source+' · '+dateOf(frame.timestamp)+' · View sources'
  const another=!pair&&frames.at(-1)!.timestamp!==frame.timestamp
  const movement=pair?.movement&&(stage?pair.movement:pair.id==='huambo'?'UNITA control':pair.oneSided?'Later map coverage':'Ground crossed')
  const description=[...sides,label,movement].filter(Boolean).join(', ')
  return <button className="archive-key" title={title} aria-label={title} aria-description={description} onClick={()=>store().set({section:'sources'})}>
    {sides.map((label,i)=>label&&<span key={i}><i className={'side-'+i}/>{label}</span>)}
    {label&&<span><i className="front"/>{label}</span>}
    {pair&&movement&&<span className="ground-key"><i className="stripes"/>{movement}<small> · {period(pair)}</small></span>}
    {!pair&&<small>{another?dateOf(frames.at(-1)!.timestamp)+' – ':''}{dateOf(frame.timestamp)}</small>}
    <Info size={13}/>
  </button>
}

export function ArchiveContext({c,frames}:{c:Conflict;frames:Snapshot[]}){
  const pair=useStore(s=>s.comparison),time=useStore(s=>s.time),atlas=useStore(s=>s.atlas)
  const control=useStore(s=>s.toggles.control),labels=useStore(s=>s.toggles.labels)
  const stage=pair?indexOfStage(pair,time):0
  const focus=landmark(atlas,frames[0],pair)
  if(!atlas?.pairs.length&&!frames.length)return null
  return <>
    <section className={'archive-context glass'+(pair?' comparing':'')} aria-label="Historical map">
      <div className="comparison-row">
        <Choose c={c} pair={pair}/>
        {pair&&<>
          <div className="front-dates" role="group" aria-label={c.shortOperation?'Operation time':pair.id==='huambo'?'City control by date':'Front position by date'}>
            {pair.times.map((t,i)=><button key={t} aria-pressed={i===stage} aria-label={dateButton(pair,t,true)}
              onClick={()=>store().compareMaps(pair.id,t)}>{dateButton(pair,t).replace(/ (?:19|20)(\d\d)$/,' ’$1')}</button>)}
          </div>
          <button className="close-comparison" aria-label="Close comparison" title="Full replay" onClick={()=>store().compareMaps(null)}><X size={17}/></button>
        </>}
      </div>
      {pair&&<h2 aria-live="polite">{pair.titles[stage]}</h2>}
      {control?<Key frames={frames} pair={pair} stage={stage}/>:pair?.change?<button className="link restore-territory" onClick={()=>store().setToggle('control')}>Show territory</button>:null}
    </section>
    {focus&&labels&&<Locator c={c} focus={focus} bounds={pair?.bounds}/>}
  </>
}
