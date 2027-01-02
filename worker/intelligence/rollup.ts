import {airspaceChange} from '../../shared/airspace'
import {monitored,simulation} from '../../shared/catalog'
import {DAY,type Conflict,type NewsArticle,type Outlook,type WarEvent} from '../../shared/types'
import {generateTraining} from '../../data/simulated/strait'
import {type Env,batch,stmt,fingerprint} from '../env'
import {newsSelect,parseArticle,parseEvent,predictionStatement,readingStatement} from '../storage'
import {aiOutlook} from './provider'
import {otherEpisode} from '../ingestion/extract'
import {measure} from './escalation'
import {weightedOutlook} from './predictions'
export type PredictionRow={as_of:number;model:string;scenarios:string;simulated:number;horizon:number;evidence_key:string}
export const parseOutlook=(row:PredictionRow):Outlook=>({asOf:row.as_of,model:row.model,scenarios:JSON.parse(row.scenarios),simulated:!!row.simulated,horizon:row.horizon})
export async function rollup(env:Env,now:number,simulationTick:number){
  const [news,observations,previous]=await env.DB.batch([
    stmt(env,newsSelect+' WHERE simulated=0 AND coalesce(observed_update,revised,published)>? AND coalesce(observed_update,revised,published)<=? ORDER BY coalesce(observed_update,revised,published) DESC LIMIT 10000',now-7*DAY,now),
    stmt(env,"SELECT details FROM events WHERE status NOT IN ('simulated','reconstruction') AND occurred>? AND occurred<=? ORDER BY occurred DESC LIMIT 10000",now-7*DAY,now),
    stmt(env,'SELECT p.* FROM predictions p JOIN (SELECT conflict_id,max(as_of) t FROM predictions GROUP BY conflict_id) latest ON p.conflict_id=latest.conflict_id AND p.as_of=latest.t')
  ])
  const articles=(news.results as Parameters<typeof parseArticle>[0][]).map(parseArticle).filter(a=>!otherEpisode(a.conflictId,a.title)&&!airspaceChange(a.title))
  const events=(observations.results as {details:string}[]).map(parseEvent).filter(e=>!airspaceChange(e.title))
  const predictions=new Map((previous.results as (PredictionRow&{conflict_id:string})[]).map(row=>[row.conflict_id,row]))
  const statements:D1PreparedStatement[]=[]
  const warning:string[]=[]
  const aiTasks:(()=>Promise<void>)[]=[]
  async function forConflict(c:Conflict,items:NewsArticle[],points:WarEvent[],at:number){
    const reading=measure(c,points.filter(e=>e.status!=='disputed'),items,at)
    statements.push(readingStatement(env,c,reading))
    const prev=predictions.get(c.id)
    const key=await fingerprint('signals-v2:'+items.slice(0,24).map(a=>a.id+'/'+(a.revision??0)).join()+':'+reading.score+':'+points.slice(0,24).map(e=>e.id+e.status).join())
    const sim=c.mode==='simulation'
    if(!items.length||prev?.evidence_key===key&&prev.as_of>at-6*3600000)return
    const base=weightedOutlook(c,reading,points,items,at)
    if(!base)return
    if(!sim&&env.OPENAI_API_KEY&&items.length>=3&&(!prev||prev.model==='Weighted indicators'||prev.as_of<=at-1800000)){
      aiTasks.push(async()=>{
        let result=base
        try{result=await aiOutlook(env,c,reading,points,items,at)??base}
        catch{warning.push(c.id)}
        statements.push(predictionStatement(env,c,result,key))
      })
    }else if(!prev||sim||prev.model==='Weighted indicators'||at-prev.as_of>30*60000){
      statements.push(predictionStatement(env,c,base,key))
    }
  }
  for(const c of monitored)await forConflict(c,articles.filter(a=>a.conflictId===c.id),events.filter(e=>e.conflictId===c.id),now)
  const seed=generateTraining(simulationTick)
  await forConflict(simulation,seed.articles,seed.records,simulationTick)
  for(let i=0;i<aiTasks.length;i+=5)await Promise.all(aiTasks.slice(i,i+5).map(task=>task()))
  await batch(env,statements)
  return warning
}
