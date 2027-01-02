import type {DeliveryMode} from '../shared/alerts'
export type Job=
  | {kind:'poll';id:string;tick:number}
  | {kind:'translate'}
  | {kind:'countries'}
  | {kind:'aviation'}
  | {kind:'rollup';tick:number}
  | {kind:'bundle';id:string}
  | {kind:'review';id:string}
  | {kind:'alerts';at:number;after?:string}
  | {kind:'deliver';id:string}
export interface Env {
  ASSETS:Fetcher; DB:D1Database; SNAPSHOTS:R2Bucket; POLL:Queue<Job>
  STREAM:DurableObjectNamespace; EMAIL?:SendEmail
  AI?:Ai; TRANSLATION_DAILY_LIMIT?:string
  LIVE_FEEDS:string; PUBLIC_ORIGIN:string; EMAIL_DELIVERY:DeliveryMode; EMAIL_FROM:string
  DAILY_EMAIL_LIMIT:string; ALERT_SECRET?:string; OPENAI_API_KEY?:string; OPENAI_MODEL:string; AI_DAILY_REQUEST_LIMIT?:string
  ACLED_EMAIL?:string; ACLED_PASSWORD?:string; LOCAL_DEV?:string
}
export type Context={Bindings:Env}
export const isLocal=(env:Env)=>env.LOCAL_DEV==='true'&&/^http:\/\/(?:127\.0\.0\.1|localhost)(:\d+)?$/.test(env.PUBLIC_ORIGIN)
export const stmt=(env:Env,sql:string,...args:unknown[])=>env.DB.prepare(sql).bind(...args)
export async function batch(env:Env,statements:D1PreparedStatement[]){
  for(let i=0;i<statements.length;i+=65)await env.DB.batch(statements.slice(i,i+65))
}
export function json(data:unknown,status=200,headers:Record<string,string>={}){
  return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}})
}
export const bytes=(s:string)=>new TextEncoder().encode(s)
export const hex=(data:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(data),n=>n.toString(16).padStart(2,'0')).join('')
export async function fingerprint(text:string){
  return hex(await crypto.subtle.digest('SHA-256',bytes(text))).slice(0,40)
}
export async function readBody(response:Request|Response,max:number){
  if(Number(response.headers.get('content-length'))>max)throw new Error('Body too large')
  const reader=response.body?.getReader()
  if(!reader)return new Uint8Array(0)
  const chunks:Uint8Array[]=[]
  let total=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    total+=value.byteLength
    if(total>max){await reader.cancel();throw new Error('Body too large')}
    chunks.push(value)
  }
  const output=new Uint8Array(total)
  let n=0
  for(const block of chunks){output.set(block,n);n+=block.byteLength}
  return output
}
export const textBody=async(r:Request|Response,max:number)=>new TextDecoder().decode(await readBody(r,max))

