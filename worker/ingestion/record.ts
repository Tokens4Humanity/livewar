import {airspaceChange} from '../../shared/airspace'
import type {Source} from './sources'
import {mentionsTies} from './relations'
import {fold} from './actors'
import {zonedClock} from './feed'
import {makeCandidate,type Candidate} from './extract'
import {byId as catalog} from '../../shared/catalog'
import {DAY} from '../../shared/types'
import {stmt,type Env,batch} from '../env'
import {eventStatement} from '../storage'
import {queueHeadlines} from '../translation/queue'
import type {WarEvent,NewsArticle} from '../../shared/types'
import {augment} from '../intelligence/provider'
import {clusterId,consolidate,judgeVersion,needsReview,pendingReview,observedAnnouncement,openingClaims,originOf,publisherGroup,reviewed,type Claim,type Evidence} from './judging'

type Prior={firstSeen:number;origin:string|null;source_role:NewsArticle['role']|null;id:string;published:number;revised:number|null;observedUpdate:number|null;fetched:number;fingerprint:string;assessed:number;revision:number;source_id:string;links:string|null;contextOnly:number}
// Before v7 the two Miami feeds' zone-less AM/PM fields were stored as UTC.
// Reinterpret just those editions once. Never move a story past first sight.
function priorClock<T extends {assessed:number;published:number;firstSeen:number}>(row:T,source:Source):T{
  if(row.assessed<7&&(source.id==='tlm-51'||source.id==='nbc-m')){
    const corrected=zonedClock(row.published,'America/New_York')
    if(corrected<=row.firstSeen)return {...row,published:corrected}
  }
  return row
}
async function reconcile(env:Env,ids:string[],now:number){
  if(!ids.length)return
  const query=JSON.stringify([...new Set(ids)])
  const [events,evidence]=await env.DB.batch([
    stmt(env,'SELECT id,details FROM events WHERE id IN (SELECT value FROM json_each(?))',query),
    stmt(env,`SELECT e.event_id,e.article_id,e.independent_key,e.stance,e.claim_json,e.seen,
      a.title,a.url,a.fingerprint,a.publisher,a.publisher_group,a.source_role,a.observed_update IS NOT NULL AS observed,coalesce(a.observed_update,a.revised,a.published) AS published
      FROM event_evidence e JOIN news_articles a ON a.id=e.article_id
      WHERE e.event_id IN (SELECT value FROM json_each(?))`,query)
  ])
  const map=new Map<string,Evidence[]>()
  for(const row of evidence.results as (Evidence&{event_id:string})[]){
    const list=map.get(row.event_id)??[]
    list.push(row);map.set(row.event_id,list)
  }
  const statements=[]
  for(const row of events.results as {id:string;details:string}[]){
    const list=map.get(row.id)??[]
    const fixed=reviewed.get(row.id)
    if(!list.length&&!fixed){
      // A publisher corrected a live story. Remove only an orphaned generated
      // event. The previous edition of the report remains in private storage.
      statements.push(stmt(env,"DELETE FROM events WHERE id=? AND id LIKE 'report-%' AND NOT EXISTS(SELECT 1 FROM event_evidence WHERE event_id=?)",row.id,row.id))
      continue
    }
    const event=!list.length&&fixed?fixed:consolidate(JSON.parse(row.details),list,now)
    const corroborated=!fixed&&event.status==='corroborated'
    statements.push(stmt(env,`UPDATE events SET updated=?,status=?,source_urls=?,details=?,
      occurred=?,published=?,actor=?,latitude=?,longitude=?,precision_km=?,confidence=?,kind=?,unit_type=?,
      corroborated_at=CASE WHEN ?=1 THEN coalesce(corroborated_at,?) ELSE NULL END
      WHERE id=? AND (SELECT count(*) FROM event_evidence WHERE event_id=?)=?
      AND coalesce((SELECT max(seen) FROM event_evidence WHERE event_id=?),0)=?`,
      now,event.status,JSON.stringify(event.source_urls),JSON.stringify(event),event.timestamp,event.published??null,event.actor,
      event.coordinates?.[1]??null,event.coordinates?.[0]??null,event.precisionKm,event.confidence,event.event_type,event.unit_type,
      corroborated?1:0,now,row.id,row.id,list.length,row.id,Math.max(0,...list.map(r=>r.seen??0))))
  }
  await batch(env,statements)
}
function changed(row:Candidate,old?:Prior){
  if(!old)return true
  if(row.source.kind!=='rss')return false
  if(old.source_id!==row.source.id&&row.source.role==='context')return false
  if((row.entry.updated??row.entry.published)<(old.revised??old.published))return false
  // Only the source that owns the URL can revise it. A structured feed
  // discovered first may be superseded by primary RSS coverage.
  if(old.source_id!==row.source.id&&!['gdelt','acled'].includes(old.source_id))return false
  return needsReview(old.assessed,row.entry.title,old.origin,old.observedUpdate,old.source_id,row.c.id,old.links)||old.contextOnly===1&&row.source.role!=='context'||old.fingerprint!==row.fingerprint||(row.entry.updated??row.entry.published)>(old.revised??old.published)
}
const articleSQL=`INSERT INTO news_articles
  (id,conflict_id,source_id,title,url,publisher,perspective,language,published,fetched,rhetoric,fingerprint,simulated,raw_key,subjects,
  first_seen,revised,origin,publisher_group,source_role,revision,assessed,observed_update)
  VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(id) DO UPDATE SET
  source_id=excluded.source_id,title=excluded.title,publisher=excluded.publisher,perspective=excluded.perspective,language=excluded.language,
  published=excluded.published,fetched=excluded.fetched,rhetoric=excluded.rhetoric,fingerprint=excluded.fingerprint,
  raw_key=excluded.raw_key,subjects=excluded.subjects,first_seen=coalesce(news_articles.first_seen,news_articles.fetched),
  revised=excluded.revised,origin=excluded.origin,publisher_group=excluded.publisher_group,source_role=excluded.source_role,
  revision=excluded.revision,assessed=excluded.assessed,observed_update=excluded.observed_update
  WHERE news_articles.fetched<=excluded.fetched AND news_articles.revision<excluded.revision`

