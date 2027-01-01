import {DroneReplay,toggleClip} from './DroneReplay'
import {SearchSelect} from './SearchSelect'
import {Mark,RecordTable} from './Records'
import {replayPath} from '../simulation/comparison'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Pause,Play,SkipBack,SkipForward,History,Radio,Copy,Check,RotateCcw} from 'lucide-react'
import {DAY,type Conflict,type WarEvent} from '../../shared/types'
import {atUTC,dateOf,clamp} from '../../shared/time'
import {ofType,violenceOf} from '../../shared/violence'
import {rangeOf,store,useStore,speeds} from '../app/store'
import {useEvents} from '../simulation/hooks'
import {openingPhase} from '../simulation/airOpening'
import {campaignClock,overviewDuration} from '../simulation/playback'
import {eventCursor,replayWindow} from '../simulation/engine'
import {useNow} from '../app/clock'
function bins(events:WarEvent[],ratio:(timestamp:number)=>number){
  const values=Array<number>(120).fill(0)
  for(const e of events)values[Math.floor(clamp(ratio(e.timestamp),0,.999)*120)]++
  return values
}
// One scale for every row of bars, so their heights can be compared.
function heights(rows:number[][]){
  const max=Math.log1p(Math.max(1,...rows.flat()))
  return rows.map(row=>row.map(v=>v?Math.max(Math.log1p(v)/max*88,4):0))
}
function step(c:Conflict,events:WarEvent[],dir:number){
  const s=store(),[first,last]=rangeOf(c),t=s.replay?s.time:last
  const cursor=eventCursor(events,t+(dir===-1?-1:0))
  const target=events[cursor+(dir===-1?-1:0)]?.timestamp??(dir<0?first:last)
  s.seek(target)
}
function toggle(c:Conflict){
  const s=store(),[start,end]=rangeOf(c)
  if(s.playing)s.set({playing:false})
  else s.seek(s.replay&&s.time<end-10?s.time:start,true)
}
function Chart({events,c}:{events:WarEvent[];c:Conflict}){
  const time=useStore(s=>s.time),wall=useStore(s=>s.realTime)
  const [start,end]=rangeOf(c)
  const clock=c.mode==='simulation'&&!wall?campaignClock(end):null
  const max=clock?overviewDuration(c):Math.max(1,end-start)
  const elapsed=(t:number)=>clock?clock.elapsed(t):t-start
  const date=(value:number)=>clock?clock.date(value):start+value
  const ratio=clamp(elapsed(time)/max)
  const [tip,setTip]=useState<number|null>(null)
  const [data,attacks,typed]=useMemo(()=>{
    const count=(list:WarEvent[])=>bins(list,t=>elapsed(t)/max)
    if(!c.attacks)return heights([count(events)])
    // News and milestones have no UCDP type. They fill the days without a fighting record.
    const fighting=count(ofType(events,'fighting')),rest=count(events.filter(e=>!violenceOf(e)))
    const [upper,lower]=heights([fighting.map((n,i)=>n||rest[i]),count(ofType(events,'attacks'))])
    return [upper,lower,fighting]
  },[events,c,start,wall,Math.floor(end/DAY)])
  const pos=(n:number)=>n*100+'%'
  const played=(i:number)=>i/data.length<=ratio
  return <div className={'track'+(attacks?' split':'')}>
    {attacks?<>
      <Mark.fighting/><Mark.attacks/>
      <div className="hist fighting" aria-hidden>{data.map((n,i)=><i key={i} className={(typed[i]?'':'untyped ')+(played(i)?'':'later')} style={{height:n+'%'}}/>)}</div>
      <div className="hist attacks" aria-hidden>{attacks.map((n,i)=><i key={i} className={played(i)?'':'later'} style={{height:n+'%'}}/>)}</div>
    </>:<div className="hist" aria-hidden>{data.map((n,i)=><i key={i} style={{height:n+'%',background:played(i)?'var(--ink)':'var(--faint)'}}/>)}</div>}
    <div className="time-line"><span style={{width:pos(ratio)}}/><b style={{left:pos(ratio)}}/></div>
    <input type="range" min={0} max={max} value={Math.round(ratio*max)} step={1} aria-label="Replay date" aria-valuetext={dateOf(time)+' '+atUTC(time)+' UTC'}
      onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();store().seek(time+(e.key==='ArrowRight'?1:-1)*(end-start<DAY*2?60000:DAY))}}}
      onChange={e=>store().seek(date(Number(e.target.value)))}
      onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setTip(clamp((e.clientX-r.left)/r.width))}}
      onPointerLeave={()=>setTip(null)} onBlur={()=>setTip(null)}/>
    {tip!==null&&<div className="track-tip" style={{left:'clamp(54px, '+pos(tip)+', 100% - 54px)'}}>{end-start<DAY?atUTC(date(tip*max),true)+' UTC':dateOf(date(tip*max))}</div>}
  </div>
}
export function Timeline({c}:{c:Conflict}){
  const inClip=useStore(s=>!!s.clip)
  const replay=useStore(s=>s.replay),playing=useStore(s=>s.playing),time=useStore(s=>s.time),speed=useStore(s=>s.speed),realTime=useStore(s=>s.realTime),phase=useStore(s=>s.phase)
  const events=useEvents(),now=useNow(),[first,last]=rangeOf(c)
  const opening=replay&&openingPhase(c,time)
  const overview=overviewDuration(c)
  const length=overview<60000?overview/1000+' sec':overview/60000+' min'
  const atEnd=time>=last-1
  const n=eventCursor(events,time),prev=events[n-1],next=events[n]
  const gap=phase==='ready'&&(c.mode==='monitored'||c.mode==='archive'&&c.views&&next)
    &&(!prev||time-(prev.end??prev.timestamp)>replayWindow(c))
  const regional=c.history?.regional&&time<Date.parse(c.history.ucdpFirst)
  const [copied,setCopied]=useState(false)
  const [editing,setEditing]=useState(false)
  const edit=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(store().section||e.target instanceof HTMLInputElement||e.target instanceof HTMLButtonElement||e.target instanceof HTMLTextAreaElement||e.metaKey||e.ctrlKey)return
      if(store().clip){if(e.code==='Space'){e.preventDefault();toggleClip()}return}
      if(e.code==='Space'){e.preventDefault();toggle(c)}
      if(e.key==='[')step(c,events,-1)
      if(e.key===']')step(c,events,1)
    }
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
  },[events,c])
  useEffect(()=>{if(editing)edit.current?.focus()},[editing])
  const link=async()=>{
    store().set({playing:false})
    const {view,comparison}=store()
    history.replaceState(null,'',replayPath(c,time,view,comparison))
    try{await navigator.clipboard.writeText(location.href);setCopied(true);setTimeout(()=>setCopied(false),1500)}catch{setCopied(false)}
  }
  if(inClip)return <DroneReplay/>
  if(!replay)return <div className="quick-replay glass">
    <button onClick={()=>store().seek(first)} disabled={phase!=='ready'}><History size={17}/>Replay conflict</button>
    <span/><button onClick={()=>store().seek(first,true)} aria-label="Play from day zero" disabled={phase!=='ready'}><Play size={15} fill="currentColor"/></button>
  </div>
  const dateInput=(num:number)=>new Date(num).toISOString().slice(0,16)
  return <section className="timeline glass" aria-label="Replay timeline">
    <div className="replay-top">
      <div className="play-controls">
        <button aria-label="Previous event" title="Previous event [" disabled={time<=first} onClick={()=>step(c,events,-1)}><SkipBack/></button>
        <button className="play" aria-label={playing?'Pause replay':atEnd?'Restart replay':'Play replay'} title="Play or pause (space)" onClick={()=>toggle(c)} disabled={phase!=='ready'}>{playing?<Pause/>:atEnd?<RotateCcw/>:<Play/>}</button>
        <button aria-label="Next event" title="Next event ]" disabled={atEnd} onClick={()=>step(c,events,1)}><SkipForward/></button>
      </div>
      <div className="timeline-date">
        {editing?<input ref={edit} aria-label="Jump to UTC date" type="datetime-local" value={dateInput(time)} min={dateInput(first)} max={dateInput(last)} onKeyDown={e=>{if(e.key==='Enter'||e.key==='Escape')setEditing(false)}} onBlur={()=>setEditing(false)} onChange={e=>{if(e.target.value)store().seek(Date.parse(e.target.value+'Z'))}}/>:
        <button onClick={()=>{store().set({playing:false});setEditing(true)}} title="Jump to date (UTC)"><b>{dateOf(time)}</b> <span>{atUTC(time)} UTC</span></button>}
        <small>{(opening||c.shortOperation)&&<em className="opening-clock">{atUTC(time)} UTC</em>}<em>Day {Math.floor((time-first)/DAY).toLocaleString('en-US')}</em><span> · {realTime?'Wall time':length+' overview at 1×'}</span></small>
      </div>
      <div className="replay-options">
        <button className="time-mode" title={realTime?'Switch to the '+length+' overview':'Switch to real-time playback'} aria-label="Change playback scale" onClick={()=>store().set({realTime:!realTime})}>{realTime?'Real time':'Overview'}</button>
        <div className="speeds" aria-label="Playback speed">{speeds.map(n=><button key={n} aria-label={n+'x speed'} aria-pressed={speed===n} onClick={()=>store().set({speed:n})}>{n}×</button>)}</div>
        <SearchSelect className="mobile-select" label="Replay speed" search="Search speeds" value={String(speed)}
          options={speeds.map(s=>({id:String(s),label:s+'×'}))} onChange={v=>store().set({speed:Number(v)})}/>
        <button title="Copy this moment" className="copy-link" aria-label="Copy replay link" onClick={link}>{copied?<Check size={16}/>:<Copy size={16}/>}</button>
        {!c.end&&<button className="to-live" onClick={()=>store().goLive()}><Radio size={15}/>Live</button>}
      </div>
    </div>
    <Chart c={c} events={events}/>
    {!!c.attacks&&<RecordTable/>}
    <div className="track-ends"><button onClick={()=>{store().seek(first);if(c.mode==='monitored')store().action('home')}}>{last-first<DAY?atUTC(first)+' UTC':dateOf(first)}</button>
      {opening?<button className="flight-source" onClick={()=>store().set({section:'sources'})} title="How the Havana approach was reconstructed">
        <img alt="US" src="/flags/us.svg"/>Illustrative flight path
      </button>:gap?next?<button className="gap" title={c.mode==='archive'?'Jump to the next recorded milestone.':'No records in the last 30 days. Jump to the next record.'} onClick={()=>store().seek(next.timestamp)}>{c.mode==='monitored'&&<span>Gap in records · </span>}Next {dateOf(next.timestamp)} →</button>:<button className="gap" onClick={()=>store().set({section:'sources'})}>Gap in records</button>:
        c.history?.regional&&<button onClick={()=>store().set({section:'sources'})} title="Historical coverage">{regional?'CNMH · 1964–88':time>Date.parse(c.last)+DAY?'News reports':'UCDP · 1989–'+c.last.slice(0,4)}</button>}
      <button onClick={()=>store().seek(last)}>{c.end?last-first<DAY?atUTC(last)+' UTC':dateOf(last):'Present'}</button></div>
  </section>
}
