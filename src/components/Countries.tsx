import {Fragment,useEffect,useState} from 'react'
import {countries,taxdaqUrl,factSource,type CountryCard,type CountryFact,type CountryField} from '../../shared/countries'
import type {Conflict} from '../../shared/types'
import {blocsOf,memberNote} from '../../shared/blocs'
import {dateOf} from '../../shared/time'
import {External} from './Shared'
import {useStore} from '../app/store'

const compact=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1})
const rows:[string,...CountryField[]][]=[
  ['Capital','capital'],['Established','established'],['Head of state','head'],['Population','population'],
  ['Military spending','military_gdp','military_usd'],['Active personnel','personnel'],
  ['Refugees abroad','refugees'],['Internally displaced','idps']
]
function show(field:CountryField,value:number|string){
  if(field==='established')return String(value).length>4?dateOf(value+'T00:00:00Z'):value
  if(typeof value==='string')return value
  if(field==='military_gdp')return value.toFixed(1)+'% of GDP'
  return (field==='military_usd'?'US$ ':'')+compact.format(value)
}
function note(field:CountryField,fact:CountryFact){
  if(field==='established')return fact.event
  return !fact.year?undefined:field==='head'?'Since '+fact.year:'Data for '+fact.year
}
// Every value carries its own year, source and check date, so an old one stays visible.
export function CountryFacts({code,facts}:{code:string;facts:CountryCard['facts']}){
  useStore(s=>s.blocUpdates)
  const member=blocsOf(code)
  return <dl className="country-facts">
    {rows.map(([label,...fields])=>{
      const known=fields.filter(field=>facts[field])
      return <div key={label}><dt>{label}</dt>{known.length?<dd>{known.map(field=>{
        const fact=facts[field]!,source=factSource(field,code,fact.url),context=note(field,fact)
        return <Fragment key={field}>
          <b>{show(field,fact.value)}</b>
          <small>{context&&context+' · '}<External url={source.url}>{source.name}</External>{' · Checked '+dateOf(fact.checked)}</small>
        </Fragment>
      })}</dd>:<dd className="missing">Not available</dd>}</div>
    })}
    <div><dt>Alliances and blocs</dt>{member.length?<dd>
      {member.map(b=>{const about=memberNote(b,code);return <Fragment key={b.id}>
        <b><External url={b.source.url}>{b.name}</External></b>
        {about&&<small>{about}</small>}
      </Fragment>})}
      <small>Membership checked {dateOf(Date.parse(member[0].checked))}</small>
    </dd>:<dd className="missing">In none of the listed blocs</dd>}</div>
  </dl>
}
export function Countries({c}:{c:Conflict}){
  const codes=c.flags.filter(code=>countries[code])
  const [code,setCode]=useState(codes[0])
  const [data,setData]=useState<CountryCard[]>(),[failed,setFailed]=useState(false)
  useEffect(()=>{
    const abort=new AbortController()
    setData(undefined);setFailed(false);setCode(codes[0])
    fetch('/api/countries?codes='+codes.join(','),{signal:abort.signal})
      .then(r=>r.ok?r.json():Promise.reject(Error('Unavailable')))
      .then(body=>setData((body as {countries:CountryCard[]}).countries))
      .catch(()=>{if(!abort.signal.aborted)setFailed(true)})
    return ()=>abort.abort()
  },[c.id])
  const card=data?.find(d=>d.code===code),taxdaq=code?taxdaqUrl(code):undefined
  const collected=Object.keys(card?.facts??{}).length>0
  if(!codes.length)return <p className="inner-note">No country data for this conflict.</p>
  return <section className="countries">
    {codes.length>1&&<div className="country-switch">{codes.map(k=><button key={k} aria-pressed={k===code} onClick={()=>setCode(k)}><img alt="" src={'/flags/'+k+'.svg'}/>{countries[k].name}</button>)}</div>}
    <h2>{countries[code].name}</h2>
    {failed?<p>Country data could not be loaded.</p>:!data?<p>Loading country data…</p>:!collected?<p>Country data has not been collected yet.</p>:<CountryFacts code={code} facts={card!.facts}/>}
    {code==='ps'&&<p className="model-note">UNHCR figures exclude refugees registered with UNRWA.</p>}
    {taxdaq&&<p><External className="link" url={taxdaq}>Public finances on TaxDAQ</External></p>}
  </section>
}
