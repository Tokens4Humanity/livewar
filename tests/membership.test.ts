import {it,expect} from 'vitest'
import {blocById,membersOf,blocChanges,type Bloc} from '../shared/blocs'
import {review,settle,applyChanges,applyUpdates,type BlocUpdates,type Finding} from '../shared/membership'
import {namedIn,checkBlocs,scheduleBlocs,parseStatements} from '../worker/blocs/check'
import {DAY} from '../shared/types'
import worker from '../worker/index'
import {fixture} from './fixture'

const brics=blocById.get('brics')!
const page=(...codes:string[])=>({named:codes})
const bricsNow=membersOf(brics,2027)
const summary=(findings:Finding[])=>findings.map(f=>[f.change,f.code,f.year,f.sources.map(s=>s.name).join('+')].join(' '))
it('finds country names on an official page without mixing up similar names',()=>{
  expect(namedIn('<li>Nigeria</li><li>Equatorial Guinea</li><li>Guinea-Bissau</li>').sort()).toEqual(['gq','gw','ng'])
  expect(namedIn('<p>Niger, Guinea &amp; the Democratic Republic of the Congo</p>').sort()).toEqual(['cd','gn','ne'])
  expect(namedIn('Republic of the Congo and South Sudan').sort()).toEqual(['cg','ss'])
  expect(namedIn('C&ocirc;te d&rsquo;Ivoire, T&uuml;rkiye, Kyrgyz Republic').sort()).toEqual(['ci','kg','tr'])
  expect(namedIn('<script>var x="Brazil"</script><p>Dominican Republic</p>')).toEqual(['do'])
})
it('publishes a change only when the official page and Wikidata agree',()=>{
  const statements=[...bricsNow.map(code=>({code})),{code:'sa',from:2027}]
  // Both sources: a published candidate. Only Wikidata: pending.
  expect(summary(review(brics,brics.members,statements,page(...bricsNow,'sa'),2027))).toEqual(['joined sa 2027 Government of India+Wikidata'])
  expect(summary(review(brics,brics.members,statements,page(...bricsNow),2027))).toEqual(['joined sa 2027 Wikidata'])
  expect(summary(review(brics,brics.members,statements,null,2027))).toEqual(['joined sa 2027 Wikidata'])
  // The official page alone never adds a member: it also names partners.
  expect(review(brics,brics.members,bricsNow.map(code=>({code})),page(...bricsNow,'sa','by'),2027)).toEqual([])
  // A departure needs an end date on Wikidata and a full list without the member.
  const left=[...bricsNow.filter(c=>c!=='ir').map(code=>({code})),{code:'ir',from:2024,to:2027}]
  expect(summary(review(brics,brics.members,left,page(...bricsNow.filter(c=>c!=='ir')),2027))).toEqual(['left ir 2027 Government of India+Wikidata'])
  expect(summary(review(brics,brics.members,left,page(...bricsNow),2027))).toEqual(['left ir 2027 Wikidata'])
  // A page naming few members is not a full list, so it is no evidence of leaving.
  expect(summary(review(brics,brics.members,left,page('br','ru'),2027))).toEqual(['left ir 2027 Wikidata'])
  // A member missing from Wikidata is not a departure; a full page without it is pending.
  expect(review(brics,brics.members,bricsNow.filter(c=>c!=='ir').map(code=>({code})),page(...bricsNow),2027)).toEqual([])
  expect(summary(review(brics,brics.members,bricsNow.map(code=>({code})),page(...bricsNow.filter(c=>c!=='ir')),2027))).toEqual(['left ir 2027 Government of India'])
})
it('waits a day of agreement before publishing and never takes a published change back',()=>{
  const both:Finding={code:'sa',change:'joined',year:2027,sources:[brics.source,{name:'Wikidata',url:'https://www.wikidata.org/wiki/Q243630'}]}
  const one:Finding={...both,sources:both.sources.slice(1)}
  expect(settle(both,undefined,1000)).toEqual({status:'pending',agreed:1000})
  expect(settle(both,{status:'pending',agreed:1000},1000+DAY-1)).toEqual({status:'pending',agreed:1000})
  expect(settle(both,{status:'pending',agreed:1000},1000+DAY)).toEqual({status:'published',agreed:1000})
  // Agreement that breaks starts over.
  expect(settle(one,{status:'pending',agreed:1000},1000+DAY)).toEqual({status:'pending',agreed:null})
  expect(settle(one,{status:'published',agreed:1000},5*DAY)).toEqual({status:'published',agreed:1000})
})
it('keeps every change in the history, so any year can be queried',()=>{
  const members=applyChanges(brics.members,[
    {code:'sa',change:'joined',year:2027,status:'published'},
    {code:'by',change:'joined',year:2027,status:'pending'},
    {code:'ir',change:'left',year:2028,status:'published'},
    {code:'ir',change:'joined',year:2030,status:'published'}
  ])
  const after={...brics,members} as Bloc
  expect(membersOf(after,2026)).not.toContain('sa')
  expect(membersOf(after,2027)).toContain('sa')
  expect(membersOf(after,2027)).not.toContain('by')
  expect(membersOf(after,2029)).not.toContain('ir')
  expect(membersOf(after,2031)).toContain('ir')
  expect(members.filter(m=>m.code==='ir')).toEqual([{code:'ir',from:2024,to:2028},{code:'ir',from:2030}])
  expect(blocChanges(after).find(c=>c.year===2027)).toEqual({year:2027,joined:['sa'],left:[]})
  // The lists as written are untouched.
  expect(membersOf(brics,2031)).toContain('ir')
})
it('applies published changes to every view once, from the lists as written',()=>{
  const updates:BlocUpdates={checks:[{bloc:'brics',checked:Date.parse('2027-01-05'),official:'read'}],
    changes:[{bloc:'brics',code:'sa',change:'joined',year:2027,status:'published',sources:[],found:0}]}
  applyUpdates(updates);applyUpdates(updates)
  expect(brics.members.filter(m=>m.code==='sa')).toEqual([{code:'sa',from:2027}])
  expect(brics.checked).toBe('2027-01-05')
  applyUpdates({checks:[],changes:[]})
  expect(brics.members.some(m=>m.code==='sa')).toBe(false)
  expect(brics.checked).toBe('2026-12-29')
})
it('reads Wikidata statements with their years',()=>{
  const term=(value:string)=>({value})
  const rows=parseStatements({results:{bindings:[
    {org:term('http://www.wikidata.org/entity/Q123759'),code:term('VE'),start:term('1948-04-30T00:00:00Z'),end:term('2017-04-27T00:00:00Z')},
    {org:term('http://www.wikidata.org/entity/Q243630'),code:term('BR')},
    {org:term('http://www.wikidata.org/entity/Q243630'),code:term('ZZ')}
  ]}})
  expect(rows.get('Q123759')).toEqual([{code:'ve',from:1948,to:2017}])
  expect(rows.get('Q243630')).toEqual([{code:'br'}])
})

