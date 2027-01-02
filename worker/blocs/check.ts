import {blocs} from '../../shared/blocs'
import {world} from '../../shared/forces'
import {DAY} from '../../shared/types'
import {applyChanges,review,settle,wikidata,type BlocUpdates,type Change,type Check,type Page,type Statement} from '../../shared/membership'
import {type Env,batch,stmt,textBody} from '../env'
type Get=(url:string)=>Promise<Response>
const get:Get=url=>fetch(url,{headers:{Accept:'text/html,application/sparql-results+json','User-Agent':'LiveWar/0.1 (https://livewar.org)'},signal:AbortSignal.timeout(30000)})
// Names official pages use that differ from the English short name.
const aliases:Record<string,string[]>={
  ae:['UAE'],ag:['Antigua and Barbuda'],ba:['Bosnia and Herzegovina'],bn:['Brunei Darussalam','Brunei'],bs:['The Bahamas'],
  cd:['Democratic Republic of the Congo','Democratic Republic of Congo','DR Congo','DRC'],
  cg:['Republic of the Congo','Republic of Congo','Congo Republic','Congo'],ci:["Côte d'Ivoire","Cote d'Ivoire",'Ivory Coast'],
  cv:['Cabo Verde','Cape Verde'],cz:['Czech Republic','Czechia'],eh:['Sahrawi Arab Democratic Republic','Sahrawi Republic','Western Sahara'],
  gb:['United Kingdom','Britain'],gm:['The Gambia','Gambia'],gw:['Guinea-Bissau','Guinea Bissau'],kg:['Kyrgyz Republic','Kyrgyzstan'],
  kn:['Saint Kitts and Nevis','St Kitts and Nevis'],kr:['Republic of Korea','South Korea'],la:['Lao PDR','Laos'],lc:['Saint Lucia','St Lucia'],
  mk:['North Macedonia'],mm:['Myanmar','Burma'],ps:['State of Palestine','Palestine'],ru:['Russian Federation'],
  st:['São Tomé and Príncipe','Sao Tome and Principe'],sy:['Syrian Arab Republic'],sz:['Eswatini','Swaziland'],tl:['Timor-Leste','East Timor'],
  tr:['Türkiye','Turkiye','Turkey'],tt:['Trinidad and Tobago'],tz:['United Republic of Tanzania','Tanzania'],us:['United States of America','USA'],
  vc:['Saint Vincent and the Grenadines','St Vincent and the Grenadines'],vn:['Viet Nam','Vietnam']
}
const display=new Intl.DisplayNames(['en'],{type:'region'})
const clean=(text:string)=>text.normalize('NFC').replace(/[’‘]/g,"'").replace(/\s+/g,' ')
// Longer names first, and each match is blanked, so "Niger" is not found inside
// "Nigeria" nor "Guinea" inside "Equatorial Guinea".
const names=[...world].flatMap(code=>[display.of(code.toUpperCase())!,...aliases[code]??[]].map(name=>({code,name:clean(name)})))
  .sort((a,b)=>b.name.length-a.name.length)
  .map(({code,name})=>({code,pattern:new RegExp('(?<![\\p{L}\\-])'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\-])','gu')}))
const entities:Record<string,string>={amp:'&',nbsp:' ',rsquo:"'",lsquo:"'",apos:"'",quot:'"',ocirc:'ô',eacute:'é',iacute:'í',atilde:'ã',uuml:'ü'}
export function namedIn(html:string){
  let text=clean(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')
    .replace(/&(#\d+|[a-z]+);/gi,(all,e:string)=>e[0]==='#'?String.fromCodePoint(Number(e.slice(1))):entities[e.toLowerCase()]??all))
  const found=new Set<string>()
  for(const {code,pattern} of names)text=text.replace(pattern,m=>{found.add(code);return ' '.repeat(m.length)})
  return [...found]
}
const query=`SELECT ?org ?code ?start ?end WHERE {
  VALUES ?org {${Object.values(wikidata).map(id=>'wd:'+id).join(' ')}}
  ?c p:P463 ?s . ?s ps:P463 ?org; wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank)
  ?c wdt:P297 ?code . OPTIONAL{?s pq:P580 ?start} OPTIONAL{?s pq:P582 ?end}
}`
type Binding={org:{value:string};code:{value:string};start?:{value:string};end?:{value:string}}
const yearOf=(v?:{value:string})=>v?Number(v.value.slice(0,4)):undefined
export function parseStatements(body:{results:{bindings:Binding[]}}){
  const byOrg=new Map<string,Statement[]>()
  for(const b of body.results.bindings){
    const org=b.org.value.split('/').pop()!,code=b.code.value.toLowerCase()
    if(!world.has(code))continue
    const from=yearOf(b.start),to=yearOf(b.end)
    byOrg.set(org,[...byOrg.get(org)??[],{code,...(from?{from}:{}),...(to?{to}:{})}])
  }
  return byOrg
}
async function readPage(url:string,request:Get):Promise<Page>{
  try{
    const res=await request(url)
    // PDFs and pages that refuse automated requests cannot be read here.
    if(!res.ok||!/text\/html/i.test(res.headers.get('content-type')??'')){await res.body?.cancel();return null}
    return {named:namedIn(await textBody(res,1_500_000))}
  }catch{return null}
}
type Row={bloc:string;code:string;change:Change['change'];year:number;status:Change['status'];sources:string;found:number;agreed:number|null;checked:number}
const key=(r:{bloc:string;code:string;change:string;year:number})=>[r.bloc,r.code,r.change,r.year].join('|')
// Without Wikidata nothing is compared, so the job fails and the queue retries it.
export async function checkBlocs(env:Env,now:number,request:Get=get){
  const res=await request('https://query.wikidata.org/sparql?format=json&query='+encodeURIComponent(query))
  if(!res.ok)throw new Error('Wikidata HTTP '+res.status)
  const statements=parseStatements(JSON.parse(await textBody(res,2_000_000)))
  const pages=await Promise.all(blocs.map(b=>readPage(b.source.url,request)))
  const before=new Map((await stmt(env,'SELECT * FROM bloc_changes').all<Row>()).results.map(r=>[key(r),r]))
  const year=new Date(now).getUTCFullYear()
  const writes:D1PreparedStatement[]=[]
  blocs.forEach((bloc,i)=>{
    const published=[...before.values()].filter(r=>r.bloc===bloc.id)
    const members=applyChanges(bloc.members,published)
    for(const f of review(bloc,members,statements.get(wikidata[bloc.id])??[],pages[i],year)){
      const row=before.get(key({bloc:bloc.id,...f})),next=settle(f,row,now)
      writes.push(stmt(env,`INSERT INTO bloc_changes(bloc,code,change,year,status,sources,found,agreed,checked) VALUES(?,?,?,?,?,?,?,?,?)
        ON CONFLICT(bloc,code,change,year) DO UPDATE SET status=excluded.status,agreed=excluded.agreed,checked=excluded.checked,
        sources=CASE WHEN bloc_changes.status='published' THEN bloc_changes.sources ELSE excluded.sources END`,
        bloc.id,f.code,f.change,f.year,next.status,JSON.stringify(f.sources),row?.found??now,next.agreed,now))
    }
    writes.push(stmt(env,`INSERT INTO bloc_checks(bloc,checked,official) VALUES(?,?,?)
      ON CONFLICT(bloc) DO UPDATE SET checked=excluded.checked,official=excluded.official`,bloc.id,now,pages[i]?'read':'unreadable'))
  })
  await batch(env,writes)
}
// Published changes, and the pending ones the latest check still reports.
export async function readBlocUpdates(env:Env):Promise<BlocUpdates>{
  const checks=(await stmt(env,'SELECT bloc,checked,official FROM bloc_checks ORDER BY bloc').all<Check>()).results
  const rows=(await stmt(env,`SELECT c.* FROM bloc_changes c JOIN bloc_checks k ON k.bloc=c.bloc
    WHERE c.status='published' OR c.checked=k.checked ORDER BY c.bloc,c.year,c.code`).all<Row>()).results
  return {checks,changes:rows.map(r=>({bloc:r.bloc,code:r.code,change:r.change,year:r.year,status:r.status,sources:JSON.parse(r.sources),found:r.found}))}
}
const checkKey='blocs_check'
export async function scheduleBlocs(env:Env,now:number){
  if(env.LIVE_FEEDS!=='true')return
  const due=await stmt(env,`INSERT INTO system_meta(key,value) VALUES(?,?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE CAST(value AS INTEGER)<=? RETURNING key`,checkKey,String(now),now-DAY).first()
  if(!due)return
  try{await env.POLL.send({kind:'blocs'})}
  catch(error){
    await stmt(env,'DELETE FROM system_meta WHERE key=? AND value=?',checkKey,String(now)).run()
    throw error
  }
}
