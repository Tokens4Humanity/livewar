import {presentEnglish} from '../translation/display'
import {publisherName} from '../translation/language'
import {editionAt} from '../../shared/time'
import {feedSize,validChanges,type ChangeSet} from '../../shared/updates'
import {Hono} from 'hono'
import {allConflicts,byId} from '../../shared/catalog'
import {DAY,PERIOD,type LiveState,type NewsArticle,type Reading,type SourceStatus,type LinkedArticle,type EvidencePage} from '../../shared/types'
import {generateTraining} from '../../data/simulated/strait'
import {json,stmt,type Context,type Env} from '../env'
import {newsSelect,reportSelect,parseEvent,parseArticle,servePack} from '../storage'
import {enabled,schedule,type FeedStatus} from '../scheduler'
import {otherEpisode} from '../ingestion/extract'
import {readCountries,readForces,readWorld} from '../countries/refresh'
import {worldFields} from '../../shared/blocs'
import {readBlocUpdates} from '../blocs/check'
import {sources} from '../ingestion/sources'
import {parseOutlook,type PredictionRow} from '../intelligence/rollup'
import {measure} from '../intelligence/escalation'
import {weightedOutlook} from '../intelligence/predictions'
export const api=new Hono<Context>()
async function getFeedStatuses(env:Env,id:string){
  const read=await env.DB.prepare('SELECT id,last_check,last_success,last_published,checked_at,fetch_ms,status,note,counts FROM sources').all<FeedStatus>()
  const latest=new Map(read.results.map(row=>[row.id,row]))
  return sources.filter(s=>s.scope.includes(id)||!!JSON.parse(latest.get(s.id)?.counts??'{}')[id]).map((s):SourceStatus=>{
    const current=latest.get(s.id)
    const active=enabled(s,env)
    const status=!active?s.kind==='acled'?'No credentials':'Disabled':current?.status??'Pending'
    const count=current?JSON.parse(current.counts)[id]??0:0
    return {id:s.id,name:publisherName(s.name),url:s.url,perspective:s.perspective,fast:!!s.fast,lastCheck:current?.checked_at??current?.last_check,
      lastSuccess:current?.last_success,lastPublished:current?.last_published,fetchMs:current?.fetch_ms,status,note:current?.note??undefined,count}
  }).sort((a,b)=>(b.count??0)-(a.count??0)||a.name.localeCompare(b.name))
}
api.get('/state',async c=>{
  const [scores,history,checks]=await c.env.DB.batch([
    c.env.DB.prepare('SELECT conflict_id, signals FROM readings'),
    c.env.DB.prepare('SELECT tick,scheduled,expected,enqueued,finished,errors FROM ingest_runs ORDER BY tick DESC LIMIT 1'),
    c.env.DB.prepare("SELECT count(*) AS total,sum(CASE WHEN status='ok' THEN 1 ELSE 0 END) AS healthy,max(coalesce(checked_at,last_check)) AS checked FROM sources")
  ])
  // A new installation may receive traffic before its first Cron Trigger.
  // Reserve one cold start per minute in D1, without exposing a manual poll API.
  if(!history.results.length&&c.env.LIVE_FEEDS==='true'&&c.env.LOCAL_DEV!=='true'){
    const now=Date.now()
    const first=await stmt(c.env,`INSERT INTO system_meta(key,value) VALUES ('first_run',?)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE CAST(value AS INTEGER)<? RETURNING key`,String(now),now-60000).first()
    if(first)c.executionCtx.waitUntil(schedule(c.env,now))
  }
  const readings:Record<string,Reading>={}
  for(const entry of scores.results as {conflict_id:string;signals:string}[])readings[entry.conflict_id]=JSON.parse(entry.signals)
  return json({readings,run:history.results[0]??null,coverage:checks.results[0],serverTime:Date.now(),enabled:c.env.LIVE_FEEDS==='true'})
})
api.get('/countries',async c=>json({countries:await readCountries(c.env,(c.req.query('codes')??'').split(',').slice(0,12))}))
api.get('/forces',async c=>{
  const forces=await readForces(c.env)
  // Don't cache a cold start while the first independent series are arriving.
  const complete=['military_usd','personnel','warheads'].every(field=>forces.some(f=>f.field===field))
  return json({forces},200,{'Cache-Control':complete?'public,max-age=600':'no-store'})
})
// Each bloc's share of the world: member values and the world totals.
api.get('/world',async c=>{
  const facts=await readWorld(c.env)
  const complete=worldFields.every(field=>facts.some(f=>f.code==='world'&&f.field===field))
  return json({facts},200,{'Cache-Control':complete?'public,max-age=600':'no-store'})
})
// Membership changes found by the daily check, and when each bloc was checked.
api.get('/blocs',async c=>{
  const updates=await readBlocUpdates(c.env)
  return json(updates,200,{'Cache-Control':updates.checks.length?'public,max-age=600':'no-store'})
})
api.get('/conflicts',c=>json(allConflicts))
api.get('/conflicts/:id',async c=>{
  const id=c.req.param('id'),conflict=byId.get(id)
  if(!conflict)return json({error:'Unknown conflict'},404)
  const now=Date.now(),env=c.env
  if(conflict.mode==='simulation'){
    // Build the same deterministic timeline as the browser, including on a
    // cold start or a deployment with samples from an older scenario in D1.
    const tick=Math.floor(now/PERIOD)*PERIOD
    const {records,articles}=generateTraining(tick)
    const reading=measure(conflict,records,articles,tick)
    return json({seq:now,events:records.slice(-500),articles:articles.slice(0,144),lastCheck:tick,
      updated:records.at(-1)?.timestamp,reading,outlook:weightedOutlook(conflict,reading,records,articles,tick)??undefined} satisfies LiveState)
  }
  const [events,articles,latest,score]=await env.DB.batch([
    stmt(env,'SELECT details FROM events WHERE conflict_id=? AND occurred<=? ORDER BY occurred DESC,id DESC LIMIT 500',id,now),
    stmt(env,reportSelect+' WHERE conflict_id=? AND coalesce(observed_update,revised,published)>? ORDER BY coalesce(observed_update,revised,published) DESC,id DESC LIMIT ?',id,now-7*DAY,feedSize),
    stmt(env,'SELECT * FROM predictions WHERE conflict_id=? ORDER BY as_of DESC LIMIT 1',id),
    stmt(env,'SELECT signals FROM readings WHERE conflict_id=?',id)
  ])
  const p=latest.results[0] as PredictionRow|undefined
  const reading=(score.results[0] as {signals?:string}|undefined)?.signals
  const state:LiveState={seq:now,events:(events.results as {details:string}[]).map(parseEvent).reverse(),
    articles:(articles.results as Parameters<typeof parseArticle>[0][]).map(parseArticle).filter(a=>!otherEpisode(a.conflictId,a.title)),
    reading:reading?JSON.parse(reading):undefined,configured:!!env.OPENAI_API_KEY}
  if(p&&p.as_of+p.horizon*3600000>now)state.outlook=parseOutlook(p)
  if(conflict.mode==='monitored'){
    state.sources=await getFeedStatuses(env,id)
    state.lastCheck=Math.max(0,...state.sources.map(s=>s.lastCheck??0))||undefined
    if(state.outlook){
      const ids=state.outlook.scenarios.flatMap(s=>s.citations).filter(key=>!state.articles.some(a=>a.id===key))
      if(ids.length){
        const extras=await stmt(env,newsSelect+' WHERE conflict_id=? AND id IN (SELECT value FROM json_each(?))',id,JSON.stringify(ids)).all<Parameters<typeof parseArticle>[0]>()
        state.articles.push(...extras.results.map(parseArticle))
      }
    }
  }
  state.updated=Math.max(0,state.events.at(-1)?.timestamp??0,...state.articles.map(editionAt))||undefined
  await presentEnglish(env,state)
  return json(state)
})
// The returned rows replace precisely the requested IDs. A missing row is a
// withdrawal. Keep the same conflict, time and public-field filters as the full feed.
api.get('/conflicts/:id/updates',async c=>{
  const id=c.req.param('id'),conflict=byId.get(id)
  if(conflict?.mode!=='monitored')return json({error:'Unknown feed'},404)
  const articleIds=c.req.query('articles')?.split(',')??[]
  const ids=c.req.query('events')
  const eventIds=ids?ids.split(','):[]
  if(!validChanges({articleIds,eventIds}))return json({error:'Invalid update IDs'},400)
  const now=Date.now()
  // Unary + keeps SQLite from scanning the entire conflict's time index.
  // Both queries should use the primary key for these short lists of IDs.
  const [articles,events]=await c.env.DB.batch([
    stmt(c.env,reportSelect+' WHERE id IN (SELECT value FROM json_each(?)) AND +conflict_id=? AND simulated=0 AND coalesce(observed_update,revised,published)>?',JSON.stringify(articleIds),id,now-7*DAY),
    stmt(c.env,'SELECT details FROM events WHERE id IN (SELECT value FROM json_each(?)) AND +conflict_id=? AND occurred<=?',JSON.stringify(eventIds),id,now)
  ])
  const patch:ChangeSet={
    seq:now,events:(events.results as {details:string}[]).map(parseEvent),
    articles:(articles.results as Parameters<typeof parseArticle>[0][]).map(parseArticle).filter(a=>!otherEpisode(id,a.title))
  }
  await presentEnglish(c.env,patch)
  return json(patch)
})
api.get('/conflicts/:id/events',async c=>{
  const id=c.req.param('id'),key=c.req.query('before')??''
  if(!byId.has(id))return json({error:'Unknown conflict'},404)
  const [date,marker]=key.split(':')
  if(key&&(!Number.isSafeInteger(Number(date))||!/^[a-zA-Z0-9-]{1,100}$/.test(marker)))return json({error:'Invalid cursor'},400)
  const before=key?Number(date):Date.now()+1
  if(byId.get(id)?.mode==='simulation'){
    const now=Math.floor(Date.now()/PERIOD)*PERIOD
    const data=generateTraining(now).records.filter(e=>e.timestamp<before||e.timestamp===before&&e.id<marker)
    const events=data.slice(-500)
    return json({events,next:data.length>500?events[0].timestamp+':'+events[0].id:null})
  }
  const query=await stmt(c.env,'SELECT details,occurred,id FROM events WHERE conflict_id=? AND (occurred,id)<(?,?) ORDER BY occurred DESC,id DESC LIMIT 501',id,before,marker??'').all<{details:string;occurred:number;id:string}>()
  const records=query.results.slice(0,500),last=records.at(-1)
  const events=records.map(parseEvent).reverse()
  await presentEnglish(c.env,{events})
  return json({events,next:query.results.length>500&&last?last.occurred+':'+last.id:null})
})
// Page through all reports behind a single claim on demand. This only exposes
// public citation fields. Article bodies, object keys and job metadata stay private.
api.get('/conflicts/:id/events/:event/sources',async c=>{
  const id=c.req.param('id'),event=c.req.param('event'),cursor=c.req.query('before')
  if(!byId.has(id)||!/^[a-zA-Z0-9-]{1,100}$/.test(event))return json({error:'Unknown event'},404)
  if(cursor!==undefined&&!/^\d{1,15}:[a-f0-9]{40}$/.test(cursor))return json({error:'Invalid cursor'},400)
  const [stamp,marker]=cursor?.split(':')??[]
  const before=cursor?Number(stamp):Date.now()+1
  const rows=await stmt(c.env,`SELECT a.id,a.publisher,a.url,a.title,a.language,coalesce(a.observed_update,a.revised,a.published) AS published,a.observed_update IS NOT NULL AS observed,
    CASE WHEN e.independent_key LIKE 'statement:%' OR e.independent_key LIKE 'wire:%' THEN substr(e.independent_key,instr(e.independent_key,':')+1) END AS origin,
    CASE WHEN a.source_role='context' OR e.independent_key='context' OR e.stance NOT IN ('dispute','report') THEN 'context' ELSE e.stance END AS stance
    FROM event_evidence e JOIN news_articles a ON a.id=e.article_id JOIN events v ON v.id=e.event_id
    WHERE e.event_id=? AND v.conflict_id=? AND a.conflict_id=? AND a.simulated=0
    AND (coalesce(a.observed_update,a.revised,a.published),a.id)<(?,?)
    ORDER BY coalesce(a.observed_update,a.revised,a.published) DESC,a.id DESC LIMIT 21`,event,id,id,before,marker??'')
    .all<LinkedArticle&{id:string;language:string}>()
  const page=rows.results.slice(0,20),last=page.at(-1)
  await presentEnglish(c.env,{items:page})
  const result:EvidencePage={items:page.map(({id,observed,language,...item})=>({...item,observed:observed?true:undefined})),next:rows.results.length>20&&last?last.published+':'+last.id:null}
  return json(result)
})
api.get('/conflicts/:id/territory',async c=>{
  const id=c.req.param('id')
  if(!byId.has(id))return json({error:'Unknown conflict'},404)
  const results=await stmt(c.env,'SELECT at_utc AS timestamp,frame_index AS frame,label,source,status,theater,valid_until AS until FROM territory_snapshots WHERE conflict_id=? ORDER BY at_utc,frame_index',id).all()
  return json({snapshots:results.results,url:'/api/packs/territory/'+id})
})
api.get('/packs/:kind/:id',c=>servePack(c.env,c.req.param('kind'),c.req.param('id'),c.req.header('if-none-match')))
