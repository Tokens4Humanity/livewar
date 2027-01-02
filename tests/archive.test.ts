import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import inside from '@turf/boolean-point-in-polygon'
import {byId,archive,monitored,simulation} from '../shared/catalog'
import {route} from '../shared/routes'
import {renderPage,sitemap} from '../shared/pages'
import {validatePrefs} from '../shared/alerts'
import {eligible} from '../worker/alerts/dispatch'
import {imports} from '../data/historical/imports'
import {readCsv} from '../data/days/build'
import {campaign} from '../data/historical/campaigns'
import {decodeMaps,mapsAt,nextMap,hasTerritory} from '../shared/territory'
import {eventCursor,mapEvents} from '../src/simulation/engine'
import {servePack,storeBundle,edition} from '../worker/storage'
import {elapsed} from '../shared/time'
import {fixture} from './fixture'

function pack(id:string){
  return decodeMaps(byId.get(id)!,JSON.parse(readFileSync('public/territory/'+id+'.json','utf8')))
}

describe('Archive',()=>{
  it('only links completed wars in the archive and each replay directory without JavaScript',()=>{
    const body=(path:string)=>renderPage('<div id="root"></div>',path)
    const directory=body('/archive')
    for(const c of archive){
      expect(directory).toContain('href="'+route(c)+'"')
      expect(sitemap).toContain(route(c)+'</loc>')
      const replay=body(route(c))
      expect(replay).toContain('Campaign timeline')
      for(const other of [...monitored,simulation]){
        const href='href="'+route(other)+'"'
        expect(directory).not.toContain(href)
        expect(replay).not.toContain(href)
      }
    }
  })
  it('joins reviewed campaigns to distinct closed source periods and excludes them from alerts',()=>{
    const inventory=readFileSync('docs/archive-episodes.csv','utf8').split(/\r?\n/)
    const closed=new Set(inventory.filter(line=>line.includes(',ended,')).map(line=>'ucdp/'+line.split(',')[0]))
    // Wars before UCDP starts use Correlates of War numbers from the early inventory.
    for(const r of readCsv(readFileSync('docs/archive-1914-1945.csv','utf8')))closed.add('cow/'+r.source_key)
    const used=new Set<string>()
    const now=Date.now()
    for(const c of imports){
      expect(c.mode).toBe('archive')
      expect(c.sourceKeys?.length).toBeGreaterThan(0)
      for(const k of c.sourceKeys!){
        expect(closed.has(k),k).toBe(true)
        expect(used.has(k),k).toBe(false)
        used.add(k)
      }
      const prefs={conflicts:[c.id],cityAlerts:true,cities:[]}
      expect(validatePrefs(prefs)).toBe(false)
      // Even if a replay was re-ingested just now as a corroborated ceasefire.
      const event=campaign(c).at(-1)!
      const e={...event,event_type:'ceasefire' as const,status:'corroborated' as const,timestamp:now,source_urls:[event.source_urls[0],c.source]}
      expect(eligible(prefs,[{e,verified:now}],now-5000,now).size).toBe(0)
    }
  })
  it.each(archive)('has a bounded chronology and sources for $name',c=>{
    const rows=campaign(c),start=Date.parse(c.start),end=Date.parse(c.end!)
    expect(rows[0].timestamp).toBe(start)
    expect(rows.at(-1)?.timestamp).toBe(end)
    expect(rows.map(e=>e.timestamp)).toEqual(rows.map(e=>e.timestamp).sort((a,b)=>a-b))
    expect(eventCursor(rows,start-1)).toBe(0)
    expect(eventCursor(rows,end)).toBe(rows.length)
    expect(new Set(rows.map(e=>e.id)).size).toBe(rows.length)
    const views=['all',...c.views?.map(v=>v.id)??[]]
    for(const entry of rows){
      expect(entry.conflictId).toBe(c.id)
      expect(entry.status).toBe('reconstruction')
      expect(entry.source_urls.length).toBeGreaterThan(0)
      for(const url of entry.source_urls)expect(new URL(url).protocol).toBe('https:')
      if(entry.theater)expect(views).toContain(entry.theater)
      if(entry.coordinates){
        expect(Math.abs(entry.coordinates[0])).toBeLessThanOrEqual(180)
        expect(Math.abs(entry.coordinates[1])).toBeLessThanOrEqual(90)
      }
    }
    for(const j of c.jumps??[]){
      const t=Date.parse(j.date)
      expect(t).toBeGreaterThanOrEqual(start)
      expect(t).toBeLessThanOrEqual(end)
      expect(views).toContain(j.view??'all')
      expect(rows.some(e=>e.timestamp===t&&(!j.view||e.theater===j.view)),j.name).toBe(true)
    }
    if(hasTerritory(c.id)){
      const frames=pack(c.id)
      expect(mapsAt(frames,start-1)).toHaveLength(0)
      const keys=new Set()
      frames.forEach((f,i)=>{
        expect(views).toContain(f.theater??'all')
        expect(f.timestamp).toBeGreaterThanOrEqual(frames[i-1]?.timestamp??start)
        expect(f.timestamp).toBeLessThanOrEqual(end)
        if(f.until)expect(f.until).toBeGreaterThan(f.timestamp)
        keys.add([f.theater,f.timestamp].join(':'))
        expect(f.data.features.length).toBeGreaterThan(0)
        expect(mapsAt(frames,f.timestamp,f.theater)).toContain(f)
        expect(new URL(f.url).protocol).toBe('https:')
        for(const g of f.data.features){
          expect(['Polygon','MultiPolygon','LineString','MultiLineString']).toContain(g.geometry.type)
          expect([-1,0,1,2]).toContain(g.properties.side)
        }
      })
      expect(keys.size).toBe(frames.length)
    }
  })
  it('agrees with each dated Spanish map at every town the chronology says changed hands',()=>{
    const frames=pack('spain')
    const captures=campaign(byId.get('spain')!).filter(e=>e.event_type==='territorial_capture')
    expect(captures.length).toBeGreaterThan(0)
    for(const e of captures){
      expect(e.actor,e.place).toBe('Nationalists')
      for(const f of frames){
        // Harbor and border towns can sit a few hundred meters outside the simplified outline.
        const [x,y]=e.coordinates!,step=.005
        const sides=new Set([[x,y],[x+step,y],[x-step,y],[x,y+step],[x,y-step]].flatMap(point=>
          f.data.features.filter(g=>g.properties.side>=0&&inside(point,g as never)).map(g=>g.properties.side)))
        // Teruel was already Nationalist until the Republican offensive of December 1937.
        const held=f.timestamp>e.timestamp||e.place==='Teruel'?1:0
        expect([...sides],e.place+' on '+f.label).toEqual([held])
      }
    }
  })
  it('puts towns with a documented holder on the correct side of both Spanish maps',()=>{
    const places=JSON.parse(readFileSync('data/historical/places.json','utf8')).spain
    const [march,october,...rest]=pack('spain')
    expect(rest).toHaveLength(0)
    expect([march,october].map(f=>new Date(f.timestamp).toISOString().slice(0,10))).toEqual(['1937-03-31','1937-10-31'])
    // 0 is the Republic and 1 the Nationalists, on 31 March and then on 31 October 1937.
    for(const [town,...sides] of [['Córdoba',1,1],['Granada',1,1],['Oviedo',1,1],['Bilbao',0,1],['Gijón',0,1],
      ['Madrid',0,0],['Málaga',1,1],['Belchite',1,0],['Teruel',1,1]] as const){
      expect([march,october].map(f=>f.data.features.filter(g=>g.properties.side>=0&&inside(places[town],g as never))
        .map(g=>g.properties.side)),town).toEqual(sides.map(side=>[side]))
    }
  })
  it('retires old markers during a long gap while retaining the dated chronology',()=>{
    const c=byId.get('angola')!,events=campaign(c)
    const raid=Date.parse('1981-08-23'),gap=Date.parse('1985-01-01')
    expect(mapEvents(c,events,raid)[0].place).toBe('Cahama')
    expect(mapEvents(c,events,gap)).toEqual([])
    expect(events[eventCursor(events,gap)].place).toBe('Lomba River')
  })
  it('does not imply a full 24 hours of fighting for the single-day Venezuela operation',()=>{
    const c=byId.get('venezuela')!
    expect(elapsed(Date.parse(c.start),Date.parse(c.end!))).toEqual(['0','04','43','00'])
    expect(c.start.slice(0,10)).toBe(c.end!.slice(0,10))
    expect(hasTerritory(c.id)).toBe(false)
  })
  it('keeps separate dated fronts, respects gaps and never revives older observations',()=>{
    const frames=pack('ww2')
    const t=Date.parse('1944-12-31')
    expect(mapsAt(frames,t).filter(f=>f.timestamp===t).map(f=>f.theater).sort()).toEqual(['asia','east','med'])
    expect(mapsAt(frames,t,'west').map(f=>f.timestamp)).toEqual([Date.parse('1944-12-25')])
    const gap=Date.parse('1944-06-07')
    expect(mapsAt(frames,gap,'west')).toHaveLength(0)
    expect(nextMap(frames,gap,'west')?.timestamp).toBe(Date.parse('1944-06-12'))
    expect(mapsAt(frames,gap-1,'west')[0].label).toBe('Normandy landings')
    const vn=pack('vietnam')
    expect(mapsAt(vn,Date.parse('1972-10-12'),'south')).toHaveLength(0)
    expect(mapsAt(vn,Date.parse('1973-01-27'),'south')[0].label).toContain('Paris agreement')
  })
  it('saves and reloads all simultaneous observations from D1 and R2, including dates before 1970',async()=>{
    const {db,env,objects}=await fixture()
    expect((await servePack(env,'research','archive/ucdp/235-1949')).status).toBe(404)
    expect((await servePack(env,'research','korea')).status).toBe(404)
    for(const id of ['ww1','ww2','vietnam',...imports.map(c=>c.id)]){
      const c=byId.get(id)!
      await storeBundle(env,id)
      await storeBundle(env,id)
      const frames=pack(id)
      const rows=db.prepare('SELECT at_utc,theater,frame_index,valid_until,source FROM territory_snapshots WHERE conflict_id=? ORDER BY frame_index').all(id)
      expect(rows).toEqual(frames.map((f,i)=>({at_utc:f.timestamp,theater:f.theater,frame_index:i,valid_until:f.until??null,source:f.url})))
      expect(objects.has('datasets/'+edition+'/territory/'+id+'.json')).toBe(true)
      const served=await servePack(env,'territory',id)
      expect(served.headers.get('X-LiveWar-Store')).toEqual('R2')
      expect(decodeMaps(c,await served.json() as any).map(f=>f.id)).toEqual(frames.map(f=>f.id))
      expect((await servePack(env,'territory',id,served.headers.get('etag')!)).status).toBe(304)
      expect(db.prepare('SELECT count(*) n FROM events WHERE conflict_id=?').get(id)?.n).toBe(campaign(c).length)
    }
    db.close()
  })
})
