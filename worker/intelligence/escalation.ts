import {DAY,type Conflict,type NewsArticle,type Reading,type WarEvent} from '../../shared/types'
import {clamp,editionAt} from '../../shared/time'

const sum=(values:number[])=>values.reduce((s,n)=>s+n,0)
const scaled=(n:number,cap:number)=>100*clamp(Math.log1p(n)/Math.log1p(cap))
function signal(current:number,previous:number,peak:number){
  const level=scaled(current,peak)
  const change=clamp((current-previous)/Math.max(4,previous),-1,1)
  return Math.round(clamp(level+change*9,0,100))
}
// 1,000 deaths a year, where UCDP begins to call a conflict a war, is 55: the start of High.
// On the same log scale a steady 10 a month is 30 (Elevated) and 630 is 80 (Critical).
const war=1000/12
// Each month counts half as much as the month after it.
// docs/escalation-index-test.md has the reason for both and the test against later deaths.
const older=.5
const monthStart=(asOf:string,ahead:number)=>Date.UTC(Number(asOf.slice(0,4)),Number(asOf.slice(5,7))-1+ahead,1)
export function baseline(c:Conflict):Reading{
  if(c.emerging)return {score:0,velocity:null,kinetic:0,rhetoric:null,asOf:Date.parse(c.start),coverage:0}
  const weights=c.deaths.map((_,i)=>{
    const back=c.deaths.length-1-i,from=monthStart(c.asOf,-back),until=monthStart(c.asOf,1-back)
    // A conflict that began during a month has only part of it.
    return older**back*clamp((until-Date.parse(c.start))/(until-from))
  })
  const typical=sum(c.deaths.map((n,i)=>Math.log1p(n)*weights[i]))/(sum(weights)||1)
  const score=Math.round(100*clamp(.55*typical/Math.log1p(war)))
  // The archive is one number. Where news is sparse, measure() lets it stand in for both readings.
  return {score,kinetic:score,velocity:score,rhetoric:null,asOf:Date.parse(c.asOf+'T23:59:59Z'),coverage:0}
}
// Count a syndicated headline once. Average rhetoric by perspective, so prolific
// publishers cannot increase their side's weight simply by publishing more often.
export function measure(c:Conflict,events:WarEvent[],articles:NewsArticle[],now:number):Reading{
  const window=3*DAY
  const stories=new Map<string,NewsArticle>()
  for(const a of articles)if(editionAt(a)<=now&&editionAt(a)>now-2*window){
    const key=a.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
    const prior=stories.get(key)
    if(!prior||editionAt(prior)<editionAt(a)||editionAt(prior)===editionAt(a)&&prior.id<a.id)stories.set(key,a)
  }
  const news=[...stories.values()],recent=news.filter(a=>now-editionAt(a)<=window)
  const groups=new Map<string,number[]>()
  for(const a of recent){let g=groups.get(a.perspective)??[];g.push(a.rhetoric);groups.set(a.perspective,g)}
  const feelings=[...groups.values()].map(s=>sum(s)/s.length)
  const rhetoric=feelings.length?Math.round(sum(feelings)/feelings.length):null
  // Most GDELT events repeat another event or are not combat. A press report of
  // the same fact almost always gets its own record, and counts there.
  const kineticEvents=events.filter(e=>e.source!=='GDELT 2.0' && e.timestamp<=now && e.timestamp>now-2*window && !['diplomatic_shift','humanitarian','ceasefire','base','statement'].includes(e.event_type))
  const k=kineticEvents.filter(e=>now-e.timestamp<=window).length
  const seed=baseline(c)
  if(!news.length&&!kineticEvents.length)return seed
  const velocity=signal(recent.length,news.length-recent.length,30)
  const kinetic=signal(k,kineticEvents.length-k,24)
  const support=clamp((recent.length+k)/12)
  const historic=c.mode==='monitored'&&!c.emerging?clamp((1-support*.55)*Math.exp(-Math.max(0,now-seed.asOf)/(100*DAY)),.08,.88):0
  const blend=(v:number,old:number)=>Math.round(v*(1-historic)+old*historic)
  const v=blend(velocity,seed.velocity??0),f=blend(kinetic,seed.kinetic)
  const score=Math.round((f*.5+v*.3+(rhetoric??0)*.2)/(rhetoric===null?.8:1))
  return {score,velocity:v,kinetic:f,rhetoric,asOf:now,coverage:groups.size}
}
export const levels=[{name:'Critical',from:80,color:'#ff4f53'},{name:'High',from:55,color:'#ff9045'},{name:'Elevated',from:30,color:'#f7c759'},{name:'Low',from:0,color:'#6db9ed'}]
export const level=(score:number)=>levels.find(l=>score>=l.from)??levels[3]
