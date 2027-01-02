import {csvParseRows} from 'd3-dsv'
import type {AirspaceNotice,AviationSnapshot} from '../shared/airspace'
import {DAY} from '../shared/types'
import {countries} from '../shared/countries'
import {stmt,textBody,type Env} from './env'
import {userAgent} from './ingestion/feed'

const index='https://www.easa.europa.eu/en/domains/air-operations/czibs'
function date(field:string){
  const match=/^(\d\d)\/(\d\d)\/(\d{4})\b/.exec(field.trim())
  if(!match)return
  const [,day,month,year]=match,t=Date.UTC(+year,+month-1,+day)
  if(new Date(t).toISOString().slice(0,10)===year+'-'+month+'-'+day)return t
}
// The RSS feed lacks status, expiry and revision dates. EASA's own CSV
// contains all three and uses quoted, multi-line fields.
export function parseBulletins(csv:string){
  const [header,...rows]=csvParseRows(csv.replace(/^\uFEFF/,''))
  const fields=['Subject','CZIB number','Issue date','Valid until','Status','Revision','Affected Country']
  if(!header||!fields.every(f=>header.includes(f))||!rows.length)throw Error('Missing EASA bulletin fields')
  const notices:AirspaceNotice[]=[]
  for(const row of rows){
    const [title,number,start,end,status,revision,area]=fields.map(field=>row[header.indexOf(field)]?.trim())
    if(status!=='Active')continue
    const issued=date(start),until=date(end),revised=date(revision)
    if(!issued||!until||until<issued||!title||!area||!/^[a-z0-9 -]{4,45}$/i.test(number))throw Error('Invalid EASA bulletin')
    const url=index+'/'+number.toLowerCase().replaceAll(' ','-')
    for(const country of area.split(',').map(s=>s.trim()).filter(Boolean)){
      notices.push({title,number,issued,revised,until,url,country})
    }
  }
  if(!notices.length&&!rows.some(row=>row[header.indexOf('Status')]==='Withdrawn'))throw Error('Unexpected EASA status')
  return notices
}

export async function refreshAviation(env:Env,now:number){
  if(env.LIVE_FEEDS!=='true')return
  const response=await fetch(index+'/export?page&_format=csv',{headers:{Accept:'text/csv','User-Agent':userAgent},signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('EASA HTTP '+response.status)
  const notices=parseBulletins(await textBody(response,1_000_000))
  const snapshot:AviationSnapshot={checked:now,notices}
  await stmt(env,"INSERT INTO system_meta (key,value) VALUES ('civil_aviation',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE json_extract(system_meta.value,'$.checked')<?",JSON.stringify(snapshot),now).run()
}

export function currentAviation(raw:string|undefined,flags:string[],now:number){
  if(!raw)return
  const {checked,notices}=JSON.parse(raw) as AviationSnapshot
  if(now-checked>30*60000||checked>now)return
  const areas=new Set(flags.map(code=>countries[code]?.name))
  const relevant=notices.filter(n=>areas.has(n.country)&&n.issued<=now&&now<n.until+DAY)
  if(relevant.length)return {checked,notices:relevant}
}
