import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import inside from '@turf/boolean-point-in-polygon'
import {archive,byId} from '../shared/catalog'
import {decodeMaps,hasTerritory,mapsAt} from '../shared/territory'
import {attachAtlas,dateButton,frameKey,indexOfStage,landmark,pairForMap,period,replayPath,
  type Insets,type ReplayAtlas} from '../src/simulation/comparison'
import places from '../data/historical/places.json'

const towns:Record<string,Record<string,number[]>>=places
const insets:Insets=JSON.parse(readFileSync('public/maps/historical/locators.json','utf8'))
const atlas=(id:string):ReplayAtlas=>JSON.parse(readFileSync('data/historical/replay/'+id+'.json','utf8'))
const frames=(id:string)=>hasTerritory(id)?decodeMaps(byId.get(id)!,
  JSON.parse(readFileSync('public/territory/'+id+'.json','utf8'))):[]

describe('Historical map comparisons',()=>{
  it.each(archive)('places every dated map for $name in a locator',c=>{
    const d=atlas(c.id),observations=frames(c.id)
    expect(d.pairs.length).toBeGreaterThan(0)
    expect(new Set(d.pairs.map(p=>p.id)).size).toBe(d.pairs.length)
    for(const frame of observations){
      const label=landmark(d,frame,null)!
      expect(label,frameKey(frame)).toBeDefined()
      expect(label.role.length).toBeGreaterThan(2)
      const inset=insets[label.inset]
      expect(inset.path).toMatch(/^M.+Z$/)
      expect(inset.path).not.toContain('NaN')
      const [x,y]=towns[c.id][label.place]
      expect(Math.abs((x-inset.center[0])*inset.scale[0])).toBeLessThan(64)
      expect(Math.abs((y-inset.center[1])*inset.scale[1])).toBeLessThan(44)
    }
    if(!c.shortOperation)expect(landmark(d,undefined,null)).toBeUndefined()
    expect(attachAtlas(d,observations,c).pairs).toHaveLength(d.pairs.length)
  })

  it.each(archive)('uses distinct dates, one extent and documented observations for $name',c=>{
    const observations=frames(c.id)
    for(const pair of atlas(c.id).pairs){
      const [a,b]=pair.times
      expect(a).toBeGreaterThanOrEqual(Date.parse(c.start))
      expect(b).toBeGreaterThan(a)
      expect(b).toBeLessThanOrEqual(Date.parse(c.end!))
      expect(pair.titles[0]).not.toBe(pair.titles[1])
      const [x,y]=towns[c.id][pair.focus.place]
      const [w,s,e,n]=pair.bounds
      expect(x>w&&x<e&&y>s&&y<n,pair.id).toBe(true)
      expect(insets[pair.focus.inset]).toBeDefined()
      for(const town of pair.towns)expect(towns[c.id][town],town).toBeDefined()
      if(pair.source)expect(new URL(pair.source[1]).protocol).toBe('https:')
      for(const [i,t] of pair.times.entries()){
        expect(indexOfStage(pair,t)).toBe(i)
        const link=new URL(replayPath(c,t,pair.theater,pair),'https://livewar.org')
        expect(link.searchParams.get('compare')).toBe(pair.id)
        expect(Number(link.searchParams.get('t'))).toBe(t)
        expect(link.hash).toBe('')
        if(c.shortOperation)continue
        const current=mapsAt(observations,t,pair.theater)
        expect(current).toHaveLength(1)
        expect(current[0].timestamp,pair.id).toBe(t)
        expect(current[0].theater??'all').toBe(pair.theater)
        expect(new URL(current[0].url).protocol).toBe('https:')
      }
      if(c.shortOperation){
        expect(pair.change).toBeUndefined()
        expect(pair.movement).toBeUndefined()
        expect([dateButton(pair,a),dateButton(pair,b)]).toEqual(['03:46 UTC','08:29 UTC'])
        continue
      }
      expect(pair.change?.features.length).toBeGreaterThan(0)
      for(const f of pair.change!.features){
        expect(['Polygon','MultiPolygon']).toContain(f.geometry.type)
        expect(f.properties?.strength).toBeGreaterThan(0)
        expect(f.properties?.strength).toBeLessThanOrEqual(1)
      }
      expect([0,1]).toContain(pair.gain)
      if(pair.oneSided)expect(pair.movement).toBe('Newly mapped area')
    }
  })

  it.each([
    ['ww1','marne','Château-Thierry','Paris'],
    ['ww1','amiens','Péronne','Amiens'],
    ['ww2','paris','Beauvais','Paris'],
    ['ww2','normandy','Cherbourg','Le Havre'],
    ['bosnia','jajce','Jajce','Banja Luka'],
    ['angola','huambo','Huambo','Kuito'],
    ['spain','north','Bilbao','Madrid'],
    ['spain','north','Gijón','Oviedo']
  ])('locates the change at %s / %s without filling the whole theater',(id,key,gained,outside)=>{
    const pair=atlas(id).pairs.find(p=>p.id===key)!
    const affected=(name:string)=>pair.change!.features.some(f=>inside(towns[id][name],f))
    expect(affected(gained)).toBe(true)
    expect(affected(outside)).toBe(false)
  })

  it.each([
    ['korea','south','1950-09-16'],
    ['korea','central','1951-11-01'],
    ['angola','central','1994-12-01'],
    ['bosnia','west','1995-09-08'],
    ['spain','all','1937-04-14'],
    ['spain','all','1937-11-14']
  ])('stops showing unsupported positions for %s / %s on %s',(id,theater,date)=>{
    const maps=frames(id),end=Date.parse(date)
    expect(mapsAt(maps,end-1,theater)).toHaveLength(1)
    expect(mapsAt(maps,end,theater)).toHaveLength(0)
  })

  it('omits a comparison when one dated map is unavailable or from another front',()=>{
    const c=byId.get('ww1')!,d=atlas(c.id),observations=frames(c.id)
    const p=d.pairs.find(p=>p.id==='marne')!
    expect(period(p)).toBe('5–12 Sep')
    expect(dateButton(p,p.times[0],true)).toBe('5 Sep 1914')
    const partial=observations.filter(f=>f.timestamp!==p.times[0])
    expect(attachAtlas(d,partial,c).pairs).not.toContain(p)
    const other=observations.map(f=>f.timestamp===p.times[0]?{...f,theater:'east'}:f)
    expect(attachAtlas(d,other,c).pairs).not.toContain(p)
    expect(replayPath(c,p.times[1],p.theater,null)).not.toContain('compare=')
  })

  it('prefers the completed advance when two comparisons meet',()=>{
    const d=atlas('ww2'),normandy=d.pairs.find(p=>p.id==='normandy')!
    expect(d.pairs.some(p=>p.times[0]===normandy.times[1])).toBe(true)
    expect(pairForMap(d,'west',normandy.times[1])).toBe(normandy)
    expect(pairForMap(d,'west',normandy.times[1]+1)).toBeUndefined()
  })
})
