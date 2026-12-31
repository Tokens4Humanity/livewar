import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {unzipSync} from 'fflate'
import catalog from '../data/conflicts/catalog.json'
import {DAY,type Conflict} from '../shared/types'
import {clamp} from '../shared/time'
import {baseline,level} from '../worker/intelligence/escalation'

// Does the archive part of the escalation index order conflicts by the deaths that follow?
// Plan, results and limits: docs/escalation-index-test.md
//   npx tsx scripts/escalation-test.ts                          compare the rules (--months out.json saves the monthly figures)
//   npx tsx scripts/escalation-test.ts --freeze out.json        save today's scores (--at 2026-11-01 for an earlier date)
//   npx tsx scripts/escalation-test.ts --score out.json 2026-12 compare saved scores with the deaths of a later month
// UCDP files are kept in work/ucdp, as scripts/catalog.py does. The first comparison downloads about 120 MB.
const base='work/ucdp/',source='https://ucdp.uu.se/downloads/'
const option=(name:string)=>{const i=process.argv.indexOf(name);return i<0?undefined:process.argv[i+1]}

// --- UCDP files
async function file(name:string,path:string){
  if(!existsSync(base+name)){
    const r=await fetch(source+path)
    if(!r.ok)throw Error('UCDP answered '+r.status+' for '+path)
    mkdirSync(base,{recursive:true})
    writeFileSync(base+name,new Uint8Array(await r.arrayBuffer()))
  }
  return new Uint8Array(readFileSync(base+name))
}
type Row={id:string;code:string;fighting:boolean;state:boolean;day:number;deaths:number;sources:number}
const columns='id,relid,year,active_year,code_status,type_of_violence,conflict_dset_id,conflict_new_id,conflict_name,dyad_dset_id,dyad_new_id,dyad_name,side_a_dset_id,side_a_new_id,side_a,side_b_dset_id,side_b_new_id,side_b,number_of_sources,source_article,source_office,source_date,source_headline,source_original,where_prec,where_coordinates,where_description,adm_1,adm_2,latitude,longitude,geom_wkt,priogrid_gid,country,country_id,region,event_clarity,date_prec,date_start,date_end,deaths_a,deaths_b,deaths_civilians,deaths_unknown,best,high,low,gwnoa,gwnob'.split(',')
const dayOf=(date:string)=>Date.parse(date.slice(0,10))/DAY
function parse(bytes:Uint8Array,since=-Infinity){
  const out:Row[]=[]
  let cells:string[]=[],cell='',quoted=false,index:Record<string,number>|undefined
  const line=()=>{
    cells.push(cell);cell=''
    if(!index){
      // UCDP published January 2024 without its header line.
      const named=cells.map(v=>v.replace(/^\uFEFF/,'')),header=named.includes('date_start')
      index=Object.fromEntries((header?named:columns).map((v,i)=>[v,i]))
      if(header){cells=[];return}
    }
    const at=(name:string)=>cells[index![name]]
    if(cells.length>1&&dayOf(at('date_start'))>=since){
      const kind=at('type_of_violence'),name=at('conflict_name')
      // The same matching as scripts/catalog.py: uncoded conflicts by name, non-state violence by country.
      out.push({id:at('id'),code:kind==='2'?'#'+at('country'):kind==='3'?'@'+at('country'):name.startsWith('XXX')?name.split(' ')[0]:at('conflict_new_id'),
        fighting:kind!=='3',state:kind==='1',day:dayOf(at('date_start')),deaths:Number(at('best')),sources:Math.min(16,Number(at('number_of_sources'))||1)})
    }
    cells=[]
  }
  const decoder=new TextDecoder()
  for(let from=0;from<bytes.length;from+=1<<24){
    const text=decoder.decode(bytes.subarray(from,from+(1<<24)),{stream:true})
    let start=0
    for(let i=0;i<text.length;i++){
      const ch=text.charCodeAt(i)
      // A doubled quote closes and reopens the cell. No column used here holds one.
      if(ch===34){cell+=text.slice(start,i);start=i+1;quoted=!quoted}
      else if(!quoted&&(ch===44||ch===10||ch===13)){
        cell+=text.slice(start,i);start=i+1
        if(ch===44){cells.push(cell);cell=''}
        else if(cells.length||cell)line()
      }
    }
    cell+=text.slice(start)
  }
  if(cells.length||cell)line()
  return out
}
const monthly=(y:number,m:number)=>`${y%100}_0_${m}`
const candidate=async(v:string,since?:number)=>parse(await file(v+'.csv','candidateged/GEDEvent_v'+v+'.csv'),since)
async function latest(since:number){
  const zip=unzipSync(await file('ged.zip','ged/ged261-csv.zip')),seen=new Set<string>()
  const rows=[...parse(Object.values(zip)[0],since)]
  for(const v of ['26_01_26_09','26_0_10','26_0_11'])rows.push(...await candidate(v,since))
  return rows.filter(r=>!seen.has(r.id)&&!!seen.add(r.id))
}

