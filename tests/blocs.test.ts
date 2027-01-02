import {parseEnergy} from '../worker/countries/parse'
import {it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {monitored} from '../shared/catalog'
import {blocs,blocById,membersOf,blocsOf,partyTo,statesIn,parseBlocs,pickBloc,parseCard,blocChanges,shareOf,membersIn,foundedIn,type WorldFact} from '../shared/blocs'
import {parseWorldBank} from '../worker/countries/parse'
import {refreshCountries} from '../worker/countries/refresh'
import worker from '../worker/index'
import {fixture} from './fixture'

const count=(id:string)=>membersOf(blocById.get(id)!).length
it('lists current members and keeps those who left',()=>{
  expect(count('nato')).toBe(32)
  expect(count('eu')).toBe(27)
  expect(count('au')).toBe(55)
  expect(count('arab-league')).toBe(22)
  expect(count('oas')).toBe(34)
  expect(count('opec')).toBe(11)
  expect(count('ecowas')).toBe(12)
  expect(membersOf(blocById.get('opec')!)).not.toContain('ae')
  expect(membersOf(blocById.get('opec')!,2025)).toContain('ae')
  expect(membersOf(blocById.get('eu')!,2015)).toContain('gb')
  expect(membersOf(blocById.get('eu')!)).not.toContain('gb')
  expect(membersOf(blocById.get('nato')!,2022)).not.toContain('fi')
  expect(membersOf(blocById.get('ecowas')!,2020)).toEqual(expect.arrayContaining(['ml','bf','ne']))
})
it('sources every bloc and repeats no member',()=>{
  for(const b of blocs){
    expect(b.source.url,b.id).toMatch(/^https:\/\//)
    expect(b.source.url,b.id).not.toContain('wikipedia.org')
    expect(b.checked,b.id).toBe('2026-12-29')
    const codes=b.members.map(m=>m.code)
    expect(new Set(codes).size,b.id).toBe(codes.length)
  }
})
it('finds the blocs of a country and the direct parties to a conflict',()=>{
  expect(blocsOf('in').map(b=>b.id)).toEqual(expect.arrayContaining(['brics','sco','g20','quad']))
  const chosen=['nato','brics'].map(id=>blocById.get(id)!)
  const conflict=(id:string)=>monitored.find(c=>c.id===id)!.parties
  expect(partyTo(conflict('ukraine'),chosen)).toEqual([{bloc:'brics',codes:['ru']}])
  expect(partyTo(conflict('yemen'),chosen)).toEqual([])
})
it('takes parties from the conflict panel, not from its flags',()=>{
  const chosen=['sco','arab-league'].map(id=>blocById.get(id)!)
  const conflict=(id:string)=>monitored.find(c=>c.id===id)!
  // Kashmir shows the Pakistani flag, but its parties are India and Kashmir insurgents.
  expect(conflict('kashmir').flags).toContain('pk')
  expect(partyTo(conflict('kashmir').parties,chosen)).toEqual([{bloc:'sco',codes:['in']}])
  // Israel–Hezbollah shows the Lebanese flag, but Lebanon is not a party.
  expect(conflict('lebanon').flags).toContain('lb')
  expect(partyTo(conflict('lebanon').parties,chosen)).toEqual([])
  // Every state party resolves to a country listed in the conflict's own flags.
  for(const c of monitored)for(const code of statesIn(c.parties))expect(c.flags,c.id).toContain(code)
})
it('holds at most two blocs and reads them from the address',()=>{
  expect(parseBlocs('?blocs=nato,brics,eu')).toEqual(['nato','brics'])
  expect(parseBlocs('?blocs=nope,eu,eu')).toEqual(['eu'])
  expect(parseBlocs('')).toEqual([])
  expect(pickBloc(['nato'],'brics')).toEqual(['nato','brics'])
  expect(pickBloc(['nato','brics'],'eu')).toEqual(['brics','eu'])
  expect(pickBloc(['nato','brics'],'nato')).toEqual(['brics'])
})
it('has a map shape for every current member',()=>{
  const map=JSON.parse(readFileSync('public/maps/countries.geojson','utf8'))
  const shapes=new Set(map.features.map((f:{properties:{code:string}})=>f.properties.code))
  for(const b of blocs)for(const code of membersOf(b))expect(shapes.has(code),code).toBe(true)
})

it('opens a bloc card only for a known bloc',()=>{
  expect(parseCard('?blocs=brics&card=brics')).toBe('brics')
  expect(parseCard('?card=unknown')).toBeNull()
  expect(parseCard('')).toBeNull()
})
it('lists membership changes by year, with departures, from the membership list',()=>{
  const brics=blocChanges(blocById.get('brics')!)
  expect(brics[0]).toEqual({year:2009,joined:['br','ru','in','cn'],left:[]})
  expect(brics.find(c=>c.year===2024)?.joined).toEqual(['eg','et','ir','ae'])
  const eu=blocChanges(blocById.get('eu')!)
  expect(eu.find(c=>c.year===2020)).toEqual({year:2020,joined:[],left:['gb']})
  expect(eu.map(c=>c.year)).toEqual([...eu.map(c=>c.year)].sort((a,b)=>a-b))
  // Members without a year are left out, not placed in a guessed year.
  expect(blocChanges(blocById.get('g20')!)).toEqual([])
})
it('measures a bloc against the world total and names members without a value',()=>{
  const facts:WorldFact[]=[
    {code:'world',field:'population',value:1000,year:2025,checked:1},
    {code:'br',field:'population',value:100,year:2025,checked:1},
    {code:'ru',field:'population',value:50,year:2024,checked:1}
  ]
  expect(shareOf(facts,'population',['br','ru','in'])).toEqual({share:.15,year:2025,checked:1,missing:['in'],older:['ru']})
  expect(shareOf(facts,'gdp',['br'])).toBeNull()
  expect(shareOf(facts,'population',['in'])).toBeNull()
})
it('keeps the World Bank world total and serves it with the members',async()=>{
  expect(parseWorldBank('population',[{page:1},[{country:{id:'1W'},date:'2025',value:8e9},{country:{id:'ZH'},date:'2025',value:7e8}]]))
    .toEqual([{code:'world',field:'population',value:8e9,year:2025}])
  const {env}=await fixture()
  await refreshCountries(env,1000,async url=>{
    if(url.includes('SP.POP.TOTL'))return Response.json([{page:1},[{country:{id:'1W'},date:'2025',value:8e9},{country:{id:'BR'},date:'2025',value:2e8}]])
    if(url.includes('NY.GDP.MKTP.CD'))return Response.json([{page:1},[{country:{id:'1W'},date:'2025',value:1e14}]])
    if(url.includes('MS.MIL.XPND.CD'))return Response.json([{page:1},[{country:{id:'1W'},date:'2025',value:2e12}]])
    if(url.includes('NE.EXP.GNFS.CD'))return Response.json([{page:1},[{country:{id:'1W'},date:'2025',value:3e13}]])
    if(url.includes('MS.MIL.XPRT.KD'))return Response.json([{page:1},[{country:{id:'1W'},date:'2025',value:3e10}]])
    const fuel=url.match(/(oil|gas|coal)-production/)?.[1]
    if(fuel)return new Response('entity,code,year,'+fuel+'_production_twh\nWorld,OWID_WRL,2025,100\nBrazil,BRA,2025,5')
    if(url.includes('nuclear-warhead'))return new Response('entity,code,year,number_of_warheads\n'+['USA','RUS','CHN','FRA','GBR','PAK','IND','ISR','PRK'].map(c=>c+','+c+',2025,10').join('\n'))
    return Response.json([{page:1},[]])
  })
  const res=await worker.fetch(new Request('https://livewar.org/api/world'),env,{} as ExecutionContext)
  const {facts}=await res.json() as {facts:WorldFact[]}
  expect(facts.filter(f=>f.field==='population').map(f=>f.code).sort()).toEqual(['br','world'])
  expect(res.headers.get('cache-control')).toContain('max-age')
  expect(facts.find(f=>f.field==='warheads'&&f.code==='world')).toMatchObject({value:90,year:2025})
  expect(shareOf(facts,'oil_twh',['br'])?.share).toBe(.05)
  // The country card and the rankings never list the world total as a country.
  const forces=await (await worker.fetch(new Request('https://livewar.org/api/forces'),env,{} as ExecutionContext)).json() as {forces:{code:string}[]}
  expect(forces.forces.some(f=>f.code==='world')).toBe(false)
})
it('gives the members of a past year without assuming unrecorded joining years',()=>{
  const at=(id:string,year:number)=>membersIn(blocById.get(id)!,year)
  expect(at('nato',1948)).toEqual({dated:[],undated:[]})
  expect(at('nato',1949).dated).toHaveLength(12)
  expect(at('nato',1955).dated).toContain('de')
  expect(at('nato',1955).undated).toEqual([])
  expect(at('eu',2019).dated).toContain('gb')
  expect(at('eu',2020).dated).not.toContain('gb')
  // The African Union page dates every member, back to the organisation it replaced.
  expect(at('au',2001)).toEqual({dated:[],undated:[]})
  expect(at('au',2002).dated).not.toContain('ss')
  expect(at('au',2002).dated).not.toContain('ma')
  expect(at('au',2017).dated).toEqual(expect.arrayContaining(['ss','ma']))
  expect(at('au',2027).undated).toEqual([])
  // Founding years are known where member years are not.
  expect(foundedIn(blocById.get('arab-league')!)).toBe(1945)
  expect(at('arab-league',1944)).toEqual({dated:[],undated:[]})
  expect(at('arab-league',1950).dated).toEqual([])
  expect(at('arab-league',1950).undated).toHaveLength(22)
  expect(at('oas',1950).dated).toEqual(['ni'])
  expect(at('oas',1950).undated).toHaveLength(34)
  for(const b of blocs)expect(Number.isFinite(foundedIn(b)),b.id).toBe(true)
})

it('reads fossil fuel production and withdraws what has stopped',()=>{
  const csv='entity,code,year,oil_production_twh\nBrazil,BRA,2024,10\nBrazil,BRA,2025,12\nWorld,OWID_WRL,2025,100\nCuba,CUB,2024,3\nCuba,CUB,2025,0\nAsia,,2025,50'
  expect(parseEnergy('oil_twh',csv)).toEqual([
    {code:'br',field:'oil_twh',value:12,year:2025},{code:'world',field:'oil_twh',value:100,year:2025},{code:'cu',field:'oil_twh'}])
})

it('leaves older figures out of a share when only this year counts',()=>{
  const fact=(code:string,value:number,year:number)=>({code,field:'arms_exports',value,year,checked:1})
  const facts=[fact('world',100,2025),fact('us',40,2025),fact('br',5,2012)]
  expect(shareOf(facts,'arms_exports',['us','br'])?.share).toBe(.45)
  expect(shareOf(facts,'arms_exports',['us','br'],true)?.share).toBe(.4)
})
