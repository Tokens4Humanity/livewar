import {it,expect} from 'vitest'
import {fixture} from './fixture'
import {byId,simulation} from '../shared/catalog'
import type {LiveState} from '../shared/types'
import {api} from '../worker/api/state'
import {makeCandidate} from '../worker/ingestion/extract'
import {storeCandidates} from '../worker/ingestion/record'
import {sourceIndex} from '../worker/ingestion/sources'
import {decodeGdelt} from '../worker/ingestion/structured'
import {rollup} from '../worker/intelligence/rollup'
import {weightedOutlook} from '../worker/intelligence/predictions'
import {measure} from '../worker/intelligence/escalation'
import {generateTraining} from '../data/simulated/strait'

it('retains the newest instance of a repeating bulletin even in reverse chronological order',()=>{
  const now=Date.parse('2026-12-28T13:00:00Z')
  const {records,articles}=generateTraining(now)
  const result=measure(simulation,records,articles,now)
  expect(result).toEqual(measure(simulation,records,articles.slice().reverse(),now))
  expect(result.coverage).toBe(3)
  expect(result.velocity).toBeGreaterThan(0)
  expect(result.rhetoric).not.toBeNull()
})

it('uses the latest publication revision for the escalation window',()=>{
  const now=Date.parse('2026-12-28T13:00:00Z')
  const {records,articles}=generateTraining(now)
  const rolling=articles.slice(0,20).map(a=>({...a,published:now-864000000,revised:a.published}))
  expect(measure(simulation,records,rolling,now)).toEqual(measure(simulation,records,articles.slice(0,20),now))
})

it('separates diplomatic breaks from talks and links each factor to matching coverage',()=>{
  const now=Date.parse('2026-12-28T13:00:00Z')
  const {records,articles}=generateTraining(now)
  const rows=['Cuba breaks diplomatic ties with US','Ceasefire talks collapse','Mediator opens talks over ceasefire',
    'Humanitarian aid convoy delayed','US airstrikes in Havana','US airstrikes in Havana','Officials reject a bid for talks'].map((title,i)=>({...articles[i],title,id:String(i)}))
  const result=weightedOutlook(simulation,measure(simulation,records,rows,now),records,rows,now)!
  expect(result.scenarios.reduce((n,r)=>n+r.probability,0)).toEqual(100)
  const scenarios=new Map(result.scenarios.map(s=>[s.title,s]))
  expect(scenarios.get('Diplomatic engagement')?.citations).toEqual(['2'])
  expect(scenarios.get('Humanitarian access changes')?.citations).toEqual(['3'])
  expect(scenarios.get('Continued fighting')?.citations).toHaveLength(1)
  expect(scenarios.get('Continued fighting')?.factors?.[0].value).toBe('1 of 6')
  const sparse=weightedOutlook(simulation,measure(simulation,records,rows,now),records,rows.slice(0,2),now)!
  expect(sparse.scenarios.flatMap(s=>s.citations)).toEqual([])
})

it('keeps GDELT events on the map but counts only the press report as fighting',async()=>{
  const now=Date.parse('2026-12-28T13:00:00Z')
  const f=await fixture(),gdelt=sourceIndex.get('gdelt')!,press=sourceIndex.get('aj')!
  // Every row names the same place, so the headline stays one and only the number of events grows.
  const rows=(from:number,to:number)=>Array.from({length:to-from},(_,i)=>{
    const cols:string[]=Array(61).fill('')
    Object.assign(cols,{1:'20261228',6:'GROUP '+(from+i),26:'190',28:'19',29:'4',51:'3',52:'Mogadishu, Banaadir, Somalia',53:'SO',56:'2.05',57:'45.32',60:'https://desk.example/'+(from+i)})
    return cols.join('\t')
  }).join('\n')
  const read=async()=>{
    await rollup(f.env,now,now)
    return await (await api.request('/conflicts/somalia',{},f.env)).json() as LiveState
  }
  await storeCandidates(f.env,gdelt,await decodeGdelt(gdelt,rows(0,1),now),now)
  const one=await read()
  await storeCandidates(f.env,gdelt,await decodeGdelt(gdelt,rows(1,12),now),now)
  const many=await read()
  expect(many.events.filter(e=>e.source===gdelt.name&&e.coordinates)).toHaveLength(12)
  expect(many.reading).toEqual(one.reading)
  const report=await makeCandidate(byId.get('somalia')!,press,{title:'Airstrike hits Mogadishu',url:'https://desk.example/strike',description:'',published:now},now)
  await storeCandidates(f.env,press,[report],now)
  expect((await read()).reading!.kinetic).toBeGreaterThan(many.reading!.kinetic!)
})
