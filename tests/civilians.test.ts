import {readFileSync} from 'node:fs'
import {it,expect} from 'vitest'
import {byId,monitored} from '../shared/catalog'
import {DAY,type HistoryPack,type WarEvent} from '../shared/types'
import {ofType,violenceOf} from '../shared/violence'
import {latestByDay} from '../shared/daily'
import {renderPage} from '../shared/pages'
import {route} from '../shared/routes'
import {decode,mapEvents} from '../src/simulation/engine'
import {store} from '../src/app/store'
import {droneEvent} from '../src/simulation/eventReplay'
import {baseline} from '../worker/intelligence/escalation'

// Expected values were read from the UCDP GED 26.1 and Candidate 2026 rows by
// record ID and worked out by hand, not copied from the generated pack.
const haiti=byId.get('haiti')!
const pack=(id:string)=>JSON.parse(readFileSync('public/history/'+id+'.json','utf8')) as HistoryPack
const events=decode(haiti,pack('haiti'))
const record=(id:number)=>events.find(e=>e.id==='ucdp-'+id)!

it('keeps the 179 fighting records and adds 205 attacks on civilians',()=>{
  expect(events.filter(e=>violenceOf(e)==='fighting')).toHaveLength(179)
  expect(events.filter(e=>violenceOf(e)==='attacks')).toHaveLength(205)
  expect(new Set(events.map(e=>e.id)).size).toBe(events.length)
  expect(events.every((e,i)=>!i||events[i-1].timestamp<=e.timestamp)).toBe(true)
  // A government operation that UCDP files as state-based conflict stays fighting.
  expect(record(653616)).toMatchObject({event_type:'clash',actor:'Haiti · Viv Ansanm',timestamp:Date.parse('2026-11-30')})
})
it('names the attacker that UCDP names, and never lists civilians as a party',()=>{
  // 11–12 September 2025, 18.7586 N 72.4552 W, exact location: a quarter-degree cell.
  expect(record(597955)).toMatchObject({title:'Attack on civilians · Ouest department',actor:'Viv Ansanm',
    timestamp:Date.parse('2025-09-11'),end:Date.parse('2025-09-12'),precision:'range',coordinates:[-72.5,18.75],precisionKm:25,status:'dataset'})
  // A state is not its people. Keep "Government of" when it is the attacker.
  expect(record(601050)).toMatchObject({actor:'Government of Haiti',timestamp:Date.parse('2025-05-03'),coordinates:[-72.25,18.5]})
  // UCDP codes the attacker as XXX41, meaning it could not name the group.
  expect(record(653614)).toMatchObject({actor:'Attribution pending',timestamp:Date.parse('2026-11-25'),status:'candidate'})
  expect(events.some(e=>/civilian/i.test(e.actor))).toBe(false)
})
it('takes the type from the record, not from a headline, and shows no weapon model or drone clip for it',()=>{
  const c={...haiti,attacks:1,history:undefined}
  // Headline category 3 is a drone. The last value is the UCDP type.
  const row=[2,-72.25,18.5,0,3,1,25,7,2,1,0] as const
  const [e]=decode(c,{names:['Ouest department','Group','Agency'],rows:[],attacks:[[...row,3]]})
  expect(e).toMatchObject({event_type:'civilian_attack',unit_type:null,title:'Attack on civilians · Ouest department'})
  expect(droneEvent(e)).toBe(false)
})
it('refuses a pack that lost its attacks instead of dropping them in silence',()=>{
  const {attacks,...older}=pack('haiti')
  expect(attacks).toHaveLength(205)
  expect(()=>decode(haiti,older)).toThrow('Missing attacks on civilians')
})

const sample=(id:string,day:number,type:'clash'|'civilian_attack',at:[number,number]=[-72.25,18.5]):WarEvent=>({
  id,conflictId:'haiti',timestamp:Date.parse('2026-06-01')+day*DAY,event_type:type,unit_type:null,actor:'Group',title:id,
  coordinates:at,precisionKm:25,precision:'day',source_urls:[],source:'UCDP',confidence:null,status:'candidate'})
const mixed=[sample('ucdp-1',0,'clash'),sample('ucdp-2',0,'civilian_attack'),sample('ucdp-3',1,'civilian_attack'),
  sample('ucdp-4',1,'civilian_attack'),sample('ucdp-5',2,'clash'),sample('milestone-6',2,'clash'),sample('news-7',3,'clash')]

it('marks one place twice when it saw both fighting and attacks on civilians',()=>{
  const points=mapEvents(haiti,mixed.slice(0,5),mixed[4].timestamp)
  expect(points.map(p=>[violenceOf(p),p.weight]).sort()).toEqual([['attacks',3],['fighting',2]])
})
it('keeps the last records of both types on the live map after newer news arrives',()=>{
  // News came 40 days after the last UCDP record. The live map reaches back 30 days.
  const later=[...mixed.slice(0,5),sample('news-8',42,'clash',[-72.5,18.25])]
  const time=later[5].timestamp
  const seen=()=>mapEvents(haiti,later,time).map(p=>violenceOf(p)??'news').sort()
  expect(seen()).toEqual(['attacks','fighting','news'])
  // Replay shows only the 30 days before its own date.
  store().set({replay:true})
  expect(seen()).toEqual(['news'])
  store().set({replay:false})
})
it('shows either type alone and leaves out reports that carry no type',()=>{
  expect(ofType(mixed,null)).toBe(mixed)
  expect(ofType(mixed,'attacks').map(e=>e.id)).toEqual(['ucdp-2','ucdp-3','ucdp-4'])
  expect(ofType(mixed,'fighting').map(e=>e.id)).toEqual(['ucdp-1','ucdp-5'])
})
it('keeps an attack in the daily overview on a day that also saw fighting',()=>{
  const days=latestByDay(mixed,mixed.length,24,e=>violenceOf(e)==='attacks')
  expect(days.rows.map(e=>e.id)).toEqual(['news-7','ucdp-5','ucdp-4','ucdp-2','ucdp-1'])
  expect(days.more).toBe(false)
  const page=latestByDay(mixed,mixed.length,2,e=>violenceOf(e)==='attacks')
  expect(page).toEqual({rows:days.rows.slice(0,2),more:true})
})

it('leaves attacks on civilians out of the escalation index',()=>{
  // Fighting only: 22 records start in the last 60 days of the data.
  expect(haiti.trend.reduce((a,b)=>a+b)).toBe(22)
  // 3, 9, 0, 13, 50 and 142 deaths in fighting. By hand: 4.963, 3.932, 2.639, 0, 2.303 and 1.386 for
  // log(1 + deaths) from the newest, weighted 1, 1/2, 1/4 and so on, average 3.950. 55 x 3.950 / 4.435.
  expect(baseline(haiti).score).toBe(49)
})
it('adds the attacks to Haiti alone',()=>{
  for(const c of monitored.filter(c=>c.id!=='haiti'&&!c.emerging)){
    expect(pack(c.id).attacks,c.id).toBeUndefined()
    expect(c.attacks,c.id).toBeUndefined()
  }
  expect(haiti.attacks).toBe(205)
  const html=renderPage('<div id="root"></div>',route(haiti))
  expect(html).toContain('384 records')
  expect(html).toContain('205 attacks on civilians')
})
