import {Search,SlidersHorizontal,Bell,Archive,Shield,PanelLeftClose,PanelLeftOpen,ChevronRight,CirclePlay,X,Check,Globe2,ChevronDown,ChevronUp} from 'lucide-react'
import {route} from '../../shared/routes'
import {useEffect,useRef,useState,type MouseEvent} from 'react'
import {monitored,simulation} from '../../shared/catalog'
import {archivePeriod,matchesConflict,useArchiveRows} from '../app/archive'
import {store,useStore,isSmall,archiveDrawer,resizePanel,type Page} from '../app/store'
import {Flags,Mini,Spark,Score} from './Shared'
import {dateOf,elapsed} from '../../shared/time'
import {eraDate} from '../../shared/era'
import {daysPath} from '../../shared/routes'
import {level,levels} from '../../worker/intelligence/escalation'
import {useNow} from '../app/clock'
import type {Conflict} from '../../shared/types'
import {PanelGrip} from './PanelGrip'
import {Details} from './Details'
import {countryName} from './Blocs'
import {blocColors} from '../globe/layers/blocs'
import {partyTo,blocById} from '../../shared/blocs'
import {SearchSelect,optionsOf} from './SearchSelect'
import {ForcesPanel} from './Forces'
import {BlocCard} from './BlocCard'
import {SinceVisit,TrendTabs,TrendTag,type TrendFilter} from './Insights'
import {trendOf} from '../../shared/insight'
function navigate(action:()=>void){
  return (e:MouseEvent<HTMLAnchorElement>)=>{
    if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return
    e.preventDefault();action()
  }
}
export function Brand(){return <button className="brand" aria-label="LiveWar home" onClick={()=>{store().set({page:'active'});store().select(null);store().action('reset')}}>LiveWar</button>}
const none:string[]=[]
function Item({c}:{c:Conflict}){
  const hover=useStore(s=>s.hovered===c.id),score=useStore(s=>s.readings[c.id]?.score??0)
  const now=useNow(),active=c.mode==='monitored'
  const [d,h,m]=elapsed(Date.parse(c.start),now)
  const pending=useStore(s=>c.emerging&&!s.readings[c.id]?.coverage)
  const chosen=useStore(s=>s.page==='active'?s.blocs:none)
  const ties=active?partyTo(c.parties,chosen.map(id=>blocById.get(id)!)):[]
  return <a href={route(c)} className={'conflict-row '+(hover?'focused':'')+(active&&chosen.length&&!ties.length?' apart':'')} onClick={navigate(()=>store().select(c))}
    onMouseEnter={()=>{if(!isSmall())store().set({hovered:c.id})}} onMouseLeave={()=>store().set({hovered:null})}
    onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))store().set({hovered:c.id})}} onBlur={()=>store().set({hovered:null})}>
    <Flags c={c}/>
    <span className="item-text"><b>{c.name}</b>
      <span title={active?c.basis+' · '+dateOf(c.start):undefined}>{active?<>{c.precision==='approximate'?'≈ ':''}{d==='0'?h+'h '+m+'m':d+(d==='1'?' day':' days')}</>:archivePeriod(c)}{active&&!c.emerging&&<TrendTag values={c.trend}/>}</span>
      {ties.map(t=><span key={t.bloc} className="bloc-tag"><i style={{background:blocColors[chosen.indexOf(t.bloc)]}}/>{t.codes.map(countryName).join(', ')} {t.codes.length>1?'are parties':'is a party'}</span>)}</span>
    {active&&c.emerging?<span className="item-viz"><span className="developing">Developing</span>{!pending&&<Score value={score}/>}</span>:active?<span className="item-viz" title={'Escalation '+score+' / 100 · '+level(score).name+' · 30-day UCDP activity through '+dateOf(c.asOf)}><Spark values={c.trend} score={score}/><Score value={score}/></span>:<ChevronRight size={16}/>}
  </a>
}
function Catalog(){
  const page=useStore(s=>s.page),query=useStore(s=>s.query),readings=useStore(s=>s.readings)
  const [filter,setFilter]=useState(false),[region,setRegion]=useState('All regions'),[band,setBand]=useState('All levels'),[sort,setSort]=useState('Escalation'),[trend,setTrend]=useState<TrendFilter>('all')
  const active=page==='active'
  const day=useStore(s=>s.archiveDate),historical=useArchiveRows()
  // Load flags and rankings in parallel. Don't briefly offer rows that move
  // under the pointer when the first server scores replace the local defaults.
  const connecting=useStore(s=>!s.service&&s.stream==='connecting')
  const [waitForScores,setWaitForScores]=useState(true)
  useEffect(()=>{
    if(!connecting)return
    const timeout=setTimeout(()=>setWaitForScores(false),1500)
    return ()=>clearTimeout(timeout)
  },[connecting])
  const field=useRef<HTMLInputElement>(null)
  const list=useRef<HTMLDivElement>(null)
  const inputRef=useRef<HTMLDivElement>(null)
  const regions=['All regions',...new Set(monitored.map(c=>c.region).sort())]
  const change=(page:Page)=>{
    store().set({page,archiveDate:null,query:'',hovered:null,expanded:page==='active'});setFilter(false)
    history.pushState(null,'',page==='archive'?'/archive':page==='forces'?'/forces':'/')
  }
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!store().section&&!(e.target instanceof HTMLInputElement)){e.preventDefault();store().set({expanded:true});field.current?.focus()}
      if(e.key==='Escape'){setFilter(false);field.current?.blur()}
    }
    const hide=(e:PointerEvent)=>{if(!inputRef.current?.contains(e.target as Node))setFilter(false)}
    window.addEventListener('keydown',key);window.addEventListener('pointerdown',hide)
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('pointerdown',hide)}
  },[])
  useEffect(()=>{list.current?.scrollTo(0,0)},[region,band,sort,query,page,day,trend])
  const tabs=<div className="tabs" role="group" aria-label="Map views">
    <a href="/" aria-current={active?'page':undefined} onClick={navigate(()=>change('active'))}><Globe2/>Active</a>
    <a href="/archive" aria-current={page==='archive'?'page':undefined} onClick={navigate(()=>change('archive'))}><Archive/>Archive</a>
    <a href="/forces" aria-current={page==='forces'?'page':undefined} onClick={navigate(()=>change('forces'))}><Shield/>Forces</a>
  </div>
  if(page==='forces')return <>{tabs}<ForcesPanel/></>
  const rows=active?monitored.filter(c=>matchesConflict(c,query)&&(region==='All regions'||c.region===region)&&(band==='All levels'||level(readings[c.id].score).name===band)&&(trend==='all'||trendOf(c.trend).kind===trend)):historical
  if(active)rows.sort((a,b)=>sort==='Name'?a.name.localeCompare(b.name):sort==='Duration'?a.start.localeCompare(b.start):(Number(!!b.emerging)-Number(!!a.emerging))||readings[b.id].score-readings[a.id].score)
  const altered=region!=='All regions'||band!=='All levels'||sort!=='Escalation'||trend!=='all'
  const pending=active&&connecting&&waitForScores&&!query&&!altered
  const reset=()=>{setTrend('all');setRegion('All regions');setBand('All levels');setSort('Escalation');store().set({query:''});setFilter(false)}
  return <>
    {tabs}
    <div className="search-bar" ref={inputRef}>
      <label className="field"><Search size={16}/><input autoComplete="off" ref={field} type="search" value={query} placeholder={active?'Search conflicts':'Search archive'} aria-label="Search conflicts" onChange={e=>store().set({query:e.target.value})} onFocus={()=>store().set({expanded:true})} onKeyDown={e=>{if(e.key==='Enter'&&rows[0])store().select(rows[0])}}/>
      {query?<button aria-label="Clear search" onClick={()=>store().set({query:''})}><X size={15}/></button>:<kbd>/</kbd>}</label>
      {active&&<button className={'square filter-button '+(altered||filter?'chosen':'')} aria-label="Filter conflicts" title="Filter and sort" aria-expanded={filter} onClick={()=>{setFilter(!filter);store().set({expanded:true})}}><SlidersHorizontal size={16}/></button>}
      {filter&&<div className="filter-menu glass">
        <div className="row-between"><strong>Filters</strong><button onClick={reset}>Reset</button></div>
        <div className="filter-field">Region<SearchSelect label="Region" value={region} options={optionsOf(regions)} search="Search regions" onChange={setRegion}/></div>
        <div className="filter-field">Escalation<SearchSelect label="Escalation" value={band} options={optionsOf(['All levels',...levels.map(l=>l.name)])} search="Search levels" onChange={setBand}/></div>
        <div className="sort-menu"><span>Sort by</span>{['Escalation','Duration','Name'].map(n=><button key={n} onClick={()=>setSort(n)}>{n}{sort===n&&<Check size={15}/>}</button>)}</div>
        <button className="solid" onClick={()=>setFilter(false)}>Show {rows.length} {rows.length===1?'conflict':'conflicts'}</button>
      </div>}
    </div>
    <div className="catalog-title"><h1 aria-live="polite">{active?'Active conflicts':day===null?'Historical wars':'Wars on '+dateOf(day)}</h1>
      {!active&&<button className="sort-caption" onClick={()=>store().set({section:'coverage'})}>Coverage</button>}
      {active&&<button onClick={()=>store().set({section:'sources'})} title="How escalation is calculated" className="sort-caption">Escalation</button>}</div>
    {active&&<TrendTabs value={trend} onChange={setTrend}/>}
    <div className="catalog-list" ref={list} aria-busy={pending}>
      {active&&!query&&!altered&&<SinceVisit/>}
      {pending&&<div className="boot-rows" aria-hidden/>}
      {rows.map(c=><Item key={c.id} c={c}/>)}
      {!rows.length&&(!active&&!query.trim()&&day!==null
        ?<div className="empty archive-empty"><p>No archived wars on this date</p><button className="link" onClick={()=>store().setArchiveDate(null)}>Show all archived wars</button></div>
        :<div className="empty"><Search size={22}/><p>No matching conflicts</p><button className="link" onClick={reset}>Clear filters</button></div>)}
      {!active&&!query&&day===null&&<div className="archive-blurb">Filter completed wars by date or choose a war to open its replay.</div>}
    </div>
    {active&&<div className="catalog-foot"><a href={route(simulation)} className="demo-link" onClick={navigate(()=>store().select(simulation))}><Mini kind="airforce" size={40}/><span><b>Explore simulation</b><small>Fictional conflict · Orion Strait</small></span><CirclePlay size={22}/></a></div>}
    {!active&&<div className="catalog-foot"><a href={daysPath+(day===null?'':'?date='+eraDate(day))} className="days-link"><i className="days-mark" aria-hidden/>Every day since 1914<ChevronRight size={18}/></a></div>}
  </>
}
export function Sidebar(){
  const sel=useStore(s=>s.selected),collapsed=useStore(s=>s.collapsed),expanded=useStore(s=>s.expanded)
  const card=useStore(s=>s.page==='active'?s.card:null)
  return <>
    {collapsed?<button title="Open panel" aria-label="Open panel" className="glass reopen" onClick={()=>store().set({collapsed:false,expanded:archiveDrawer()})}><PanelLeftOpen size={19}/>{sel?.mode==='archive'&&<span>{sel.name}</span>}</button>:
    <aside className={'rail glass '+(sel?'detail':'')+(expanded?' expanded':'')} aria-label={sel?'Conflict analysis':'Browse conflicts'}>
      <PanelGrip expanded={expanded}/>
      {!sel&&<div className="rail-head"><Brand/><button title="Collapse panel" aria-label="Collapse panel" className="plain-btn" onClick={()=>store().set({collapsed:true,hovered:null})}><PanelLeftClose size={18}/></button></div>}
      {sel?<Details key={sel.id} c={sel}/>:card?<BlocCard key={card} id={card}/>:<Catalog/>}
      <footer><a className="creator" href="https://tokens4humanity.com/" target="_blank" rel="noopener noreferrer" aria-label="Created by Tokens4Humanity">Created by <span><img src="/tokens.webp" alt="Tokens4Humanity"/></span></a><button onClick={()=>store().set({section:'alerts'})}><Bell size={14}/>Alert me</button></footer>
      <button className="mobile mobile-panel-toggle" aria-label={expanded?'Show map':'Expand list'} onClick={()=>resizePanel(!expanded)}>{expanded?<ChevronDown size={18}/>:<ChevronUp size={18}/>}</button>
    </aside>}
    <div className="mobile mobile-brand"><Brand/></div>
  </>
}