const sparql=(extra:{org:string;code:string;start?:string}[])=>Response.json({results:{bindings:[
  ...bricsNow.map(code=>({org:{value:'http://www.wikidata.org/entity/Q243630'},code:{value:code.toUpperCase()}})),
  ...extra.map(e=>({org:{value:'http://www.wikidata.org/entity/'+e.org},code:{value:e.code},...(e.start?{start:{value:e.start}}:{})}))
]}})
const html=(names:string[])=>new Response('<ul>'+names.map(n=>'<li>'+n+'</li>').join('')+'</ul>',{headers:{'content-type':'text/html; charset=utf-8'}})
const bricsNames=['Brazil','Russia','India','China','South Africa','Egypt','Ethiopia','Iran','United Arab Emirates','Indonesia']
it('checks every bloc daily and serves what it found',async()=>{
  const {env}=await fixture()
  const at=Date.parse('2027-03-01')
  const answer=(saudi:boolean)=>async(url:string)=>{
    if(url.includes('wikidata'))return sparql(saudi?[{org:'Q243630',code:'SA',start:'2027-02-01T00:00:00Z'}]:[])
    if(url===brics.source.url)return html([...bricsNames,'Saudi Arabia'])
    if(url.endsWith('.pdf'))return new Response('%PDF',{headers:{'content-type':'application/pdf'}})
    return new Response('Forbidden',{status:403})
  }
  await checkBlocs(env,at,answer(true))
  const read=async()=>(await (await worker.fetch(new Request('https://livewar.org/api/blocs'),env,{} as ExecutionContext)).json()) as BlocUpdates
  let body=await read()
  expect(body.checks).toHaveLength(16)
  expect(body.checks.find(c=>c.bloc==='brics')?.official).toBe('read')
  expect(body.checks.find(c=>c.bloc==='opec')?.official).toBe('unreadable')
  expect(body.changes.map(c=>[c.bloc,c.code,c.change,c.year,c.status])).toEqual([['brics','sa','joined',2027,'pending']])
  expect(body.changes[0].sources.map(s=>s.name)).toEqual(['Government of India','Wikidata'])
  // Still agreeing a day later: published, and kept when a source later drops it.
  await checkBlocs(env,at+DAY,answer(true))
  body=await read()
  expect(body.changes.map(c=>c.status)).toEqual(['published'])
  await checkBlocs(env,at+2*DAY,answer(false))
  body=await read()
  expect(body.changes.map(c=>[c.code,c.status,c.found])).toEqual([['sa','published',at]])
  const rows=await env.DB.prepare('SELECT count(*) n FROM bloc_changes').first<{n:number}>()
  expect(rows?.n).toBe(1)
})
it('hides a pending change no source reports any more, without deleting it',async()=>{
  const {env}=await fixture()
  const at=Date.parse('2027-03-01')
  const answer=(saudi:boolean)=>async(url:string)=>url.includes('wikidata')?sparql(saudi?[{org:'Q243630',code:'SA'}]:[]):new Response('',{status:503})
  await checkBlocs(env,at,answer(true))
  await checkBlocs(env,at+DAY,answer(false))
  const body=await (await worker.fetch(new Request('https://livewar.org/api/blocs'),env,{} as ExecutionContext)).json() as BlocUpdates
  expect(body.changes).toEqual([])
  expect((await env.DB.prepare('SELECT status FROM bloc_changes').first<{status:string}>())?.status).toBe('pending')
})
it('fails without Wikidata, so the queue retries, and runs once a day with live feeds',async()=>{
  const {env,jobs}=await fixture()
  await expect(checkBlocs(env,1000,async()=>new Response(null,{status:503}))).rejects.toThrow('Wikidata HTTP 503')
  await scheduleBlocs(env,DAY*10)
  expect(jobs).toEqual([])
  env.LIVE_FEEDS='true'
  await scheduleBlocs(env,DAY*10)
  await scheduleBlocs(env,DAY*10+3600000)
  await scheduleBlocs(env,DAY*11)
  expect(jobs).toEqual([{kind:'blocs'},{kind:'blocs'}])
})
