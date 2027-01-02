import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ChevronDown,History,X,Share2} from 'lucide-react'
import {type Conflict,type WarEvent,descriptions,type EvidencePage} from '../../shared/types'
import {claimTabs,conciseHeadline,havanaClaims,reportedFigures,type Fact} from '../../shared/briefing'
import {dateOf,atUTC,eventDate} from '../../shared/time'
import {useNow} from '../app/clock'
import {store,useStore} from '../app/store'
import {mapsAt} from '../../shared/territory'
import {isAttack} from '../../shared/violence'
import {regionalSymbol} from '../../shared/regional'
import {External} from './Shared'
import {EventIcon} from './Details'
import {ArchiveContext} from './ArchiveContext'
import {RecordChoice} from './Records'
import {openingEvent} from '../simulation/airOpening'
import {droneEvent} from '../simulation/eventReplay'
import {ShareCard} from './ShareCard'

const names={dataset:'UCDP GED',candidate:'UCDP candidate',reported:'Reported',disputed:'Disputed',corroborated:'Corroborated',reconstruction:'Reconstruction',simulated:'Simulation'}
function Compare({e}:{e:WarEvent}){
  const events=useStore(s=>s.live[e.conflictId]?.events),packed=useStore(s=>s.events)
  return <div className="comparison" role="group" aria-label="Compare accounts by claim">
    {claimTabs.map(([id,{label}])=>{
      const claim=events?.find(o=>o.id===id)??packed.find(o=>o.id===id)
      return claim?<button key={id} aria-pressed={e.id===id} onClick={()=>store().showEvent(claim)}>{label}</button>:null
    })}
  </div>
}
function sourceName(u:string){
  const name=new URL(u).hostname.replace(/^www\./,'')
  const sources:Record<string,string>={'airandspaceforces.com':'Air & Space Forces Magazine','straitstimes.com':'The Straits Times','swissinfo.ch':'EFE via SWI swissinfo.ch','cbsnews.com':'CBS News','canalcaribe.icrt.cu':'Canal Caribe','apnews.com':'Associated Press','diariodecuba.com':'Diario de Cuba','aljazeera.com':'Al Jazeera','theguardian.com':'The Guardian','nyt.com':'The New York Times','nytimes.com':'The New York Times','dhc.westpoint.edu':'West Point atlas','nam.ac.uk':'National Army Museum','ww1.nam.ac.uk':'National Army Museum','theworldwar.org':'National WWI Museum','archives.gov':'US National Archives','en.nhandan.vn':'Nhân Dân','encyclopedia.ushmm.org':'Holocaust Encyclopedia','awm.gov.au':'Australian War Memorial','nationalww2museum.org':'National WWII Museum','history.state.gov':'US State Department','prensa-latina.cu':'Prensa Latina','g1.globo.com':'g1','elcomercio.pe':'El Comercio','tn.com.ar':'Todo Noticias','abcnews.com':'ABC News',
    'anzacportal.dva.gov.au':'Australian Department of Veterans’ Affairs','army.mil':'US Army','history.navy.mil':'US Naval History and Heritage Command',
    'govinfo.gov':'US Government Publishing Office','digitallibrary.un.org':'UN Digital Library','unhcr.org':'UN Refugee Agency','peacemaker.un.org':'UN Peacemaker',
    'peacekeeping.un.org':'UN Peacekeeping','sahistory.org.za':'South African History Online','scientiamilitaria.journals.ac.za':'Scientia Militaria',
    'hrw.org':'Human Rights Watch','icty.org':'International Criminal Tribunal for the former Yugoslavia','ohr.int':'Office of the High Representative',
    'the-independent.com':'The Independent','nato.int':'NATO'}
  if(u.includes('Western_Bosnia,'))return 'Balkan Battlegrounds · Map 51'
  return sources[name]??name
}
function ExtraReports({e,seen}:{e:WarEvent;seen:Set<string>}){
  const [page,setPage]=useState<EvidencePage>({items:[],next:''})
  const [status,setStatus]=useState<'ready'|'loading'|'retry'>('ready')
  const active=useRef<AbortController|null>(null)
  useEffect(()=>()=>{active.current?.abort()},[])
  async function more(){
    if(page.next===null||status==='loading')return
    const controller=new AbortController()
    active.current=controller
    setStatus('loading')
    try{
      const path='/api/conflicts/'+encodeURIComponent(e.conflictId)+'/events/'+encodeURIComponent(e.id)+'/sources'
      const res=await fetch(path+(page.next?'?before='+encodeURIComponent(page.next):''),{
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
      if(!res.ok)throw Error('Unavailable')
      const result:EvidencePage=await res.json()
      const links=new Map([...page.items,...result.items].map(r=>[r.url,r]))
      setPage({items:[...links.values()],next:result.next})
      setStatus('ready')
    }catch{if(!controller.signal.aborted)setStatus('retry')}
  }
  return <>
    {page.items.filter(s=>!seen.has(s.url)).map(s=><div className="supporting-report" key={s.url}>
      <External url={s.url} className="cite"><span dir="auto">{conciseHeadline(s.title)}</span></External>
      <small>{s.publisher}{s.origin?' · '+s.origin:''} · {s.observed?'Seen ':''}{dateOf(s.published,true)} {atUTC(s.published)} UTC</small>
      {s.stance!=='report'&&<small>{s.stance==='dispute'?'Disputes claim':'Context'}</small>}
    </div>)}
    {page.next!==null&&<button className="more-reports" disabled={status==='loading'} onClick={more}>
      {status==='loading'?'Loading…':status==='retry'?'Retry loading reports':'More reports'} <ChevronDown size={13}/>
    </button>}
  </>
}
function Evidence({e}:{e:WarEvent}){
  const a=e.assessment
  const opposition=a?.opposing??a?.disputed??0
  const tracked=a?.sources??[]
  const data=e.status==='dataset'||e.status==='candidate'
  const regional=e.id.startsWith('cnmh-')
  const extra=e.source_urls.filter(url=>!tracked.some(s=>s.url.split('?')[0]===url.split('?')[0]))
  const claim=havanaClaims[e.id]
  const detail=claim?.detail??(e.summary&&!e.summary.startsWith('Reported by ')?e.summary:'')
  return <div className="evidence">
    {detail&&!claim?.sides&&e.id!=='cuba-impact'&&<p>{detail}</p>}
    {regional&&<p>{e.coordinates?'Approximate municipality location.':'No municipality location available.'}{e.calendarPrecision?' The exact date is unknown.':''}</p>}
    {e.status==='simulated'&&<p>{e.source}</p>}
    {e.status!=='simulated'&&e.coordinates&&e.precisionKm!==null&&<p>Location ±{e.precisionKm} km{e.confidence!==null?' · '+Math.round(e.confidence*100)+'% confidence':''}</p>}
    {a&&!claim?.sides&&<strong>{opposition?a.independent+' supporting · '+opposition+' disputing':a.independent+(a.independent===1?' account':' accounts')}</strong>}
    {!claim&&!e.id.startsWith('cuba-')&&a&&<p>{a.reason}</p>}
    <div className="citations">{tracked.map(s=><div key={s.url}>
      <External url={s.url} className="cite">{s.publisher}</External>
      <small>{s.weight==='dispute'?'Disputes claim · ':s.weight==='same origin'?'Shared source · ':s.weight==='context'?'Context · ':''}{s.origin?s.origin+' · ':''}{s.observed?'Seen ':''}{dateOf(s.published,true)} {atUTC(s.published)} UTC</small>
    </div>)}
      {extra.map(u=><External key={u} url={u} className="cite">{regional?'CNMH case '+e.id.slice(5):data?'UCDP record '+e.id.split('-')[1]:e.id.startsWith('milestone-')&&u===extra[0]?e.source:sourceName(u)+(e.id==='cuba-contact-denial'&&sourceName(u)==='ABC News'?' · US account':'')}</External>)}
      {a&&a.total>tracked.length&&<ExtraReports key={e.id} e={e} seen={new Set([...tracked.map(s=>s.url),...extra])}/>}
    </div>
  </div>
}
function Facts({c,e,compare,replay}:{c:Conflict;e:WarEvent;compare:boolean;replay:boolean}){
  const claim=compare?havanaClaims[e.id]:undefined
  const facts:Fact[]=[]
  if(claim){
    facts.push(claim.fact)
    if(claim.by)facts.push({name:e.id==='cuba-onset'?'Location':'Source',value:claim.by})
    if(e.id==='cuba-onset')facts.push({name:'Status',value:names[e.status],kind:e.status==='corroborated'?'corroborated':undefined})
  }else{
    facts.push(...reportedFigures(e))
    const regional=regionalSymbol(c,e)
    if(regional){
      facts.push({name:'Area',value:regional.country+' · city unspecified'})
      facts.push({name:'Map symbol',value:regional.model==='airforce'?'Illustrative jet':'Regional report'})
    }
    if(e.place&&!e.title.includes(e.place))facts.push({name:'Area',value:e.place})
    if(isAttack(e))facts.push({name:'Attributed to',value:e.actor==='Attribution pending'?'Group not identified':e.actor},{name:'UCDP type',value:'One-sided violence'})
    else if(e.relations)facts.push({name:'Diplomatic ties',value:{sever:'Break',suspend:'Suspension',restore:'Restoration'}[e.relations.action]},{name:'Parties',value:e.actor+' · '+e.relations.partner})
    else if(e.actor&&e.actor!=='Attribution pending')facts.push({name:e.event_type==='statement'&&!openingEvent(e)?'Speaker':e.timeBasis==='publication'||e.timeBasis==='observation'?'Mentioned':'Party',value:e.actor})
    if(e.unit_type&&e.unit_type!=='strike'&&e.status==='simulated')facts.push({name:'Unit',value:descriptions[e.unit_type]})
    // The card describes one record. The others at this place can have other attackers.
    if(e.weight&&e.weight>1)facts.push(isAttack(e)?{name:'Other attacks here',value:e.weight-1+' within 30 days'}:{name:'Records in area',value:e.weight.toLocaleString('en-US')})
    facts.push({name:e.assessment&&replay?'Status now':'Status',value:e.id.startsWith('cnmh-')?'CNMH record':e.id.startsWith('milestone-')?'Historical milestone':names[e.status],kind:e.status==='disputed'||e.status==='corroborated'?e.status:undefined})
  }
  return <>
    <dl className="fact-table">{facts.map(f=><div key={f.name}><dt>{f.name}</dt><dd className={f.kind?'evidence-'+f.kind:''}>{f.value}</dd></div>)}</dl>
    {claim?.sides&&<div className="claim-sides">{claim.sides.map(s=><div key={s.flag}><b><img alt="" src={'/flags/'+s.flag+'.svg'}/>{s.party}</b><p>{s.account}</p></div>)}</div>}
  </>
}
function Focus({e,c}:{e:WarEvent;c:Conflict}){
  const replay=useStore(s=>s.replay)
  const [sharing,setSharing]=useState(false)
  const isTrack=e.status==='simulated'&&!e.id.startsWith('mock-')
  const compare=!replay&&!!havanaClaims[e.id]
  const card=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    const node=card.current
    if(!node)return
    const resize=()=>{
      const height=window.innerWidth<=760?node.offsetHeight:0
      if(store().focusHeight!==height)store().set({focusHeight:height})
    }
    const observer=new ResizeObserver(resize)
    observer.observe(node)
    resize()
    return ()=>observer.disconnect()
  },[])
  const title=compare?'Cuba and the US':conciseHeadline(e.title)
  return <section ref={card} className={'event-focus glass'+(compare?' compare':'')+(isTrack?' sim-unit':'')} role="region" aria-label="Event details">
    <div className="focus-row"><EventIcon e={e} c={c}/><div>
      <h2>{title}</h2><span className="time-stamp">{isTrack?'Simulated unit':eventDate(e)}</span></div>
      <button className="plain-btn" aria-label="Close event" onClick={()=>store().set({focus:null})}><X size={17}/></button>
    </div>
    {compare&&<Compare e={e}/>}
    <Facts c={c} e={e} compare={compare} replay={replay}/>
    <div className="focus-actions">
      <details><summary><ChevronDown size={14}/>{e.source_urls.length?'Sources':'Details'}{(e.assessment?.publishers??0)>1?' · '+e.assessment?.publishers+' outlets':''}</summary>
        <Evidence e={e}/>
      </details>
      <div className="focus-links">
        {e.status==='simulated'&&!isTrack&&!droneEvent(e)?
          <button className="link" onClick={()=>{store().seek(e.timestamp,true);store().action('home')}}><History size={14}/>Play from here</button>:
          (openingEvent(e)||droneEvent(e)||!isTrack&&!replay)&&<button className="link" aria-label="Replay from this event" title={openingEvent(e)?'Replay the approach to Havana':droneEvent(e)?'Replay drone approach':'Replay from this event'} onClick={()=>store().replayEvent(e)}><History size={14}/>Replay</button>}
        {!isTrack&&c.mode!=='simulation'&&<button className="link" aria-label="Share this event" title="Image and link for this event" onClick={()=>setSharing(true)}><Share2 size={14}/>Share</button>}
      </div>
    </div>
    {sharing&&<ShareCard c={c} e={e} close={()=>setSharing(false)}/>}
  </section>
}
export function MapContext({c}:{c:Conflict}){
  const focus=useStore(s=>s.focus),replay=useStore(s=>s.replay),time=useStore(s=>s.time)
  const control=useStore(s=>s.toggles.control),frames=useStore(s=>s.snapshots)
  const now=useNow(),view=useStore(s=>s.view)
  const current=mapsAt(frames,replay?time:now,view)
  const frame=current[0]
  const groups=new Map(current.flatMap(f=>f.data.features.map(g=>[g.properties.side,g.properties.label] as const)))
  return <>
    <RecordChoice c={c}/>
    {c.mode==='archive'&&!focus&&<ArchiveContext c={c} frames={current}/>}
    {c.mode!=='archive'&&frame&&control&&<button className="territory-key glass" title={frame.source+' · '+dateOf(frame.timestamp)+' · View sources'} onClick={()=>store().set({section:'sources'})}>
      {[...groups].sort(([a],[b])=>(a===-1?3:a)-(b===-1?3:b)).map(([side,label])=><span key={side} className={side===-1?'front-key':''}><i className={'group-'+side}/>{side===-1&&!c.views?'Frontline':c.id==='ukraine'&&side===0?'Ukraine':label}</span>)}
      <small>{c.id==='ukraine'?'VIINA · ':''}{current.length>1&&current.at(-1)!.timestamp!==frame.timestamp?dateOf(current.at(-1)!.timestamp)+' – ':''}{dateOf(frame.timestamp)}</small>
    </button>}
    {focus&&<Focus key={focus.id} e={focus} c={c}/>}
  </>
}