// --- What baseline() would have received on day t, from events dated before it
type Entry={day:number;deaths:number;sources:number}
type Track={id:string;start:number;events:Entry[]}
const tracks=(rows:Row[]):Track[]=>{
  const owner=new Map(catalog.flatMap(c=>c.ids.map(code=>[code,c.id] as const)))
  const found=new Map(catalog.map(c=>[c.id,{id:c.id,start:dayOf(c.start),events:[] as Entry[]}]))
  for(const r of rows){
    const c=r.fighting?found.get(owner.get(r.code)??''):undefined
    if(c&&r.day>=c.start)c.events.push(r)
  }
  return [...found.values()]
}
const MONTH=30
const total=(events:Entry[],from:number,to:number)=>events.reduce((s,e)=>e.day>=from&&e.day<to?s+e.deaths:s,0)
type Input=Conflict&{mentions:number[]}
function inputAt({id,start,events}:Track,t:number):Input{
  const trend=Array<number>(60).fill(0),mentions=Array<number>(60).fill(0)
  for(const e of events)if(e.day>=t-60&&e.day<t){trend[e.day-t+60]++;mentions[e.day-t+60]+=e.sources}
  // Six 30-day months, the last one at the end. Months before the conflict began are absent, not zero.
  const deaths=[6,5,4,3,2,1].filter(n=>start<t-MONTH*(n-1)).map(n=>total(events,t-MONTH*n,t-MONTH*(n-1)))
  return {...catalog.find(c=>c.id===id) as Conflict,id,trend,mentions,deaths,asOf:new Date((t-1)*DAY).toISOString().slice(0,10)}
}

// --- Rules
const sum=(v:number[])=>v.reduce((a,b)=>a+b,0),mean=(v:number[])=>sum(v)/v.length
// The formula in use until 31 December 2026, kept here to compare against. `rise` is its part for change.
const byEvents=(rise:number)=>(c:Input)=>{
  const signal=(v:number[],peak:number)=>{
    const now=sum(v.slice(-30)),before=sum(v.slice(0,30))
    return Math.round(clamp(100*clamp(Math.log1p(now)/Math.log1p(peak))+clamp((now-before)/Math.max(4,before),-1,1)*rise,0,100))
  }
  return Math.round(signal(c.trend,230)*.64+signal(c.mentions,320)*.36)
}
// 1,000 deaths a year, where UCDP begins to call a conflict a war, score 55: the start of High.
const onScale=(deaths:number)=>Math.min(100,55*Math.log1p(deaths)/Math.log1p(1000/12))
const weighted=(v:number[],share:number)=>{
  const w=v.map((_,i)=>share**(v.length-1-i))
  return sum(v.map((n,i)=>n*w[i]))/sum(w)
}
const plain=(share:number)=>(c:Input)=>Math.round(onScale(weighted(c.deaths,share)))
const logs=(share:number)=>(c:Input)=>Math.round(onScale(Math.expm1(weighted(c.deaths.map(Math.log1p),share))))
type Rule={name:string;score:(c:Input)=>number}
const shares=[.3,.4,.5,.6,.7,.8,.9]
const former:Rule={name:'Former formula',score:byEvents(9)}
const flat:Rule={name:'No points for a rise',score:byEvents(0)}
const last:Rule={name:'Last month',score:c=>c.deaths.at(-1)!}
// What the plan chose, and what replaced it after the first run. The reason is in the results.
const planned:Rule={name:'Average of deaths, 0.6',score:plain(.6)}
const chosen:Rule={name:'Average of log deaths, 0.5',score:logs(.5)}
const averages:Rule[]=[...shares.map(s=>({name:'Average of deaths, '+s,score:plain(s)})),...shares.map(s=>({name:'Average of log deaths, '+s,score:logs(s)}))]

