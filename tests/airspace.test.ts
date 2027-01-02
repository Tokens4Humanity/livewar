import {afterEach,expect,it,vi} from 'vitest'
import {byId} from '../shared/catalog'
import {airspaceChange,airspaceReports} from '../shared/airspace'
import {currentAviation,parseBulletins,refreshAviation} from '../worker/aviation'
import {makeCandidate,relate} from '../worker/ingestion/extract'
import {sourceIndex} from '../worker/ingestion/sources'
import {storeCandidates} from '../worker/ingestion/record'
import {api} from '../worker/api/state'
import {DAY,type LiveState} from '../shared/types'
import {fixture} from './fixture'

const csv=[
  'Subject,CZIB number,Issue date,Valid until,Status,Revision,Affected Country',
  '"Airspace of Iran",CZIB-2026-04-R3,08/07/2026,31/01/2027,Active,"16/11/2026 – Extended,\nno other changes.",Iran',
  '"Airspace of Cuba",CZIB-2026-10,28/12/2026,04/01/2027,Active,,Cuba',
  'Airspace of Iran,OLD-2026,05/03/2026,01/12/2027,Withdrawn,,Iran'
].join('\r\n')
const now=Date.parse('2027-01-02T00:55:00Z')
const c=byId.get('iran-war')!
const source=sourceIndex.get('axios')!
const entry={title:'Iran closes airspace following US, Israeli air strikes',description:'',url:'https://example.org/news',published:now-10000}
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()})

it('reads EASA status, dates and links, skipping withdrawn, expired or stale notices',()=>{
  const notices=parseBulletins(csv)
  expect(notices).toHaveLength(2)
  const read=(checked:number,time=checked)=>currentAviation(JSON.stringify({notices,checked}),c.flags,time)
  expect(read(now)?.notices).toEqual([{title:'Airspace of Iran',number:'CZIB-2026-04-R3',country:'Iran',
    issued:Date.parse('2026-07-08'),revised:Date.parse('2026-11-16'),until:Date.parse('2027-01-31'),
    url:'https://www.easa.europa.eu/en/domains/air-operations/czibs/czib-2026-04-r3'}])
  expect(read(now,now+31*60000)).toBeUndefined()
  expect(read(Date.parse('2027-02-01'))).toBeUndefined()
  expect(()=>parseBulletins('<html>Bad gateway</html>')).toThrow()
  expect(()=>parseBulletins(csv.replace('31/01/2027','32/01/2027'))).toThrow()
})
it('publishes the bulletin and source article independently of incidents, alerts and the score',async()=>{
  vi.useFakeTimers({now})
  const {env,count}=await fixture()
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(csv)))
  await refreshAviation(env,now)
  expect(fetch).not.toHaveBeenCalled()
  env.LIVE_FEEDS='true'
  await refreshAviation(env,now)
  await refreshAviation(env,now-300000)
  const candidate=await makeCandidate(c,source,entry,now)
  expect(candidate.event).toBeUndefined()
  const before=count('events')
  await storeCandidates(env,source,[candidate],now)
  const state=await (await api.request('/conflicts/iran-war',{},env)).json() as LiveState
  expect(state.aviation?.checked).toBe(now)
  expect(state.aviation?.notices).toHaveLength(1)
  expect(airspaceReports(c,state.articles,now)[0].action).toBe('Closure')
  expect(count('events')).toBe(before)
  expect(count('deliveries')).toBe(0)
  expect(state.reading).toBeUndefined()
})
it('retains the newest report per country, including a reopening without war keywords',async()=>{
  const latest={...entry,title:'Iran reopens its airspace',url:'https://example.org/new',published:now-3000}
  expect(relate(source,latest).map(c=>c.id)).toEqual(['iran-war'])
  const rows=await Promise.all([latest,entry].map(e=>makeCandidate(c,source,e,now)))
  const articles=rows.map(r=>r.article)
  expect(airspaceReports(c,articles,now).map(r=>r.action)).toEqual(['Reopening'])
  expect(airspaceReports(c,articles,now+DAY)).toEqual([])
  expect(airspaceReports(c,articles,now-5000).map(r=>r.action)).toEqual(['Closure'])
})
it('matches a reopening that names only the other party without routing unrelated closures globally',()=>{
  const second=sourceIndex.get('jpost')!
  const ids=(title:string)=>relate(second,{...entry,title}).map(item=>item.id)
  expect(ids('Israel closes airspace following strikes on Iran')).toEqual(['iran-war'])
  expect(ids('Israel reopens its airspace to civilian flights')).toContain('iran-war')
  expect(ids('Israel reopens its airspace following Gaza ceasefire')).toEqual(['gaza'])
  expect(relate(source,{...entry,title:'United States closes its airspace'})).toEqual([])
})
it.each(['Iran may close its airspace','Iran closes airspace to US flights','Iran closes part of its airspace',
  'Iran closed its airspace last year','Iran reopens airspace for US flights','Iran closes its airspace to commercial flights from Germany',
  'Iran closes airspace over one province','Iran closes airport','Iran airspace to close tomorrow',
  'Iran closes airspace?','Iran has not closed airspace','Airlines avoid Iran','No planes seen over Iran'])('does not infer a national closure from %s',title=>{
  expect(airspaceChange(title)).toBeUndefined()
})
