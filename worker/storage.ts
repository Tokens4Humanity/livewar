import {allConflicts,archive,byId,monitored} from '../shared/catalog'
import {DAY,type Conflict,type NewsArticle,type Outlook,type Reading,type WarEvent} from '../shared/types'
import {dateOf} from '../shared/time'
import cuba from '../public/history/cuba.json'
import {campaign} from '../data/historical/campaigns'
import {simTick} from '../data/simulated/strait'
import {batch,stmt,type Env} from './env'
import {hasTerritory,type ControlPack} from '../shared/territory'
export {hasTerritory}
export const edition='2027-01-02.1'
const baseKey=(kind:string,id:string)=>'datasets/'+edition+'/'+kind+'/'+id+'.json'
export function articleStatement(env:Env,a:NewsArticle,source:string,fingerprint:string,rawKey?:string){
  return stmt(env,`INSERT OR IGNORE INTO news_articles
    (id,conflict_id,source_id,title,url,publisher,perspective,language,published,fetched,rhetoric,fingerprint,simulated,raw_key,subjects)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    a.id,a.conflictId,source,a.title,a.url,a.source,a.perspective,a.language,a.published,a.fetched,a.rhetoric,fingerprint,a.simulated?1:0,rawKey??null,JSON.stringify(a.subjects??[]))
}
export function eventStatement(env:Env,e:WarEvent,now:number){
  return stmt(env,`INSERT OR IGNORE INTO events
    (id,conflict_id,occurred,published,updated,kind,actor,unit_type,latitude,longitude,precision_km,confidence,status,source_urls,details)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET occurred=excluded.occurred,updated=excluded.updated,kind=excluded.kind,
      actor=excluded.actor,unit_type=excluded.unit_type,latitude=excluded.latitude,longitude=excluded.longitude,
      precision_km=excluded.precision_km,source_urls=excluded.source_urls,details=excluded.details
    WHERE events.status='reconstruction' AND excluded.status='reconstruction' AND events.details<>excluded.details`,
    e.id,e.conflictId,e.timestamp,e.published??null,now,e.event_type,e.actor,e.unit_type,e.coordinates?.[1]??null,e.coordinates?.[0]??null,e.precisionKm,e.confidence,e.status,JSON.stringify(e.source_urls),JSON.stringify(e))
}
const articleFields=`SELECT id,conflict_id AS conflictId,title,url,publisher AS source,perspective,language,published,fetched,rhetoric,simulated,subjects,first_seen AS firstSeen,revised,observed_update AS observedUpdate,origin,revision,publisher_group AS "group",source_role AS role`
export const newsSelect=articleFields+' FROM news_articles'
export const reportSelect=articleFields+`,(SELECT group_concat(event_id) FROM event_evidence WHERE article_id=news_articles.id AND stance='report') AS claims FROM news_articles`
export function parseArticle(a:Omit<NewsArticle,'subjects'|'simulated'>&{subjects:string;simulated:number;claims?:string|null}):NewsArticle{
  const {claims,...article}=a
  return {...article,subjects:JSON.parse(a.subjects),simulated:!!a.simulated,claimIds:claims?.split(',')}
}
export const parseEvent=(row:{details:string}):WarEvent=>JSON.parse(row.details)
export function readingStatement(env:Env,c:Conflict,reading:Reading){
  return stmt(env,`INSERT INTO readings(conflict_id,measured,score,signals) VALUES(?,?,?,?)
    ON CONFLICT(conflict_id) DO UPDATE SET measured=excluded.measured,score=excluded.score,signals=excluded.signals
    WHERE excluded.measured>=readings.measured`,c.id,reading.asOf,reading.score,JSON.stringify(reading))
}
export function predictionStatement(env:Env,c:Conflict,p:Outlook,key:string){
  return stmt(env,`INSERT OR REPLACE INTO predictions(conflict_id,as_of,model,horizon,scenarios,evidence_key,simulated)
    VALUES(?,?,?,?,?,?,?)`,c.id,p.asOf,p.model,p.horizon,JSON.stringify(p.scenarios),key,p.simulated?1:0)
}
export async function writeSimulation(env:Env,tick:number){
  const current=simTick(tick)
  if(!current)return
  const {article,event,watch}=current
  const writes=[articleStatement(env,article,'strait',article.id),eventStatement(env,event,tick)]
  if(watch){
    writes.push(articleStatement(env,watch,'strait',watch.id),stmt(env,
      "UPDATE news_articles SET title=?,published=?,fetched=? WHERE id=? AND conflict_id='strait' AND simulated=1 AND fetched<?",
      watch.title,watch.published,watch.fetched,watch.id,watch.fetched))
  }
  await env.DB.batch(writes)
  return event.id
}
export async function initCatalog(env:Env,now:number){
  const found=await env.DB.prepare("SELECT value FROM system_meta WHERE key='edition'").first<string>('value')
  if(found===edition)return
  await batch(env,allConflicts.map(c=>stmt(env,`INSERT INTO conflicts(id,name,mode,start_utc,end_utc,metadata)
      VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,mode=excluded.mode,start_utc=excluded.start_utc,
      end_utc=excluded.end_utc,metadata=excluded.metadata`,c.id,c.name,c.mode,Date.parse(c.start),c.end?Date.parse(c.end):null,JSON.stringify(c))))
  await batch(env,(cuba as WarEvent[]).map(e=>eventStatement(env,e,now)))
  // Refresh reviewed copy without discarding evidence, dates or alert state.
  await batch(env,(cuba as WarEvent[]).map(e=>stmt(env,
    "UPDATE events SET details=json_set(details,'$.summary',?,'$.title',?) WHERE id=? AND conflict_id='cuba'",
    e.summary??null,e.title,e.id)))
  await batch(env,archive.flatMap(c=>campaign(c).map(e=>eventStatement(env,e,now))))
  // The briefing supersedes the first, rounded press time. Preserve the same
  // incident, its linked evidence, adjudication and notification history.
  const strike=(cuba as WarEvent[]).find(e=>e.id==='cuba-onset')!
  await stmt(env,`WITH refs AS (
      SELECT json_group_array(value) AS urls FROM (
        SELECT value FROM json_each(?) UNION SELECT value FROM events,json_each(events.source_urls) WHERE events.id=?
      )
    ) UPDATE events SET occurred=?,source_urls=(SELECT urls FROM refs),
        details=json_set(details,'$.timestamp',?,'$.source',?,'$.source_urls',json((SELECT urls FROM refs)))
      WHERE id=? AND conflict_id='cuba'`,JSON.stringify(strike.source_urls),strike.id,strike.timestamp,strike.timestamp,strike.source,strike.id).run()
  const prior=await env.DB.prepare('SELECT count(*) AS n FROM history_packs').first<number>('n')
  if(!prior||found!==edition)await env.POLL.sendBatch(allConflicts.map(c=>({body:{kind:'bundle' as const,id:c.id}})))
  await stmt(env,`INSERT OR REPLACE INTO system_meta VALUES('edition',?)`,edition).run()
}
async function bundle(env:Env,c:Conflict,kind:'history'|'territory'){
  const key=baseKey(kind,c.id)
  const fresh=await stmt(env,'SELECT 1 FROM history_packs WHERE object_key=?',key).first()
  if(fresh)return
  const path='/'+kind+'/'+c.id+'.json'
  const res=await env.ASSETS.fetch('https://assets.local'+path)
  if(!res.ok||!res.headers.get('content-type')?.includes('json'))throw new Error('Missing built dataset '+c.id)
  const bytes=await res.arrayBuffer()
  const statements:D1PreparedStatement[]=[]
  let count=c.count,through=Date.parse(c.asOf)
  if(kind==='territory'){
    const raw=JSON.parse(new TextDecoder().decode(bytes)) as ControlPack
    const status=c.mode==='archive'?'reconstruction':c.mode==='simulation'?'simulated':'reported'
    count=raw.snapshots.length
    statements.push(stmt(env,'DELETE FROM territory_snapshots WHERE conflict_id=?',c.id))
    for(const [index,f] of raw.snapshots.entries()){
      through=typeof f.date==='number'?Date.parse(c.start)+f.date*DAY:Date.parse(f.date)
      statements.push(stmt(env,'INSERT OR REPLACE INTO territory_snapshots(conflict_id,at_utc,object_key,frame_index,label,source,status,theater,valid_until) VALUES(?,?,?,?,?,?,?,?,?)',c.id,through,key,index,f.label??dateOf(through),f.url??raw.source,status,f.theater??'all',f.until?Date.parse(f.until):null))
    }
  }
  await env.SNAPSHOTS.put(key,bytes,{httpMetadata:{contentType:'application/json'}})
  statements.push(stmt(env,'INSERT OR REPLACE INTO history_packs(conflict_id,kind,through,object_key,entry_count) VALUES(?,?,?,?,?)',c.id,kind,through,key,count))
  await batch(env,statements)
}
export async function storeBundle(env:Env,id:string){
  const c=byId.get(id)
  if(!c)return
  if(c.mode==='monitored')await bundle(env,c,'history')
  if(hasTerritory(id))await bundle(env,c,'territory')
}
export async function servePack(env:Env,kind:string,id:string,tag?:string){
  const c=byId.get(id)
  if(!c||!(kind==='territory'&&hasTerritory(id)||kind==='history'&&c.mode==='monitored'))return new Response(null,{status:404})
  const data=await env.SNAPSHOTS.get(baseKey(kind,id))
  if(data){
    const headers={'Content-Type':'application/json','ETag':data.httpEtag,'Cache-Control':'public, max-age=300','X-LiveWar-Store':'R2'}
    if(data.httpEtag===tag)return new Response(null,{status:304,headers})
    return new Response(data.body,{headers})
  }
  return env.ASSETS.fetch('https://assets.local/'+kind+'/'+id+'.json')
}