export async function storeCandidates(env:Env,source:Source,rows:Candidate[],now:number,backfill=false){
  let note=''
  const conflicts=new Set<string>(),ids=new Set<string>(),articleIds=new Set<string>()
  let latestKey:string|undefined
  const byId=new Map<string,Candidate>()
  for(const row of rows){
    const previous=byId.get(row.article.id)
    if(!previous||(row.entry.updated??row.entry.published)>(previous.entry.updated??previous.entry.published))byId.set(row.article.id,row)
  }
  const values=[...byId.values()]
  for(let offset=0;offset<values.length;offset+=50){
    const chunk=values.slice(offset,offset+50)
    const existing=await stmt(env,`SELECT a.id,a.first_seen AS firstSeen,a.origin,a.source_role,a.fingerprint,a.published,a.revised,a.observed_update AS observedUpdate,a.fetched,a.source_id,a.assessed,a.revision,a.source_role='context' AS contextOnly,
      (SELECT group_concat(event_id) FROM event_evidence WHERE article_id=a.id) AS links
      FROM news_articles a WHERE a.id IN (SELECT value FROM json_each(?))`,JSON.stringify(chunk.map(r=>r.article.id))).all<Prior>()
    const prior=new Map(existing.results.map(row=>[row.id,row.source_id===source.id?priorClock(row,source):row]))
    const fresh=chunk.filter(r=>{
      const old=prior.get(r.article.id)
      return backfill?!!old&&needsReview(old.assessed,r.entry.title,old.origin,old.observedUpdate,old.source_id,r.c.id,old.links)&&old.source_id===source.id:changed(r,old)
    })
    if(!fresh.length)continue
    if(source.kind==='rss')for(const [i,row] of fresh.entries()){
      const old=prior.get(row.article.id)
      const seen=old&&old.fingerprint===row.fingerprint?old.observedUpdate??old.firstSeen??now:now
      const observedUpdate=observedAnnouncement(row,seen)
      if(observedUpdate)fresh[i]=await makeCandidate(row.c,source,{...row.entry,observedUpdate},now)
    }
    if(source.kind==='rss'&&!backfill){
      for(const [i,row] of fresh.entries()){
        const old=prior.get(row.article.id)
        if(!old||old.source_id!==source.id)continue
        const publisherTime=row.entry.updated??row.entry.published
        if(publisherTime>(old.revised??old.published))continue
        // Some live blogs change only the headline. Re-run the rules at the
        // time we observed that edition, without redating the original story.
        const observedUpdate=old.fingerprint!==row.fingerprint?now:old.observedUpdate
        if(observedUpdate&&!row.entry.observedUpdate)fresh[i]=await makeCandidate(row.c,source,{...row.entry,observedUpdate},now)
      }
      const aiRows=fresh.filter(r=>!airspaceChange(r.entry.title)&&!mentionsTies(fold(r.entry.title))&&(!prior.has(r.article.id)||prior.get(r.article.id)!.fingerprint!==r.fingerprint))
      note=await augment(env,aiRows)||note
    }
    const stamp=new Date(now).toISOString()
    const key='reports/'+stamp.slice(0,10)+'/'+source.id+'/'+stamp.slice(11,23).replaceAll(':','')+'-'+offset+'-'+fresh[0].article.id.slice(0,7)+'.json'
    latestKey=key
    const writes:D1PreparedStatement[][]=[],affected=new Set<string>()
    const history=[]
    for(const row of fresh){
      const a=row.article,old=prior.get(a.id)
      const statements:D1PreparedStatement[]=[]
      writes.push(statements)
      // Version 2 persisted wire and speaker lineage. Reuse it for stored
      // headlines whose byline may no longer be present in the feed.
      const lineage=backfill&&old&&old.assessed>=2&&old.origin&&old.source_role?old:undefined
      let origin=originOf(row)
      if(backfill&&!origin.startsWith('statement:')){
        // Without the original byline/lead, a weak attribution must not be
        // promoted to an independent account on a later pass.
        if(!lineage||lineage.origin!.startsWith('statement:'))origin='context'
        else if(!row.event?.relations)origin=lineage.origin!
      }
      const group=publisherGroup(source)
      const revision=(old?.revision??0)+1
      // A rolling headline may republish the same URL with a newer pubDate.
      // Keep the original article time and track the update independently.
      const published=Math.min(old?.published??a.published,a.published)
      const editionTime=row.entry.updated??row.entry.published
      const updated=editionTime>published?editionTime:old?.revised??null
      const role=backfill?lineage?.source_role??'context':source.role??(source.kind==='rss'?'press':'context')
      statements.push(stmt(env,articleSQL,a.id,a.conflictId,source.id,a.title,a.url,a.source,a.perspective,a.language,published,now,a.rhetoric,
        row.fingerprint,key,JSON.stringify(a.subjects??[]),now,updated,origin,group,role,revision,judgeVersion,row.entry.observedUpdate??null))
      statements.push(stmt(env,`INSERT OR IGNORE INTO article_revisions(article_id,revision,observed,fingerprint,object_key)
        SELECT id,revision,fetched,fingerprint,raw_key FROM news_articles WHERE id=? AND raw_key=?`,a.id,key))
      conflicts.add(row.c.id)
      articleIds.add(a.id)
      if(old?.links){
        for(const id of old.links.split(','))affected.add(id)
        statements.push(stmt(env,'DELETE FROM event_evidence WHERE article_id=? AND EXISTS(SELECT 1 FROM news_articles WHERE id=? AND raw_key=?)',a.id,a.id,key))
      }
      const claims:Claim[]=openingClaims(row)
      if(!claims.length&&row.event){
        const e=row.event
        e.id=await clusterId(e,row.fingerprint)
        claims.push({event:e,stance:row.stance})
      }
      for(const {event:e,stance} of claims){
        affected.add(e.id)
        statements.push(eventStatement(env,e,now))
        statements.push(stmt(env,`INSERT OR REPLACE INTO event_evidence(event_id,article_id,independent_key,stance,claim_json,seen)
          SELECT ?,id,?,?,?,? FROM news_articles WHERE id=? AND raw_key=?`,e.id,origin,stance,reviewed.has(e.id)?null:JSON.stringify(e),now,a.id,key))
      }
      history.push({article:{...a,published,origin,group,role,revision,revised:updated,observedUpdate:row.entry.observedUpdate},claims:claims.map(({event,stance})=>({event,stance})),source:source.id})
    }
    // Preserve normalized editions and evidence, not article bodies or markup.
    await env.SNAPSHOTS.put(key,JSON.stringify(history),{httpMetadata:{contentType:'application/json'}})
    let translations=false
    for(let i=0;i<writes.length;i+=10){
      const group=writes.slice(i,i+10).flat()
      const cache=queueHeadlines(env,fresh.slice(i,i+10).map(r=>r.article),now)
      const result=await env.DB.batch(cache?[...group,cache]:group)
      if(cache&&result.at(-1)?.meta.changes)translations=true
    }
    await reconcile(env,[...affected],now)
    // Let the feed publish immediately. The next minute's scan also picks up
    // pending titles if the queue is temporarily unavailable.
    if(translations&&env.AI&&env.TRANSLATION_DAILY_LIMIT!=='0')
      await env.POLL.send({kind:'translate'}).catch(()=>{})
    for(const id of affected)ids.add(id)
  }
  return {conflicts:[...conflicts],ids:[...ids],articleIds:[...articleIds],note,latestKey}
}

// A headline ingested by an earlier release has no reliable wire/byline metadata.
// Keep it as context until its publisher returns a complete copy. Never ask an LLM
// to recover missing information from old headlines.
export async function reviewExisting(env:Env,source:Source,now:number){
  const legacy=await stmt(env,`SELECT conflict_id,title,published,url,revised,first_seen AS firstSeen,assessed,observed_update AS observedUpdate FROM news_articles
    WHERE source_id=? AND simulated=0 AND ${pendingReview} AND coalesce(observed_update,revised,published)>=?
    ORDER BY coalesce(observed_update,revised,published) DESC LIMIT 40`,source.id,judgeVersion,now-7*DAY)
    .all<{conflict_id:string;title:string;published:number;url:string;revised?:number;firstSeen:number;assessed:number;observedUpdate?:number}>()
  const records:Candidate[]=[]
  for(const entry of legacy.results){
    const a=priorClock(entry,source)
    const c=catalog.get(a.conflict_id)
    if(c)records.push(await makeCandidate(c,source,{title:a.title,published:a.published,url:a.url,updated:a.revised??undefined,observedUpdate:a.observedUpdate??undefined,description:''},now))
  }
  if(records.length)return storeCandidates(env,source,records,now,true)
}
