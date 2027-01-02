import {describe,expect,it} from 'vitest'
import {byId} from '../shared/catalog'
import {regionalAt,regionalSymbol} from '../shared/regional'
import {DAY,type WarEvent} from '../shared/types'
import {mapEvents} from '../src/simulation/engine'
import {makeCandidate,relate} from '../worker/ingestion/extract'
import {sourceIndex} from '../worker/ingestion/sources'

const c=byId.get('iran-war')!
const now=Date.parse('2027-01-02T00:55:00Z')
const strike:WarEvent={id:'strike',conflictId:c.id,title:'Airstrikes on Tehran',actor:'Attribution pending',
  timestamp:now-600000,place:'Tehran',coordinates:[51.5,35.75],precision:'minute',confidence:.82,precisionKm:25,
  source:'City desk',source_urls:['https://example.org/city'],event_type:'airstrike',unit_type:'strike',status:'reported'}
const later:WarEvent={...strike,title:'Explosions heard in Tehran',id:'other',timestamp:now-5000,source:'Wire',
  source_urls:['https://example.org/wire'],event_type:'clash',unit_type:null}
const country:WarEvent={...strike,title:'US struck Iran in missile, aerial and drone attack',id:'region',
  event_type:'drone',unit_type:'drone',
  place:undefined,coordinates:null,confidence:null,precisionKm:null}

describe('same-place reports',()=>{
  it('keeps the recent model, evidence and status together without duplicating impacts',()=>{
    const points=mapEvents(c,[strike,later,country].sort((a,b)=>a.timestamp-b.timestamp),now)
    expect(points).toEqual([{...strike,weight:2}])
    expect(strike.weight).toBeUndefined()
    expect(mapEvents(c,[strike,later],strike.timestamp-1)).toEqual([])
  })
  it('respects newer denials, ceasefires, explicit models and the recency limit',()=>{
    for(const lead of [{...later,status:'disputed' as const},{...later,event_type:'ceasefire' as const},
      {...later,event_type:'drone' as const,unit_type:'drone' as const}])
      expect(mapEvents(c,[strike,lead],now)[0].id).toBe(lead.id)
    expect(mapEvents(c,[{...strike,timestamp:now-DAY},later],now)[0].id).toBe(later.id)
    expect(mapEvents(c,[{...strike,title:'Possible airstrikes on Tehran'},later],now)[0].id).toBe(later.id)
    for(const breakInCoverage of [{...later,status:'disputed' as const},{...later,event_type:'ceasefire' as const}]){
      const step={...breakInCoverage,id:'intervening',timestamp:now-60000}
      expect(mapEvents(c,[strike,step,later],now)[0]).toEqual({...later,weight:3})
    }
  })
})

describe('regional symbols',()=>{
  it('binds a country-only drone report to its own report, never a city or a path',()=>{
    const mark=regionalSymbol(c,country)!
    expect(mark.model).toBe('drone')
    expect(mark.event).toBe(country)
    expect(mark.event.coordinates).toBeNull()
    expect(mark.event.path).toBeUndefined()
    expect(mapEvents(c,[country],now)).toHaveLength(0)
    expect(regionalAt([mark],country.timestamp-1)).toBeUndefined()
    expect(regionalAt([mark],country.timestamp)).toBe(mark)
    expect(regionalAt([mark],country.timestamp+6*3600000)).toBeUndefined()
    expect(regionalSymbol(c,strike)).toBeUndefined()
    expect(regionalSymbol(c,{...country,status:'disputed'})).toBeUndefined()
  })
  it.each(['Airstrikes on Iran','US launches airstrikes on Iran','US may launch drone strikes on Iran',
    'US denies drone attacks on Iran','Drone strikes on Iran?','Drone strikes on Iran’s allies','No drone attacks on Iran',
    'Drone attacks on Iranian forces in Syria','Iran hit Israel with drones','Iran fires drones at US bases',
    'US hit Iran with missiles','US struck Iran in a missile attack','Iran starts drone production',
    'Iran closes its airspace after a drone attack','US may launch airstrikes on Iran','Plans for airstrikes on Iran','US denies airstrikes on Iran',
    'No airstrikes on Iran','Airstrikes on Iran?','Airstrikes on Iran’s allies','Airstrikes on Iranian forces in Syria',
    'Iran launches missile strikes on Israel','Iran launches drone strikes on US bases','Iran closes airspace',
    'After airstrikes on Iran, talks begin','Would airstrikes on Iran work?'])('keeps ambiguous or outbound news off the map: %s',title=>{
    expect(regionalSymbol(c,{...country,title})).toBeUndefined()
  })
  it.each([['Trump says US struck Iran in missile, aerial and drone attack','drone'],
    ['US struck Iran in a missile, aerial, and drone attack','drone'],['US struck Iran with drones','drone'],
    ['Israel launches missile strikes against Iran','missile'],
    ['Drone attacks hit Iran','drone']])('uses the stated attack type for %s',async(title,model)=>{
    const source=sourceIndex.get('axios')!
    const entry={title,url:'https://example.org/test',description:'',published:now}
    const row=await makeCandidate(c,source,entry,now)
    expect(regionalSymbol(c,row.event!)?.model).toBe(model)
  })
  it('recognises the first wire wording without inventing a weapon or city',async()=>{
    const source=sourceIndex.get('axios')!
    for(const title of ['U.S. and Israel launch major strikes against Iran','US launches fresh strikes against Iran']){
      const entry={title,url:'https://example.org/test',description:'',published:now}
      expect(relate(source,entry).map(c=>c.id)).toEqual([c.id])
      const {event}=await makeCandidate(c,source,entry,now)
      expect(event).toMatchObject({status:'reported',coordinates:null,unit_type:null})
      expect(event?.actor).toContain('United States')
    }
  })
})
