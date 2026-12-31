import {DAY,type Conflict,type NewsArticle,type Reading,type WarEvent,type Outlook} from '../../shared/types'
import {clamp,editionAt} from '../../shared/time'
export function normalize(weights:number[]){
  const pos=weights.map(v=>Number.isFinite(v)?Math.max(0,v):0)
  const total=pos.reduce((a,b)=>a+b,0)
  if(!total||!pos.length)return []
  const exact=pos.map(v=>100*v/total),result=exact.map(Math.floor)
  const ranks=exact.map((v,i)=>({i,f:v-result[i]})).sort((a,b)=>b.f-a.f)
  for(let n=100-result.reduce((a,b)=>a+b,0);n>0;n--)result[ranks[n-1].i]++
  return result
}

// Count a headline once even if it runs on several desks. A diplomatic break,
// an expulsion or a failed negotiation is not a positive signal for talks.
const talks=/\b(negociaciones?|negociations?|negociados?|conversaciones|dialogo|dialogue|tregua|alto el fuego|cessez le feu|mediat(?:e|ion|or|ors|ing)|negotiat\w*|cease ?fire|peace talks|talks|truce|peace agreement|peace deal|diplomatic outreach|restores? (?:diplomatic )?(?:ties|relations)|peace process)\b/
const breakdown=/\b(breaks? (?:off )?(?:(?:all|diplomatic) )?(?:ties|relations|talks)|severs?|severed|expels?|expulsion|ruptura|romp\w*|suspends?|suspended|suspension|collapsed?|ends? talks|cancel\w*|breakdown|stalled?|reject(?:s|ed)?|denies|niega|refuses?|violat\w*|(?:truce|cease ?fire|talks) (?:is |are )over|fails?|failed|breach\w*|no talks|not in talks)\b/
const aid=/\b(ayuda humanitaria|humanitari\w*|refugiad\w*|desplazad\w*|evacuacion|evacuat\w*|aid (?:convoy|deliveries|supplies|access|workers|agencies|routes|trucks|groups)|food aid|medical (?:aid|supplies)|relief supplies|displaced|refugees?)\b/
const conflict=/\b(ataqu\w*|agresion|bombarde\w*|frappes?|combats?|enfrentamientos?|angriff\w*|airstrik\w*|strik\w*|raid\w*|clash\w*|fight\w*|battl\w*|shell\w*|offensiv\w*|drone\w*|attack\w*|gunfire|explosion\w*)\b/
function words(s:string){return s.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu,'').replace(/[^\p{L}\d]+/gu,' ').trim()}
const factor=(name:string,value:string)=>({name,value})
export function weightedOutlook(c:Conflict,reading:Reading,events:WarEvent[],articles:NewsArticle[],now:number):Outlook|null{
  const sim=c.mode==='simulation'
  // Only the authored exercise has a known ceasefire in force. Reports from
  // before that transition no longer describe what is happening on the map.
  const truce=sim?events.find(e=>e.status==='simulated'&&e.event_type==='ceasefire'&&e.timestamp<=now&&
    articles.some(a=>e.articleIds?.includes(a.id))):undefined
  const since=Math.max(now-7*DAY,truce?truce.timestamp-1:0)
  const fresh=articles.filter(a=>editionAt(a)<=now&&editionAt(a)>since).sort((a,b)=>editionAt(b)-editionAt(a))
  const seen=new Set<string>()
  const latest=fresh.map(a=>({a,text:words(a.title)})).filter(({text})=>{
    if(!text||seen.has(text))return false
    seen.add(text)
    return true
  }).slice(0,100)
  const data=events.filter(e=>e.status!=='disputed'&&e.timestamp<=now&&e.timestamp>=Math.max(now-7*DAY,truce?.timestamp??0))
  if(!latest.length||c.mode==='archive')return null
  const negotiation=latest.filter(r=>talks.test(r.text)&&!breakdown.test(r.text))
  const aidNews=latest.filter(r=>aid.test(r.text)||sim&&r.a.id==='news-orion-watch')
  const fighting=latest.filter(r=>conflict.test(r.text))
  const references=(rows:typeof latest)=>{
    const groups=new Set<string>(),ids:string[]=[]
    for(const {a} of rows){
      const group=a.origin?.startsWith('wire:')||a.origin?.startsWith('statement:')?a.origin:a.group??a.source
      if(groups.has(group))continue
      ids.push(a.id)
      groups.add(group)
      if(ids.length===2)break
    }
    return ids
  }
  const motion=data.filter(e=>['troop_movement','naval_patrol','drone','airstrike'].includes(e.event_type)).length
  const pace=reading.score/100,communication=negotiation.length/latest.length,assistance=aidNews.length/latest.length
  const share=motion/Math.max(1,data.length)
  const count=(n:number)=>n+' of '+latest.length
  const gauge=factor('Escalation',reading.score+'/100')
  const rows=[
    {title:truce?'Fighting resumes':'Continued fighting',weight:(truce?5:20)+pace*43+share*13,reason:count(fighting.length)+' headlines mention attacks or fighting.',
      factors:[factor('Fighting in headlines',count(fighting.length)),gauge],citations:references(fighting)},
    {title:'Diplomatic engagement',weight:9+communication*81+(1-pace)*14,reason:count(negotiation.length)+' headlines mention talks or a truce.',
      factors:[factor('Talks or truce in headlines',count(negotiation.length)),gauge],citations:references(negotiation)},
    {title:'Humanitarian access changes',weight:11+assistance*84+pace*6,reason:count(aidNews.length)+' headlines mention relief or displacement.',
      factors:[factor('Aid or displacement',count(aidNews.length)),gauge],citations:references(aidNews)},
    {title:truce?'Ceasefire holds':'Temporary lull',weight:(truce?25:7)+(1-pace)*32+communication*14,reason:(reading.kinetic===null?'':'Activity scores '+reading.kinetic+'/100. ')+count(negotiation.length)+' headlines mention talks or a truce.',
      factors:[factor('Kinetic activity',reading.kinetic===null?'Unavailable':reading.kinetic+'/100'),factor('Talks or truce in headlines',count(negotiation.length))],
      citations:references(negotiation.length?negotiation:fighting)}
  ].sort((a,b)=>b.weight-a.weight)
  const probabilities=normalize(rows.map(r=>r.weight))
  return {asOf:now,model:sim?'Simulation model':'Weighted indicators',horizon:72,simulated:sim,scenarios:rows.map(({title,reason,citations,factors},i)=>({title,reason,citations,factors,probability:probabilities[i]}))}
}
