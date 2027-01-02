import {Fragment,useEffect} from 'react'
import {ChevronLeft} from 'lucide-react'
import {blocById,blocChanges,membersOf,memberNote,partyTo,permanentSeats,shareOf,type Bloc} from '../../shared/blocs'
import {type Change} from '../../shared/membership'
import {monitored} from '../../shared/catalog'
import {route} from '../../shared/routes'
import {dateOf} from '../../shared/time'
import {store,useStore} from '../app/store'
import {countryName} from './Blocs'
import {External,Next} from './Shared'

const names=(codes:string[])=>codes.map(countryName).join(', ')
const worldBank=(id:string,name='World Bank')=>({name,url:'https://data.worldbank.org/indicator/'+id})
const production=(fuel:string)=>({name:'Energy Institute and EIA via Our World in Data',url:'https://ourworldindata.org/grapher/'+fuel+'-production-by-country'})
// A member missing from a complete series has no data; one missing from a sparse
// series produces or sells none, so it is not named. current drops older figures.
type Measure={field:string;label:string;source:{name:string;url:string};sparse?:boolean;current?:boolean}
const groups:{title:string;measures:Measure[]}[]=[
  {title:'Weight in the world',measures:[
    {field:'population',label:'of the world’s population',source:worldBank('SP.POP.TOTL')},
    {field:'gdp',label:'of world GDP, current US$',source:worldBank('NY.GDP.MKTP.CD')},
    {field:'military_usd',label:'of world military spending',source:worldBank('MS.MIL.XPND.CD','SIPRI via World Bank')}]},
  {title:'Resources',measures:[
    {field:'oil_twh',label:'of world oil production',source:production('oil'),sparse:true},
    {field:'gas_twh',label:'of world gas production',source:production('gas'),sparse:true},
    {field:'coal_twh',label:'of world coal production',source:production('coal'),sparse:true}]},
  {title:'Influence',measures:[
    {field:'exports',label:'of world exports of goods and services, trade between members included',source:worldBank('NE.EXP.GNFS.CD')},
    {field:'arms_exports',label:'of world exports of major arms',source:worldBank('MS.MIL.XPRT.KD','SIPRI via World Bank'),sparse:true,current:true},
    {field:'warheads',label:'of nuclear warheads in stockpile',source:{name:'FAS via Our World in Data',url:'https://ourworldindata.org/grapher/nuclear-warhead-stockpiles'},sparse:true}]}
]
const few=(codes:string[])=>codes.length>6?codes.length+' members':names(codes)
const percent=(share:number)=>share>0&&share<.001?'<0.1%':(share*100).toFixed(share<.1?1:0)+'%'
function Weights({bloc}:{bloc:Bloc}){
  const world=useStore(s=>s.world)
  useEffect(()=>store().loadWorld(),[])
  const codes=membersOf(bloc),seats=permanentSeats.filter(code=>codes.includes(code))
  const empty=<p className="bloc-card-empty">{world?'World totals are unavailable right now.':'Loading world totals…'}</p>
  return <>{!Array.isArray(world)?<><h2>{groups[0].title}</h2>{empty}</>:groups.map(g=>{
    const rows=g.measures.flatMap(m=>{
      // No member in a sparse series is a share of zero, as long as the total is there.
      const total=world.find(f=>f.field===m.field&&f.code==='world')
      const s=shareOf(world,m.field,codes,m.current)??(m.sparse&&total?{share:0,year:total.year,missing:[],older:[]}:null)
      return s?[{...m,...s}]:[]
    })
    return <Fragment key={g.title}>
      <h2>{g.title}</h2>
      {rows.length?<div className="bloc-weight">{rows.map(r=><div key={r.field}>
        <b>{percent(r.share)}</b>
        <span>{r.label}</span>
        <small><External url={r.source.url}>{r.source.name}</External>{' · '+r.year}
          {!r.sparse&&r.missing.length>0&&' · no data for '+few(r.missing)}
          {r.older.length>0&&' · older figures for '+few(r.older)}</small>
      </div>)}</div>:empty}
    </Fragment>
  })}
  <p className="bloc-seats"><b>{seats.length} of {permanentSeats.length}</b> permanent seats on the <External url="https://main.un.org/securitycouncil/en/content/current-members">UN Security Council</External>, each with a veto{seats.length>0&&': '+names(seats)}</p>
  </>
}
const joinSources=(sources:Change['sources'])=>sources.map((x,i)=><span key={x.url}>{i>0&&', '}<External url={x.url}>{x.name}</External></span>)
// What the daily check found against the list: published changes, already in the
// members above, and those waiting for a second source.
function Found({changes}:{changes:Change[]}){
  if(!changes.length)return null
  return <ul className="bloc-found">{changes.map(c=><li key={[c.code,c.change,c.year].join()} className={c.status}>
    <b>{c.status==='published'?'Published':'Pending review'}</b>
    <p>{c.change==='joined'?'Joined':'Left'} in {c.year}: {countryName(c.code)}</p>
    <small>{c.status==='published'?'Both sources agree':'Only one source so far'}: {joinSources(c.sources)} · found {dateOf(c.found)}</small>
  </li>)}</ul>
}
// The card of one bloc: who is in it, how much of the world it holds, how its
// membership changed and which monitored conflicts its members take part in.
export function BlocCard({id}:{id:string}){
  const updates=useStore(s=>s.blocUpdates)
  const bloc=blocById.get(id)
  if(!bloc)return null
  const check=updates?.checks.find(c=>c.bloc===id),found=updates?.changes.filter(c=>c.bloc===id)??[]
  const members=membersOf(bloc),changes=blocChanges(bloc)
  const linked=monitored.flatMap(c=>{
    const codes=partyTo(c.parties,[bloc])[0]?.codes
    return codes?[{c,codes}]:[]
  })
  return <section className="bloc-card" aria-label={bloc.name+' card'}>
    <button className="back" onClick={()=>store().openCard(null)}><ChevronLeft size={17}/>All conflicts</button>
    <h1>{bloc.name}</h1>
    <p className="bloc-card-full">{bloc.full} · {bloc.group}</p>
    {bloc.note&&<p className="bloc-card-note">{bloc.note}</p>}
    <h2>Members <small>{members.length}</small></h2>
    <ul className="bloc-members">{members.map(code=>{
      const note=memberNote(bloc,code)
      return <li key={code} title={note}><img alt="" src={'/flags/'+code+'.svg'} onError={e=>{e.currentTarget.style.visibility='hidden'}}/>{countryName(code)}</li>
    })}</ul>
    <Weights bloc={bloc}/>
    <h2>Membership changes</h2>
    {changes.length?<ol className="bloc-changes">{changes.map(ch=><li key={ch.year}>
      <time>{ch.year}</time>
      <p>{ch.joined.length>0&&<span>{ch===changes[0]&&!ch.left.length?'First members: ':'Joined: '}{names(ch.joined)}</span>}
        {ch.left.length>0&&<span>Left: {names(ch.left)}</span>}</p>
    </li>)}</ol>:<p className="bloc-card-empty">The source lists the members without dates.</p>}
    {changes.length>0&&members.length>changes.reduce((n,ch)=>n+ch.joined.length,0)&&<p className="bloc-card-empty">Members listed without a year are not placed here.</p>}
    <Found changes={found}/>
    <h2>Parties to monitored conflicts <small>{linked.length} of {monitored.length}</small></h2>
    {linked.length?<ul className="bloc-conflicts">{linked.map(({c,codes})=><li key={c.id}>
      <a href={route(c)} onClick={e=>{e.preventDefault();store().select(c)}}>
        <img alt="" src={'/flags/'+codes[0]+'.svg'}/>
        <span><b>{c.name}</b><small>{names(codes)} {codes.length>1?'are parties':'is a party'}</small></span>
        <Next/>
      </a>
    </li>)}</ul>:<p className="bloc-card-empty">No member is a party to a monitored conflict.</p>}
    <p className="bloc-card-source">Members: <External url={bloc.source.url}>{bloc.source.name}</External>, checked {dateOf(check?.checked??Date.parse(bloc.checked))}{check?' against Wikidata by the daily check':''}.
      {check?.official==='unreadable'&&' The official page could not be read automatically, so any change waits for review.'} Parties come from each conflict’s own list. Support such as arms or funding is not shown.</p>
  </section>
}
