import {it,expect} from 'vitest'
import {fixture} from './fixture'
import {byId,monitored,simulation} from '../shared/catalog'
import {DAY,type Conflict,type LiveState,type NewsArticle} from '../shared/types'
import {api} from '../worker/api/state'
import {rollup} from '../worker/intelligence/rollup'
import {baseline,level,measure} from '../worker/intelligence/escalation'
import {weightedOutlook} from '../worker/intelligence/predictions'

// Deaths in fighting for each calendar month of the archive, oldest first. This one ends on 30 November.
const archive=(...deaths:number[]):Conflict=>({...byId.get('gaza')!,deaths})
const steady=(n:number)=>archive(n,n,n,n,n,n)
const name=(c:Conflict)=>level(baseline(c).score).name

it('puts a steady rate of deaths on the level a reader can look up',()=>{
  // UCDP calls 1,000 deaths a year a war. That is 83.3 a month, and High begins there.
  expect(name(steady(75))).toBe('Elevated')
  expect(name(steady(84))).toBe('High')
  // Elevated begins near 10 a month and Critical near 630, as the methods page says.
  expect([9,11,600,650].map(n=>name(steady(n)))).toEqual(['Low','Elevated','High','Critical'])
})
it('stays between 0 and 100 without deaths, without an archive and in the largest war',()=>{
  expect(baseline(steady(0)).score).toBe(0)
  expect(baseline(archive()).score).toBe(0)
  expect(baseline(simulation).score).toBe(0)
  expect(baseline(byId.get('cuba')!)).toMatchObject({score:0,velocity:null})
  expect(baseline(steady(50000)).score).toBe(100)
})
it('does not dilute a conflict that began a month or two ago',()=>{
  expect(baseline(archive(400)).score).toBe(baseline(steady(400)).score)
  expect(baseline(archive(400,400)).score).toBe(baseline(steady(400)).score)
})
it('gives the first days of a war the weight of those days, not of a whole month',()=>{
  const since=(start:string,...deaths:number[])=>baseline({...archive(...deaths),start}).score
  const month=since('2026-11-01T00:00:00Z',1218)
  // One day of October, with some deaths or none on record, must not halve what November says.
  for(const first of [0,20])expect(month-since('2026-10-31T00:00:00Z',first,1218)).toBeLessThanOrEqual(2)
  // The longer the quiet first part lasted, the more it counts.
  expect(since('2026-10-16T00:00:00Z',0,1218)).toBeLessThan(since('2026-10-31T00:00:00Z',0,1218))
  expect(since('2026-10-16T00:00:00Z',0,1218)).toBeGreaterThan(since('2026-10-01T00:00:00Z',0,1218))
})
it('adds nothing for a rise by itself',()=>{
  expect(baseline(archive(50,50,50,50,50,200)).score).toBeLessThan(baseline(steady(200)).score)
  expect(baseline(archive(50,50,50,50,50,200)).score).toBeGreaterThan(baseline(steady(50)).score)
})
it('lets a short war fade, and keeps one with 300 deaths a month above Low after a month without records',()=>{
  expect(name(archive(0,0,0,0,0,1218))).toBe('Elevated')
  expect(name(archive(0,0,1218,2,0,0))).toBe('Low')
  expect(name(archive(300,300,300,300,300,0))).toBe('Elevated')
})
it('reads deaths in fighting from the committed archive',()=>{
  // Added up from the UCDP rows with a separate Python script, June to November 2026.
  // UCDP dates Ukraine's monthly totals to the 1st, so October must hold its own 5,640.
  expect(byId.get('haiti')!.deaths).toEqual([3,9,0,13,50,142])
  expect(byId.get('burkina-faso')!.deaths).toEqual([270,172,117,24,29,126])
  expect(byId.get('ukraine')!.deaths).toEqual([4891,5044,5705,6232,6236,4734])
  for(const c of monitored.filter(c=>!c.emerging))expect(c.deaths,c.id).toHaveLength(6)
})
// Reports of one perspective, an hour apart, the newest an hour old.
const reports=(n:number,now:number)=>Array.from({length:n},(_,i):NewsArticle=>({id:'r'+i,conflictId:'gaza',title:'Report number '+i,
  url:'https://desk.example/'+i,source:'Desk',perspective:'Press',language:'en',published:now-(i+1)*3600000,fetched:now,rhetoric:40}))
it('carries the archive into the live score, less as news grows and as the archive ages',()=>{
  // How much of the distance between two archives, 6 and 600 deaths a month, is left in the live score.
  const far=baseline(steady(600)).score-baseline(steady(6)).score
  const share=(n:number,date:string)=>{
    const now=Date.parse(date),[deadly,quiet]=[600,6].map(d=>measure(steady(d),[],reports(n,now),now).score)
    return (deadly-quiet)/far
  }
  const day='2026-12-20T12:00:00Z'
  // The notes say more than half with little news and about a quarter with full coverage.
  expect(share(1,day)).toBeGreaterThan(.55)
  expect(share(12,day)).toBeGreaterThan(.2)
  expect(share(12,day)).toBeLessThan(.4)
  expect(share(5,day)).toBeGreaterThan(share(12,day))
  expect(share(5,day)).toBeLessThan(share(1,day))
  expect(share(1,'2027-03-20T12:00:00Z')).toBeLessThan(share(1,day)/2)
})
it('keeps deaths on record out of the readings that describe the news',()=>{
  const now=Date.parse('2026-12-20T12:00:00Z'),[deadly,quiet]=[600,6].map(d=>measure(steady(d),[],reports(5,now),now))
  expect(deadly.velocity).toBe(quiet.velocity)
  expect(deadly.kinetic).toBe(quiet.kinetic)
  expect([deadly.archive,quiet.archive]).toEqual([600,6].map(d=>baseline(steady(d)).score))
  // Without news the page has only the archive to show.
  expect(measure(steady(600),[],[],now)).toMatchObject({velocity:null,kinetic:null,rhetoric:null,archive:baseline(steady(600)).score})
  // A conflict without an archive has none to show.
  expect(measure(byId.get('cuba')!,[],[],now).archive).toBeNull()
})
it('says in the outlook that there is no recent activity to score',()=>{
  // Headlines from almost seven days ago still feed the outlook, and the reading no longer counts them.
  const now=Date.parse('2026-12-20T12:00:00Z'),old=reports(3,now-6.5*DAY),reading=measure(steady(600),[],old,now)
  const lull=weightedOutlook(steady(600),reading,[],old,now)!.scenarios.find(s=>s.title==='Temporary lull')!
  expect(lull.factors![0]).toEqual({name:'Kinetic activity',value:'Unavailable'})
  expect(lull.reason).toBe('0 of 3 headlines mention talks or a truce.')
})
it('gives a reader without news the archive score and its date',async()=>{
  const f=await fixture(),now=Date.parse('2026-12-31T12:00:00Z')
  await rollup(f.env,now,now)
  const {reading}=await (await api.request('/conflicts/gaza',{},f.env)).json() as LiveState
  // 126, 175, 102, 130, 147 and 156 deaths a month, and High begins at 83.
  expect(level(reading!.score).name).toBe('High')
  expect(reading).toEqual(baseline(byId.get('gaza')!))
  expect(new Date(reading!.asOf).toISOString().slice(0,10)).toBe('2026-11-30')
  expect(now-reading!.asOf).toBeGreaterThan(30*DAY)
})
