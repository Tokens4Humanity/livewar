import {it,expect} from 'vitest'
import {fixture} from './fixture'
import {byId,monitored,simulation} from '../shared/catalog'
import {DAY,type Conflict,type LiveState} from '../shared/types'
import {api} from '../worker/api/state'
import {rollup} from '../worker/intelligence/rollup'
import {baseline,level} from '../worker/intelligence/escalation'

// Deaths in fighting for each 30-day month of the archive, oldest first.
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
it('adds nothing for a rise by itself',()=>{
  expect(baseline(archive(50,50,50,50,50,200)).score).toBeLessThan(baseline(steady(200)).score)
  expect(baseline(archive(50,50,50,50,50,200)).score).toBeGreaterThan(baseline(steady(50)).score)
})
it('lets a short war fade, and does not drop a long one to Low for one month without records',()=>{
  expect(name(archive(0,0,0,0,0,1218))).toBe('Elevated')
  expect(name(archive(0,0,1218,2,0,0))).toBe('Low')
  expect(name(archive(300,300,300,300,300,0))).toBe('Elevated')
})
it('reads deaths in fighting from the committed archive',()=>{
  // Added up from the UCDP rows with a separate Python script, 4 June to 30 November 2026.
  expect(byId.get('haiti')!.deaths).toEqual([0,9,0,13,50,142])
  expect(byId.get('burkina-faso')!.deaths).toEqual([269,167,116,24,29,126])
  expect(byId.get('ukraine')!.deaths).toEqual([4937,5835,6373,6165,582,4734])
  for(const c of monitored.filter(c=>!c.emerging))expect(c.deaths,c.id).toHaveLength(6)
})
it('gives a reader without news the archive score and its date',async()=>{
  const f=await fixture(),now=Date.parse('2026-12-31T12:00:00Z')
  await rollup(f.env,now,now)
  const {reading}=await (await api.request('/conflicts/gaza',{},f.env)).json() as LiveState
  // 125, 196, 82, 123, 146 and 156 deaths a month: above 83 in five of six.
  expect(level(reading!.score).name).toBe('High')
  expect(reading).toEqual(baseline(byId.get('gaza')!))
  expect(new Date(reading!.asOf).toISOString().slice(0,10)).toBe('2026-11-30')
  expect(now-reading!.asOf).toBeGreaterThan(30*DAY)
})