// --- Measures
function ranks(v:number[]){
  const order=v.map((_,i)=>i).sort((a,b)=>v[a]-v[b]),out=Array<number>(v.length)
  for(let i=0;i<v.length;){
    let j=i
    while(j+1<v.length&&v[order[j+1]]===v[order[i]])j++
    for(let k=i;k<=j;k++)out[order[k]]=(i+j)/2
    i=j+1
  }
  return out
}
function spearman(x:number[],y:number[]){
  const a=ranks(x),b=ranks(y),ma=mean(a),mb=mean(b)
  return sum(a.map((v,i)=>(v-ma)*(b[i]-mb)))/Math.sqrt(sum(a.map(v=>(v-ma)**2))*sum(b.map(v=>(v-mb)**2)))
}
const band=(score:number)=>['Low','Elevated','High','Critical'].indexOf(level(score).name)
// Of all pairs with different later deaths, how many the levels put in the right order. A shared level counts half.
function pairs(score:number[],after:number[]){
  let right=0,n=0
  for(let i=0;i<score.length;i++)for(let j=0;j<i;j++)if(after[i]!==after[j]){
    const d=(band(score[i])-band(score[j]))*Math.sign(after[i]-after[j])
    n++;right+=d>0?1:d?0:.5
  }
  return right/n
}
let state=0
const random=()=>{state=state+0x6D2B79F5|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const range=(draws:number[])=>{const v=draws.sort((a,b)=>a-b);return [v[Math.floor(v.length*.025)],v[Math.floor(v.length*.975)]] as const}
// Neighboring months share data, so whole blocks of three are drawn.
function overMonths(values:number[],draws=10000){
  state=20261231
  return range(Array.from({length:draws},()=>{
    let s=0
    for(let n=0;n<values.length;){const at=Math.floor(random()*values.length);for(let k=0;k<3&&n<values.length;k++,n++)s+=values[(at+k)%values.length]}
    return s/values.length
  }))
}
type Case={id:string;t:number;input:Input;before:number;after:number;later:number}
type Month=Case[]
const ofMonth=(rule:Rule,m:Month,after=(c:Case)=>c.after)=>spearman(m.map(c=>rule.score(c.input)),m.map(after))
const series=(rule:Rule,months:Month[],after?:(c:Case)=>number)=>months.map(m=>ofMonth(rule,m,after))
const without=(months:Month[],ids:string[])=>months.map(m=>m.filter(c=>!ids.includes(c.id)))
const difference=(a:Rule,b:Rule,months:Month[],after?:(c:Case)=>number)=>{const y=series(b,months,after);return series(a,months,after).map((v,i)=>v-y[i])}
function overConflicts(a:Rule,b:Rule,months:Month[],draws=2000){
  state=20261231
  const ids=[...new Set(months.flat().map(c=>c.id))],scored=months.map(m=>new Map(m.map(c=>[c.id,[a.score(c.input),b.score(c.input),c.after]])))
  return range(Array.from({length:draws},()=>{
    const pick=ids.map(()=>ids[Math.floor(random()*ids.length)])
    return mean(scored.map(m=>{const v=pick.flatMap(id=>{const r=m.get(id);return r?[r]:[]}),y=v.map(r=>r[2]);return spearman(v.map(r=>r[0]),y)-spearman(v.map(r=>r[1]),y)}))
  }))
}

// --- Report
const f3=(n:number)=>n.toFixed(3),signed=(n:number)=>(n<0?'-':'+')+Math.abs(n).toFixed(3)
const between=([a,b]:readonly [number,number])=>signed(a)+' to '+signed(b)
const pct=(n:number)=>Math.round(n*100)+'%'
const heading=(s:string)=>console.log('\n## '+s)
const wide=(s:string)=>s.padEnd(32)
const quantile=(v:number[],q:number)=>{const s=v.slice().sort((a,b)=>a-b);return s[Math.floor((s.length-1)*q)]}
const labelOf=(t:number)=>new Date(t*DAY).toISOString().slice(0,7)
const casesAt=(from:Track[],t:number,truth=from):Month=>from.flatMap((c,i)=>c.start>t-MONTH?[]:[{id:c.id,t,input:inputAt(c,t),
  before:total(truth[i].events,t-MONTH,t),after:total(truth[i].events,t,t+MONTH),later:total(truth[i].events,t+MONTH,t+2*MONTH)}])
const versus=(a:Rule,b:Rule,set:Month[],after?:(c:Case)=>number)=>{
  const d=difference(a,b,set,after)
  return signed(mean(d))+' ('+between(overMonths(d))+'), better in '+d.filter(x=>x>0).length+' of '+d.length
}
const rules=[former,flat,last,planned,chosen]
function compareRules(set:Month[],after?:(c:Case)=>number,list=rules){
  for(const r of list)console.log(wide(r.name),f3(mean(series(r,set,after))),r===former?'':'  minus former '+versus(r,former,set,after))
}

async function load(){
  const rows=await latest(dayOf('2021-12-01')),all=tracks(rows)
  // The input rebuilt for the end of the archive must be the committed archive.
  for(const c of all){
    const made=inputAt(c,end),kept=catalog.find(k=>k.id===c.id)! as {trend:number[];mentions?:number[];deaths?:number[]}
    for(const key of ['trend','mentions','deaths'] as const)if(kept[key]&&String(made[key])!==String(kept[key]))throw Error('The rebuilt '+key+' of '+c.id+' differs from the catalog')
  }
  console.log('The input rebuilt for '+labelOf(end)+' equals the committed catalog for '+all.length+' conflicts.')
  return {rows,all}
}
const end=dayOf(catalog[0].asOf)+1

async function compare(){
  const {rows,all}=await load(),starts:number[]=[]
  for(let y=2023,m=0;y<2026||m<=10;m===11?(y++,m=0):m++)starts.push(Date.UTC(y,m,1)/DAY)
  const months=starts.map(t=>casesAt(all,t)),every=months.flat(),split=starts.indexOf(dayOf('2025-01-01'))
  const choice=months.slice(0,split),judged=months.slice(split)
  console.log(every.length+' conflict-months, '+months.length+' month starts, '+Math.min(...months.map(m=>m.length))+' to '+Math.max(...months.map(m=>m.length))+' conflicts in each.')

  heading('Choice, '+choice.length+' month starts of 2023-2024')
  const tried=averages.map(rule=>({rule,value:mean(series(rule,choice))})),best=Math.max(...tried.map(r=>r.value))
  for(const r of tried)console.log(wide(r.rule.name),f3(r.value))
  const near=tried.filter(r=>r.value>=best-.005),share=(r:Rule)=>Number(r.name.split(', ')[1]),isPlain=(r:Rule)=>r.name.startsWith('Average of deaths')
  const pick=(v:typeof tried)=>v.slice().sort((a,b)=>Math.abs(share(a.rule)-.5)-Math.abs(share(b.rule)-.5)||b.value-a.value)[0].rule.name
  if(pick(near.filter(r=>isPlain(r.rule)))!==planned.name||pick(near)!==chosen.name)throw Error('The choice period no longer gives the rules named in this file')
  console.log('By the plan: '+planned.name+'. Without its preference for the plain average: '+chosen.name)
  const site=[former,planned,chosen].find(r=>every.every(c=>baseline(c.input).score===r.score(c.input)))
  console.log('baseline() in escalation.ts gives, in every conflict-month, the score of: '+(site?.name??'none of these rules'))
  const mixed:Rule={name:'64% of it, 36% source count',score:c=>Math.round(chosen.score(c)*.64+Math.round(clamp(100*Math.log1p(sum(c.mentions.slice(-30)))/Math.log1p(320),0,100))*.36)}

  const periods=[['2023-2024',choice],['January 2025 to November 2026',judged],['All 47 months',months]] as const
  for(const [name,set] of periods){
    heading(name+': mean rank correlation with deaths of the next 30 days')
    compareRules(set,undefined,[...rules,mixed])
  }

  heading('What decides, January 2025 to November 2026')
  const ids=[...new Set(judged.flat().map(c=>c.id))],weight=new Map(ids.map(id=>[id,sum(judged.flat().filter(c=>c.id===id).map(c=>c.after))]))
  const largest=ids.slice().sort((a,b)=>weight.get(b)!-weight.get(a)!),part=(n:number)=>pct(sum(largest.slice(0,n).map(id=>weight.get(id)!))/sum([...weight.values()]))
  const ordered=(r:Rule)=>judged.map(m=>pairs(m.map(c=>r.score(c.input)),m.map(c=>c.after)))
  for(const r of [planned,chosen]){
    console.log(r.name)
    console.log('  1. Minus former '+versus(r,former,judged)+'. Drawing conflicts: '+between(overConflicts(r,former,judged)))
    const alone=ids.map(id=>[id,mean(difference(r,former,without(judged,[id])))] as const).sort((a,b)=>a[1]-b[1])
    console.log('  2. Leaving out one conflict: '+signed(alone[0][1])+' (without '+alone[0][0]+') to '+signed(alone.at(-1)![1])+' (without '+alone.at(-1)![0]+')')
    for(const n of [3,4])console.log('     Without '+largest.slice(0,n).join(', ')+' ('+part(n)+' of deaths): '+versus(r,former,without(judged,largest.slice(0,n))))
    console.log('  3. Minus last month '+versus(r,last,judged))
    const a=ordered(r),b=ordered(former),d=a.map((v,i)=>v-b[i])
    console.log('  4. Pairs the levels put in order: '+f3(mean(a))+', former '+f3(mean(b))+', difference '+signed(mean(d))+' ('+between(overMonths(d))+')')
  }
  heading('January 2025 to November 2026 without '+largest.slice(0,4).join(', '))
  compareRules(without(judged,largest.slice(0,4)))

  heading('Later deaths by level, January 2025 to November 2026')
  for(const r of [former,chosen]){
    console.log(r.name)
    for(const b of [3,2,1,0]){
      const v=judged.flat().filter(c=>band(r.score(c.input))===b).map(c=>c.after)
      if(v.length)console.log('  '+['Low','Elevated','High','Critical'][b].padEnd(9),String(v.length).padStart(4)+' conflict-months, median',quantile(v,.5),'deaths, middle half',quantile(v,.25)+' to '+quantile(v,.75)+', at a rate of 1,000 a year or more in',pct(v.filter(n=>n>=1000/12).length/v.length))
    }
  }
  heading('Critical in all 47 months')
  for(const r of [former,chosen])console.log(wide(r.name),ids.filter(id=>every.filter(c=>c.id===id).every(c=>band(r.score(c.input))===3)).join(', ')||'none')

  heading('Do deaths go up after the score moves by 5 or more? Months with at least 25 deaths in the 60 days around the date')
  for(const [name,set] of periods.slice(1))for(const r of [former,chosen]){
    const moves=set.flat().flatMap(c=>{
      const prior=months[starts.indexOf(c.t)-1]?.find(p=>p.id===c.id)
      return prior&&c.before+c.after>=25?[{move:r.score(c.input)-r.score(prior.input),up:c.after>c.before}]:[]
    })
    const say=(label:string,v:typeof moves)=>{const n=v.filter(m=>m.up).length;return 'after '+label+' '+n+' of '+v.length+' ('+pct(n/v.length)+')'}
    console.log(name+', '+r.name+': '+[say('a rise',moves.filter(m=>m.move>=5)),say('a fall',moves.filter(m=>m.move<=-5)),say('neither',moves.filter(m=>Math.abs(m.move)<5))].join(', '))
  }

  heading('Sudden rises, all months: mean place in the monthly order (0 lowest, 100 highest)')
  const place=(m:Month,value:(c:Case)=>number)=>{const r=ranks(m.map(value));return new Map(m.map((c,i)=>[c.id,100*r[i]/(m.length-1)]))}
  const jumps:[string,(c:Case)=>boolean][]=[['Last 30 days at 3 times the months before, 25 deaths or more',c=>c.before>=25&&c.input.deaths.length>1&&c.before>=3*mean(c.input.deaths.slice(0,-1))],
    ['Next 30 days at 3 times the last 30, 25 deaths or more',c=>c.after>=25&&c.after>=3*c.before]]
  for(const [name,test] of jumps){
    const found=months.flatMap(m=>{
      const maps=[place(m,c=>c.after),...rules.map(r=>place(m,c=>r.score(c.input)))]
      return m.filter(test).map(c=>maps.map(p=>p.get(c.id)!))
    })
    console.log(name+' ('+found.length+' cases): '+['By later deaths',...rules.map(r=>r.name)].map((n,i)=>n+' '+Math.round(mean(found.map(v=>v[i])))).join(' | '))
  }

  heading('Deaths of days 31 to 60, January 2025 to October 2026')
  compareRules(judged.slice(0,-1),c=>c.later)

  const issues:{t:number;rows:Row[]}[]=[]
  for(let y=2022,m=7;y<2026||m<=11;m===12?(y++,m=1):m++)issues.push({t:Date.UTC(y,m,1)/DAY,rows:await candidate(monthly(y,m))})
  const early=starts.map(t=>{
    const known=new Map<string,Row>()
    for(const i of issues)if(i.t<=t)for(const r of i.rows)if(r.day<t)known.set(r.id,r)
    return casesAt(tracks([...known.values()]),t,all)
  })
  heading('Input as UCDP first published it, 2023-2024')
  compareRules(early.slice(0,split))
  heading('Input as UCDP first published it, January 2025 to November 2026')
  compareRules(early.slice(split))

  const byCode=Map.groupBy(rows.filter(r=>r.state),r=>r.code)
  const open=starts.map(t=>casesAt([...byCode].flatMap(([id,events])=>total(events,t-365,t)<25?[]:[{id,start:Math.min(...events.filter(e=>e.day>=t-365).map(e=>e.day)),events}]),t))
  for(const [name,set] of [['2023-2024',open.slice(0,split)],['January 2025 to November 2026',open.slice(split)]] as const){
    heading('Every state-based UCDP conflict with 25 deaths in the 12 months before each date, '+name+', '+mean(set.map(m=>m.length)).toFixed(0)+' conflicts a month')
    compareRules(set)
  }

  heading('Archive scores now, from data through '+catalog[0].asOf)
  for(const c of all){
    const input=inputAt(c,end),a=former.score(input),b=chosen.score(input)
    console.log(c.id.padEnd(22)+input.deaths.join(', ').padEnd(36)+(a+' '+level(a).name).padEnd(12)+' > '+b+' '+level(b).name)
  }
  heading('Month by month')
  console.log('month    '+rules.map(r=>r.name).join(' | '))
  const table=months.map(m=>({month:labelOf(m[0].t),conflicts:m.length,values:rules.map(r=>ofMonth(r,m))}))
  for(const r of table)console.log(r.month,' ',r.values.map(f3).join('  '),' ',r.conflicts+' conflicts')
  const out=option('--months')
  if(out)writeFileSync(out,JSON.stringify({rules:rules.map(r=>r.name),months:table})+'\n')
}

// --- Scores saved before the deaths are known
type Saved={saved:string;through:string;rules:string[];conflicts:{id:string;codes:string[];scores:number[]}[]}
async function freeze(path:string){
  const {all}=await load(),at=option('--at'),t=at?dayOf(at):end,kept=[chosen,planned,former,last]
  const saved:Saved={saved:new Date().toISOString().slice(0,10),through:new Date((t-1)*DAY).toISOString().slice(0,10),rules:kept.map(r=>r.name),
    conflicts:all.filter(c=>c.start<=t-MONTH).map(c=>{const input=inputAt(c,t);return {id:c.id,codes:catalog.find(k=>k.id===c.id)!.ids,scores:kept.map(r=>r.score(input))}})}
  const {conflicts,...rest}=saved
  writeFileSync(path,JSON.stringify(rest).slice(0,-1)+',"conflicts":[\n'+conflicts.map(c=>JSON.stringify(c)).join(',\n')+'\n]}\n')
  console.log('Saved '+conflicts.length+' conflicts from data through '+saved.through+' in '+path)
}
async function score(path:string,month:string){
  const saved=JSON.parse(readFileSync(path,'utf8')) as Saved,[y,m]=month.split('-').map(Number)
  if(month<=saved.through.slice(0,7))throw Error('These scores already used '+month)
  const rows=(await candidate(monthly(y,m))).filter(r=>r.fighting&&labelOf(r.day)===month)
  const deaths=saved.conflicts.map(c=>sum(rows.filter(r=>c.codes.includes(r.code)).map(r=>r.deaths)))
  console.log('Scores saved on '+saved.saved+' from data through '+saved.through+', against '+sum(deaths)+' deaths in '+month+' in '+saved.conflicts.length+' conflicts')
  saved.rules.forEach((name,i)=>console.log(wide(name),f3(spearman(saved.conflicts.map(c=>c.scores[i]),deaths))))
  console.log('\n'+'conflict'.padEnd(22)+'deaths  '+saved.rules.join(' | '))
  saved.conflicts.map((c,i)=>({...c,deaths:deaths[i]})).sort((a,b)=>b.deaths-a.deaths).forEach(c=>console.log(c.id.padEnd(22)+String(c.deaths).padEnd(8)+c.scores.join(' | ')))
}
const toFreeze=option('--freeze'),toScore=option('--score')
if(toScore)await score(toScore,process.argv[process.argv.indexOf('--score')+2])
else if(toFreeze)await freeze(toFreeze)
else await compare()
