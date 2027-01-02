import {useEffect,useMemo,useRef,useState} from 'react'
import {Code2,ChevronLeft, ChevronRight, PanelLeftClose, Info, ChevronDown, History, Newspaper, Map as MapIcon, Crosshair, Flag, Handshake, Activity, Radio, ArrowRight} from 'lucide-react'
import {DAY,type Conflict,type NewsArticle,type Reading,type WarEvent,type LiveState} from '../../shared/types'
import {claimTabs,conciseHeadline,sourceFigures,groupedReports,reportKey,commonHeadline,reportLabel} from '../../shared/briefing'
import {mapsAt,nextMap} from '../../shared/territory'
import {latestByDay} from '../../shared/daily'
import {airspaceReports} from '../../shared/airspace'
import {regionalSymbol} from '../../shared/regional'
import {isAttack} from '../../shared/violence'
import {atUTC,dateOf,editionAt,eventDate} from '../../shared/time'
import {level,measure} from '../../worker/intelligence/escalation'
import {weightedOutlook} from '../../worker/intelligence/predictions'
import {generateTraining,watchBrief} from '../../data/simulated/strait'
import {phaseAt,phases} from '../../data/simulated/campaign'
import {store,useStore,type Panel} from '../app/store'
import {SearchSelect,optionsOf} from './SearchSelect'
import {Duration,Flags,Mini,External} from './Shared'
import {modelOf,qualifiedReport} from '../../shared/models'
import {havana,openingPhase} from '../simulation/airOpening'
import {Countries} from './Countries'
import {Mark} from './Records'
import {EmbedSheet} from './Embed'
import {eventCursor,snapshotAt} from '../simulation/engine'
import {useEvents} from '../simulation/hooks'
import {useNow} from '../app/clock'
import {Claim,FeedFilters,inPeriod} from './Feed'
import {isClaim,spanOf,statusNames,updatedAt,age} from '../../shared/insight'

export function EventIcon({e,c,size=43}:{e:WarEvent;c:Conflict;size?:number}){
  if(isAttack(e))return <span className="event-icon attack"><Mark.attacks/></span>
  const model=regionalSymbol(c,e)?.model??modelOf(e)
  const Icon=e.event_type==='map_observation'?MapIcon:e.event_type==='statement'||!model&&qualifiedReport(e)?Newspaper:e.event_type==='territorial_capture'?Flag:e.event_type==='diplomatic_shift'||e.event_type==='ceasefire'?Handshake:e.event_type==='humanitarian'?Activity:Crosshair
  return <span className={'event-icon side-'+(e.side??'neutral')}>{model?<Mini kind={model} size={size} animate={false}/>:<Icon size={18}/>}</span>
}
function Gauge({r,training}:{r:Reading;training:boolean}){
  const [detail,setDetail]=useState(false)
  const l=level(r.score)
  return <section className="gauge">
    <button aria-expanded={detail} className="gauge-header" onClick={()=>setDetail(!detail)}>
      <h2>Escalation<ChevronDown size={14} className={detail?'rotated':''}/></h2>
      <span style={{color:l.color}}>{l.name} <strong>{r.score}</strong><small>/ 100</small></span>
    </button>
    <div role="meter" aria-label="Escalation" aria-valuenow={r.score} aria-valuemin={0} aria-valuemax={100} className="gauge-line"><i style={{left:r.score+'%'}}/></div>
    <div className="gauge-date">{training?'Simulation':r.coverage?'Updated':'UCDP baseline through'} {dateOf(r.asOf)}{(r.coverage>0||training)&&' · '+atUTC(r.asOf)+' UTC'}</div>
    {detail&&<div className="signals">
      {(['velocity','kinetic','rhetoric'] as const).map((key,i)=><div className="row-between" key={key}><span>{['News velocity','Kinetic activity','Rhetoric intensity'][i]}</span><b>{r[key]??'Unavailable'}</b></div>)}
      {r.archive!=null&&<div className="row-between"><span>UCDP baseline</span><b>{r.archive}</b></div>}
      <button className="link" onClick={()=>store().set({section:'sources'})}>How this works <ChevronRight size={13}/></button>
    </div>}
  </section>
}
function ArchiveControls({c}:{c:Conflict}){
  const view=useStore(s=>s.view),frames=useStore(s=>s.snapshots),atlas=useStore(s=>s.atlas)
  function jump(id:string){
    const [kind,n]=id.split(':')
    if(kind==='pair')store().compareMaps(n)
    else if(kind==='map'){
      const frame=frames[Number(n)]
      if(frame)store().switchView(frame.theater??'all',frame.timestamp)
    }else{
      const jump=c.jumps?.[Number(n)]
      if(jump)store().switchView(jump.view??'all',Date.parse(jump.date))
      else if(kind==='begin')store().switchView('all',Date.parse(c.start))
    }
  }
  return <div className="archive-controls">
    <SearchSelect label="Theater" value={view} search="Search theaters" onChange={v=>store().switchView(v)}
      options={[{id:'all',label:c.id==='vietnam'?'All regions':'All fronts'},...c.views?.map(v=>({id:v.id,label:v.name}))??[]]}/>
    <SearchSelect label="Jump to campaign" placeholder="Jump to…" search="Search campaigns or dates" onChange={jump} options={[
      {id:'begin',label:'Day 0 · '+dateOf(c.start),group:'Key moments'},
      ...c.jumps?.map((j,i)=>({id:'jump:'+i,label:j.name,keywords:j.date,group:'Key moments'}))??[],
      ...atlas?.pairs.map(p=>({id:'pair:'+p.id,label:p.name+' · '+new Date(p.times[1]).getUTCFullYear(),group:'Compare maps'}))??[],
      ...frames.map((s,i)=>({id:'map:'+i,label:dateOf(s.timestamp)+' · '+s.label,group:'Dated maps'}))
    ]}/>
  </div>
}
const stageOptions=phases.map(p=>({id:String(p.at),label:p.label,detail:dateOf(p.at,true),keywords:p.brief}))
function SimulationChapter({time,replay}:{time:number;replay:boolean}){
  const stage=phaseAt(time)
  return <div className="chapter milestones simulation-stage" onFocusCapture={e=>{
    if(e.target instanceof HTMLInputElement&&store().playing)store().set({playing:false})
  }}>
    <SearchSelect label="Jump to stage" search="Search stages or dates" value={String(stage.at)}
      options={stageOptions.filter(p=>Number(p.id)<=Date.now())} onChange={id=>{
        store().seek(Number(id))
        store().set({expanded:false})
        store().action('home')
      }}/>
    <p>{(!replay&&watchBrief(time))||stage.brief}</p>
  </div>
}
function Chapter({c,time}:{c:Conflict;time:number}){
  const frames=useStore(s=>s.snapshots)
  const view=useStore(s=>s.view)
  const snap=snapshotAt(frames,time,view)
  const first=frames[0]
  if(c.views){
    const next=nextMap(frames,time,view)
    const showing=mapsAt(frames,time,view)
    return <div className="chapter archive-stage">
      {snap?<>{showing.map(f=><div key={f.id}>
        <button onClick={()=>store().set({section:'sources'})}><span>{f.label}</span><small>{dateOf(f.timestamp)}</small><Info size={13}/></button>
      </div>)}</>:<p>No map for this date.{next&&<> <button onClick={()=>store().switchView(next.theater??view,next.timestamp)}>Go to {dateOf(next.timestamp)} <ArrowRight size={13}/></button></>}</p>}
    </div>
  }
  const opening=openingPhase(c,time)
  if(opening){
    const [moment,caption]=opening==='approach'?[havana.order,'Four US F‑35As approach Cuba']:
      opening==='release'?[havana.release,'Bombs released, jets turn back']:[havana.impact,'Impact in Havana']
    return <div className="chapter" aria-live="polite">
      <div className="row-between"><h2>{caption}</h2><button aria-label="Flight sources" onClick={()=>store().set({section:'sources'})}><Info size={15}/></button></div>
      <p>{atUTC(moment.timestamp)} UTC · US briefing</p>
    </div>
  }
  if(c.shortOperation)return <div className="chapter"><h2>Operation Absolute Resolve</h2><p>03:46–08:29 UTC · US briefing</p></div>
  if(c.history?.regional){
    const moments=c.history.milestones
    return <div className="chapter milestones">
      <SearchSelect label="Jump to milestone" search="Search events or years" placeholder="Jump to milestone"
        options={moments.map(e=>({id:e.id,label:e.title,detail:eventDate(e),keywords:e.actor+' '+(e.place??'')}))}
        onChange={id=>{
          const mark=moments.find(e=>e.id===id)
          if(mark){store().seek(mark.timestamp);store().showEvent(mark)}
        }}/>
      <p>{time<moments.at(-1)!.timestamp?'The clock starts with the Marquetalia operation. Records cover multiple armed groups.':c.subtitle}</p>
    </div>
  }
  if(!snap&&!first)return <div className="chapter"><p>{Date.parse(c.firstRecord)>time?'The first available event is dated '+dateOf(c.firstRecord)+'. ':''}No control map for this period.</p></div>
  const name=c.mode==='archive'?'Reconstructed control':c.mode==='simulation'?'Simulated control':'VIINA · Generalized control'
  return <div className="chapter">
    <div className="row-between"><h2>{snap?snap.label:'Before first snapshot'}</h2><button aria-label="Territory sources" title="Territory sources" onClick={()=>store().set({section:'sources'})}><Info size={15}/></button></div>
    <p>{name}{snap&&snap.label!==dateOf(snap.timestamp)?' · '+dateOf(snap.timestamp):''}</p>
  </div>
}
function EventRows({c,events,time,replay}:{c:Conflict;events:WarEvent[];time:number;replay:boolean}){
  const phase=useStore(s=>s.phase)
  const selected=useStore(s=>s.focus?.id??s.clip?.event.id)
  const [limit,setLimit]=useState(24)
  const period=useStore(s=>s.period)
  const n=eventCursor(events,time),archive=c.mode==='archive'
  // "All" keeps one line per UTC day. A shorter period lists every event in it.
  const live=c.mode==='monitored'&&!replay
  const daily=live&&period==='all'
  const days=useMemo(()=>daily?latestByDay(events,n,limit,c.attacks?isAttack:undefined):null,[events,n,limit,daily,c])
  const recent=useMemo(()=>live&&!daily?inPeriod(events.slice(0,n),time,spanOf(period)).reverse():null,[events,n,time,period,live,daily])
  const display=archive?events:days?.rows??recent?.slice(0,limit)??events.slice(Math.max(0,n-limit),n).reverse()
  const more=days?.more??(recent?recent.length>limit:n>limit)
  const current=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(!archive||phase!=='ready')return
    const node=current.current
    const host=node?.closest('.detail-scroll')
    if(!node||!host)return
    if(store().time===Date.parse(c.start))host.scrollTop=0
    else{
      // Move only the campaign list. scrollIntoView also moves the mobile sheet.
      const bounds=host.getBoundingClientRect(),row=node.getBoundingClientRect()
      if(row.top<bounds.top||row.bottom>bounds.bottom){
        const previous=node.previousElementSibling?.getBoundingClientRect()
        const top=previous&&row.bottom-previous.top<=bounds.height?previous.top:row.top
        host.scrollTop+=top-bounds.top
      }
    }
  },[n,archive,c,phase,events])
  if(phase==='loading')return <p className="inner-note">Loading timeline…</p>
  if(phase==='error')return <div className="inner-note"><p>The history file could not be loaded.</p><button className="link" onClick={()=>window.location.reload()}>Reload</button></div>
  return <div className="activity" data-group={daily?'utc-day':'event'}>
    <div className="row-between activity-head"><h2 title={daily?c.attacks?'Latest development of each type per UTC day':'Latest development per UTC day':undefined}>{archive?'Campaign events':replay?'Events to this point':c.mode==='simulation'?'Simulation log':'Latest events'}</h2>
      <button className="link" onClick={()=>store().set({section:'sources'})}>{archive?'Sources':replay?'Coverage':c.mode==='simulation'?'5 min cycle':'Data notes'}<Info size={13}/></button></div>
    {!display.length&&recent&&<p className="inner-note">No events in this period.</p>}
    {!display.length&&!recent&&<p className="inner-note">No events recorded by this date.{events[0]&&<><br/><button className="link" onClick={()=>store().seek(events[0].timestamp)}>Go to {dateOf(events[0].timestamp)} <ArrowRight size={14}/></button></>}</p>}
    {display.map((e,i)=><button key={e.id} ref={archive&&i===n-1?current:null} className={'event-row '+(selected===e.id||archive&&i===n-1?'current ':'')+(archive&&i>=n?'future':'')}
      onClick={()=>{if(archive||c.mode==='simulation')store().seek(e.timestamp);store().showEvent(e)}}>
      <EventIcon e={e} c={c}/>
      <span className="event-text"><small>{eventDate(e)}</small><b>{conciseHeadline(e.title)}</b><span>{!replay&&isClaim(e)&&<em className={'status-mark'+(e.status==='disputed'?' challenge':'')}><Claim kind={e.status} size={9}/>{statusNames[e.status]}</em>}{!replay&&isClaim(e)&&' · '}{e.actor==='Attribution pending'?isAttack(e)?'Group not identified':e.source:isAttack(e)?'Attributed to '+e.actor:e.actor}</span></span>
      <ChevronRight size={14}/>
    </button>)}
    {!archive&&more&&<button className="load-more" onClick={()=>setLimit(l=>l+30)}>{daily?'Earlier days':'Earlier events'}<ChevronDown size={14}/></button>}
  </div>
}
export function ArticleLink({a}:{a:NewsArticle}){
  return <External url={a.url} className="cite">{a.source} · {dateOf(editionAt(a),true)}</External>
}
function Report({a,related,events}:{a:NewsArticle;related:NewsArticle[];events:WarEvent[]}){
  const title=conciseHeadline(a.title)
  const facts=a.simulated||a.role==='context'?[]:sourceFigures(a)
  const at=editionAt(a)
  const grouped=related.length>0
  const heading=grouped?commonHeadline(a,events):title
  const showHeading=!(grouped&&a.claimIds?.includes('cuba-impact')&&facts.some(f=>f.name==='Injuries'))
  const headingVisible=showHeading&&grouped
  const repeatsHeading=(item:NewsArticle)=>headingVisible&&heading===item.title
  const titles=new Set([a.title])
  const links=related.map(item=>{
    const repeated=repeatsHeading(item)||titles.has(item.title)
    titles.add(item.title)
    return {item,repeated}
  })
  return <article className={'article'+(grouped?' shared-report':'')}>
    {facts.length>0&&<dl className="report-figures">
      {facts.map(f=><div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}
    </dl>}
    {!grouped&&<External url={a.url}>
      <span className="report-short" dir="auto">{title}</span>
      {title!==a.title&&<span className="report-full" dir="auto">{a.title}</span>}
    </External>}
    <details><summary>
      {headingVisible&&<b className="shared-headline" dir="auto">{heading}</b>}
      <span>{reportLabel(a,related.length)}</span>
      <small>{a.observedUpdate?'Seen ':''}{dateOf(at,true)} · {atUTC(at)}</small><ChevronDown size={13}/>
      {updatedAt(a)&&<small className="revised-tag" title={'First published '+dateOf(a.published,true)+' · '+atUTC(a.published)+' UTC'}>{a.observedUpdate?'Headline changed':'Updated'} {age(a.published,updatedAt(a)!).replace(' ago','')} later</small>}
    </summary>
      {grouped&&<External className="group-lead" url={a.url}><span dir="auto">{repeatsHeading(a)?'Read on '+a.source:a.title}</span></External>}
      <dl className="fact-table">
        {grouped&&!repeatsHeading(a)&&<div><dt>Publisher</dt><dd>{a.source}</dd></div>}
        <div><dt>Perspective</dt><dd>{a.perspective}</dd></div>
        {!related.length&&a.origin&&/^(statement|wire):/.test(a.origin)&&<div><dt>{a.origin.startsWith('wire:')?'Agency':'Cites'}</dt><dd>{a.origin.split(':')[1]}</dd></div>}
        <div><dt>{a.firstSeen&&a.firstSeen<a.published?'Feed update':'Published'}</dt><dd>{dateOf(a.published,true)} · {atUTC(a.published)} UTC</dd></div>
        {a.revised&&<div><dt>Updated</dt><dd>{dateOf(a.revised,true)} · {atUTC(a.revised)} UTC</dd></div>}
        {a.observedUpdate&&<div><dt>New headline seen</dt><dd>{dateOf(a.observedUpdate,true)} · {atUTC(a.observedUpdate)} UTC</dd></div>}
        {a.firstSeen&&<div><dt>First seen</dt><dd>{dateOf(a.firstSeen,true)} · {atUTC(a.firstSeen)} UTC</dd></div>}
      </dl>
      {links.map(({item,repeated})=><div key={item.id} className="related-report">
        <External url={item.url}><span dir="auto">{repeated?'Read on '+item.source:item.title}</span></External>
        <small>{!repeated&&item.source+' · '}{item.observedUpdate?'Seen ':''}{atUTC(editionAt(item))} UTC</small>
      </div>)}
    </details>
  </article>
}
function Aviation({live,c,overview=false}:{live:LiveState;c:Conflict;overview?:boolean}){
  const now=useNow()
  const changes=airspaceReports(c,live.articles,now)
  const advisories=live.aviation&&now-live.aviation.checked<1800000?live.aviation.notices.filter(n=>now<n.until+DAY):[]
  const latest=changes[0]
  if(!latest&&(overview||!advisories.length))return null
  const label=latest?latest.country+' airspace':'Civil aviation'
  return <details className="aviation">
    <summary><b>{label}</b><span>{latest?latest.action+' reported':'EASA advisory'}</span><ChevronDown size={14}/></summary>
    {changes.map(({country,action,article})=><div key={article.id}>
      <External url={article.url}>{country} · {action.toLowerCase()} reported</External>
      <small>{article.source} · {dateOf(editionAt(article),true)} · {atUTC(editionAt(article))} UTC</small>
    </div>)}
    {advisories.map(n=><div key={n.number+n.country}>
      <External url={n.url}>EASA advisory · {n.title.replace(/^Airspace of /,'')}</External>
      <small>{n.revised?'Revised ':'Issued '}{dateOf(n.revised??n.issued)} · Until {dateOf(n.until)}</small>
    </div>)}
  </details>
}
function Reports({live,c}:{live?:LiveState;c:Conflict}){
  const [filter,setFilter]=useState('All perspectives'),[limit,setLimit]=useState(24),[changed,setChanged]=useState(false)
  const host=useRef<HTMLDivElement>(null)
  const articles=live?.articles??[]
  const grouped=useMemo(()=>groupedReports(articles,filter),[articles,filter])
  // Stories their publishers changed after first publishing them.
  const updated=grouped.filter(g=>[g.lead,...g.related].some(a=>updatedAt(a)))
  const filtered=changed?updated:grouped
  return <div ref={host} className="reports">
    <div className="row-between"><h2>News reports</h2><button className="link" onClick={()=>store().set({section:'coverage'})}>Source coverage <ChevronRight size={13}/></button></div>
    <p>{c.mode==='simulation'?'Simulated reports':live?.lastCheck?'Checked '+dateOf(live.lastCheck,true)+' · '+atUTC(live.lastCheck)+' UTC':'Awaiting first check'}</p>
    {live&&c.mode==='monitored'&&<Aviation c={c} live={live}/>}
    {articles.length>0&&<SearchSelect className="select-field" label="Report perspective" value={filter}
      search="Search perspectives" options={optionsOf(['All perspectives',...new Set(articles.map(a=>a.perspective))])}
      onChange={value=>{setFilter(value);setLimit(24);host.current?.closest('.detail-scroll')?.scrollTo(0,0)}}/>}
    {articles.length>0&&c.mode==='monitored'&&<button className="changed-toggle" aria-pressed={changed} onClick={()=>{setChanged(!changed);setLimit(24)}}
      title="Reports whose publisher changed the story or its headline after first publishing it. Both times stay on the report.">
      <span>Changed after publication</span><b>{updated.length}</b></button>}
    {!filtered.length&&<div className="away"><Newspaper size={23}/><h3>No matching reports yet</h3></div>}
    {filtered.slice(0,limit).map(({lead,related})=><Report a={lead} related={related} events={live?.events??[]} key={reportKey(lead)}/>)}
    {filtered.length>limit&&<button className="load-more" onClick={()=>setLimit(l=>l+24)}>Earlier articles<ChevronDown size={14}/></button>}
  </div>
}
function Scenarios({live}:{live?:LiveState}){
  const outlook=live?.outlook
  const articles=new Map((live?.articles??[]).map(a=>[a.id,a]))
  if(!outlook||outlook.asOf+outlook.horizon*3600000<Date.now())return <div className="away"><Radio size={25}/><h3>Awaiting recent reporting</h3><button className="link" onClick={()=>store().set({section:'coverage'})}>Check coverage <ChevronRight size={13}/></button></div>
  const ai=!outlook.simulated&&outlook.model!=='Weighted indicators'
  return <section className="scenarios">
    <h2>Speculated next moves</h2>
    <p>{outlook.simulated?'Fictional simulation':ai?'AI-generated speculation':'Indicator-based speculation'} · Next {outlook.horizon} hours</p>
    {outlook.scenarios.map(scenario=>{
      const citations=scenario.citations.map(id=>articles.get(id)).filter((a):a is NewsArticle=>!!a)
      return <details className="prediction" key={scenario.title}>
        <summary><b>{scenario.title}</b><strong>{scenario.probability}%</strong><ChevronDown size={15}/></summary>
        {scenario.factors?<dl className="fact-table">{scenario.factors.map(f=><div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}</dl>:<p>{scenario.reason}</p>}
        {citations.length>0&&<div className="citations">{citations.map(a=><ArticleLink key={a.id} a={a}/>)}</div>}
      </details>
    })}
    <p className="model-note">{outlook.model} · {dateOf(outlook.asOf,true)} {atUTC(outlook.asOf)} UTC</p>
  </section>
}
export function Details({c}:{c:Conflict}){
  const backToArchive=useStore(s=>s.page==='archive')
  const now=useNow(),replay=useStore(s=>s.replay)
  const cursor=useStore(s=>s.time)
  const time=replay?cursor:now
  const logged=useStore(s=>s.live[c.id])
  const reading=useStore(s=>s.readings[c.id])
  const sim=c.mode==='simulation',archive=c.mode==='archive'
  const events=useEvents(),everything=useEvents(true)
  const opening=!replay&&c.id==='cuba'?events.find(e=>e.id==='cuba-onset'&&e.timestamp<=time):undefined
  const currentTick=Math.floor(now/300000)*300000
  const live=useMemo<LiveState|undefined>(()=>{
    if(!sim||logged&&logged.seq>=currentTick&&logged.outlook)return logged
    const {articles,records}=generateTraining(currentTick)
    const reading=measure(c,records,articles,currentTick)
    return {events:records.slice(-72),articles:articles.slice(0,144),reading,lastCheck:currentTick,seq:currentTick,outlook:weightedOutlook(c,reading,records,articles,currentTick)??undefined}
  },[sim,c,currentTick,logged])
  const panel=useStore(s=>s.panel),[embedding,setEmbedding]=useState(false)
  const content=useRef<HTMLDivElement>(null)
  useEffect(()=>{if(c.mode!=='archive')content.current?.scrollTo(0,0)},[panel,replay,c])
  const anchor=c.history?.regional?'Marquetalia · ':c.history||c.basis==='UCDP episode threshold'?'Tracked episode · ':'Since '
  const header=c.shortOperation?dateOf(c.start)+' · 1 day':c.emerging?dateOf(c.start)+(c.id==='cuba'?' · Strike order ':' · Reported start ')+atUTC(Date.parse(c.start))+' UTC':archive?dateOf(c.start)+' – '+dateOf(c.end!):sim?'Fictional conflict · '+dateOf(c.start):anchor+(c.precision==='approximate'?'≈ ':'')+dateOf(c.start)
  return <>
    <div className="detail-top row-between">
      <button className="back" onClick={()=>store().select(null)}><ChevronLeft size={17}/>{backToArchive?'Archive':'All conflicts'}</button>
      <span className="detail-actions">{!sim&&<button className="plain-btn" title="Embed this map on another site" aria-label="Embed this map" onClick={()=>setEmbedding(true)}><Code2 size={18}/></button>}
      <button className="plain-btn" title="Collapse panel" aria-label="Collapse panel" onClick={()=>store().set({collapsed:true,expanded:false})}><PanelLeftClose size={18}/></button></span>
    </div>
    {embedding&&<EmbedSheet c={c} close={()=>setEmbedding(false)}/>}
    <div className="identity"><Flags c={c}/><div><h1>{c.name}</h1><p>{c.history?.regional&&replay?'Armed groups and state forces':c.parties.join(' · ')}</p></div></div>
    <div className="clock-area">
      <button className="anchor" onClick={()=>store().set({section:'sources'})} title={c.basis+' · See date precision'}>{replay&&!archive?<><History size={13}/>Replay · {dateOf(time)}</>:header}<Info size={13}/></button>
      <Duration c={c} time={time}/>
    </div>
    {c.views&&<ArchiveControls c={c}/>}
    {!replay&&<div className="detail-tabs">{(c.mode==='monitored'?['overview','countries','reports','outlook']:['overview','reports','outlook']).map(key=><button key={key} aria-pressed={key===panel} onClick={()=>store().set({panel:key as Panel,expanded:true})}>{key[0].toUpperCase()+key.slice(1)}</button>)}</div>}
    <div className="detail-scroll" ref={content}>
      {replay||panel==='overview'?<>
        {opening&&<section className="briefing">
          <div className="row-between"><h2>At a glance</h2><button className="link" onClick={()=>store().showEvent(opening)}>Compare sources <ChevronRight size={13}/></button></div>
          <dl className="fact-table">{claimTabs.map(([id,{fact}])=>{
            const e=events.find(o=>o.id===id)
            return e&&e.timestamp<=time?<div key={id}><dt>{fact.name}</dt><dd><button aria-label={'View '+fact.name.toLowerCase()+' reports'} className={fact.kind?'evidence-'+fact.kind:''} onClick={()=>store().showEvent(e)}>{fact.value}<ChevronRight size={13}/></button></dd></div>:null
          })}</dl>
        </section>}
        {!replay&&c.history?.regional&&<p className="conflict-scope">{c.subtitle}</p>}
        {sim&&<SimulationChapter time={time} replay={replay}/>}
        {replay&&!sim&&<Chapter c={c} time={time}/>}
        {!replay&&(c.emerging&&!reading?.coverage?<p className="inner-note">Waiting for the first news assessment.</p>:live?.reading||reading?<Gauge r={live?.reading??reading} training={sim}/>:null)}
        {c.mode==='monitored'&&!replay&&live&&<Aviation c={c} live={live} overview/>}
        {c.mode==='monitored'&&!replay&&everything.length>0&&<FeedFilters all={everything} time={time}/>}
        <EventRows c={c} events={events} time={time} replay={replay}/>
      </>:panel==='countries'?<Countries c={c}/>:panel==='reports'?<Reports c={c} live={live}/>:<Scenarios live={live}/>}
    </div>
  </>
}
