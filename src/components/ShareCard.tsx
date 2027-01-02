import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Copy,Download,Link2,Check} from 'lucide-react'
import type {FeatureCollection,MultiPolygon,Polygon} from 'geojson'
import type {Conflict,WarEvent} from '../../shared/types'
import {conciseHeadline} from '../../shared/briefing'
import {route,site} from '../../shared/routes'
import {atUTC,dateOf,eventDate} from '../../shared/time'
import {isClaim,statusNames} from '../../shared/insight'
import {Dialog} from './Dialog'
import {openingEvent} from '../simulation/airOpening'

const W=1200,H=630
let countries:Promise<FeatureCollection<Polygon|MultiPolygon>>|null=null
// The map already downloaded this file, so the card reads it from the cache.
const land=()=>countries??=fetch('/maps/countries.geojson',{signal:AbortSignal.timeout(12000)}).then(async r=>{
  if(!r.ok)throw Error('Map unavailable')
  const data:FeatureCollection<Polygon|MultiPolygon>=await r.json()
  if(!data.features?.length)throw Error('Map empty')
  return data
}).catch(error=>{countries=null;throw error})
export function eventLink(c:Conflict,e:WarEvent){
  const params=new URLSearchParams({event:e.id})
  if(!openingEvent(e)&&(c.mode==='archive'||e.status==='dataset'||e.status==='candidate'||e.status==='reconstruction')){
    params.set('t',String(e.timestamp))
    if(e.theater&&c.views?.some(v=>v.id===e.theater))params.set('view',e.theater)
  }
  return site+route(c)+'?'+params
}
function wrap(ctx:CanvasRenderingContext2D,text:string,width:number){
  const lines:string[]=[]
  let line=''
  for(const word of text.split(/\s+/)){
    const next=line?line+' '+word:word
    if(ctx.measureText(next).width>width&&line){lines.push(line);line=word}else line=next
  }
  if(line)lines.push(line)
  return lines
}
async function draw(c:Conflict,e:WarEvent){
  const [data]=await Promise.all([land(),document.fonts.ready])
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  // Theme colors when the page defines them, otherwise the current dark palette.
  const fallback:Record<string,string>={panel:'#0e141e',text:'#f1f4f9',muted:'#9ba6b7',faint:'#7d899d',line:'#ffffff16',border:'#ffffff24',
    land:'#1d2633',ocean:'#0a1019',high:'#e0b44a'}
  const css=getComputedStyle(document.documentElement),tone=(name:string)=>css.getPropertyValue('--'+name).trim()||fallback[name]
  const sans=getComputedStyle(document.body).fontFamily,mono=tone('mono')||'ui-monospace,Consolas,monospace'
  const ctx=canvas.getContext('2d',{alpha:false})!
  ctx.fillStyle=tone('panel');ctx.fillRect(0,0,W,H)
  // Locator map: a plain projection around the event, about 12 degrees across.
  const box=560,[lon,lat]=e.coordinates??c.center,k=Math.cos(lat*Math.PI/180),span=12,scale=box/span
  const P=([x,y]:number[])=>[box/2+(x-lon)*k*scale,H/2-(y-lat)*scale]
  ctx.save();ctx.beginPath();ctx.rect(0,0,box,H);ctx.clip()
  ctx.fillStyle=tone('ocean');ctx.fillRect(0,0,box,H)
  ctx.lineWidth=1.2;ctx.fillStyle=tone('land');ctx.strokeStyle=tone('border')
  for(const f of data.features){
    const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates
    ctx.beginPath()
    for(const poly of polys)for(const ring of poly){
      if(!ring.some(([x,y])=>Math.abs(x-lon)<span*1.6/k&&Math.abs(y-lat)<span))continue
      ring.forEach((pt,i)=>{const [x,y]=P(pt);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)})
      ctx.closePath()
    }
    ctx.fill('evenodd');ctx.stroke()
  }
  const [x,y]=P([lon,lat])
  if(e.coordinates){
    if(e.precisionKm){
      ctx.setLineDash([6,6]);ctx.strokeStyle=tone('text');ctx.lineWidth=1.5
      ctx.beginPath();ctx.arc(x,y,Math.max(16,e.precisionKm/111*scale),0,Math.PI*2);ctx.stroke();ctx.setLineDash([])
    }
    ctx.fillStyle=tone('text');ctx.beginPath();ctx.moveTo(x,y-13);ctx.lineTo(x+13,y);ctx.lineTo(x,y+13);ctx.lineTo(x-13,y);ctx.closePath();ctx.fill()
  }
  ctx.restore()
  ctx.fillStyle=tone('line');ctx.fillRect(box,0,1,H)
  // Text column
  const left=box+56,width=W-left-56
  const outlets=e.assessment?.publishers??e.assessment?.independent??e.source_urls.length
  const status=isClaim(e)?statusNames[e.status]:e.status==='dataset'?(e.id.startsWith('cnmh-')?'CNMH record':'UCDP record'):e.status==='candidate'?'UCDP candidate':'Reconstruction'
  ctx.textBaseline='top';ctx.fillStyle=e.status==='disputed'?tone('high'):tone('muted')
  ctx.font='500 22px '+mono
  ctx.fillText(status+(outlets?' · '+outlets+(outlets===1?' source':' sources'):''),left,64)
  ctx.fillStyle=tone('text');ctx.font='650 46px '+sans
  const lines=wrap(ctx,conciseHeadline(e.title),width)
  if(lines.length>4){
    lines.length=4
    while(ctx.measureText(lines[3]+'…').width>width)lines[3]=lines[3].slice(0,-1)
    lines[3]+='…'
  }
  lines.forEach((l,i)=>ctx.fillText(l,left,112+i*56,width))
  let row=112+lines.length*56+30
  const facts:[string,string][]=[['Date',eventDate(e)]]
  if(e.place)facts.push(['Where',e.place])
  if(e.coordinates&&e.precisionKm)facts.push(['Precision','about '+e.precisionKm+' km'])
  for(const [name,value] of facts){
    ctx.font='400 20px '+mono;ctx.fillStyle=tone('faint');ctx.fillText(name,left,row)
    ctx.font='500 25px '+sans;ctx.fillStyle=tone('text');ctx.fillText(value,left+140,row-3,width-140)
    row+=40
  }
  ctx.fillStyle=tone('line');ctx.fillRect(left,H-104,width,1)
  ctx.fillStyle=tone('text');ctx.font='700 30px '+sans;ctx.fillText('LIVEWAR',left,H-80)
  ctx.font='400 18px '+mono;ctx.fillStyle=tone('muted')
  const stamp=dateOf(Date.now(),true)+' '+atUTC(Date.now())+' UTC'
  ctx.fillText(stamp,W-56-ctx.measureText(stamp).width,H-72)
  ctx.fillText('livewar.org · '+c.name,left,H-40,width)
  const png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(
    blob=>blob?.size?resolve(blob):reject(Error('No image')),'image/png'))
  return {canvas,png}
}
// A 1200 × 630 image of one event. It always carries the status, source count and date.
export function ShareCard({c,e,close}:{c:Conflict;e:WarEvent;close:()=>void}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const [done,setDone]=useState('')
  const [attempt,retry]=useState(0)
  const [result,setResult]=useState<{event:WarEvent;png:Blob|null}|null>(null)
  const png=result?.event===e?result.png:undefined
  useEffect(()=>{
    let active=true
    // Export exactly the same completed image that was drawn for the preview.
    draw(c,e).then(image=>{
      if(!active)return
      canvas.current!.getContext('2d')!.drawImage(image.canvas,0,0)
      setResult({event:e,png:image.png})
    }).catch(()=>{if(active)setResult({event:e,png:null})})
    return ()=>{active=false}
  },[c,e,attempt])
  const flash=(what:string)=>{setDone(what);setTimeout(()=>setDone(''),1600)}
  const copyImage=async()=>{
    if(!png)return
    try{await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);flash('image')}catch{flash('fail')}
  }
  const copyLink=async()=>{try{await navigator.clipboard.writeText(eventLink(c,e));flash('link')}catch{flash('fail')}}
  const save=()=>{
    if(!png)return
    const url=URL.createObjectURL(png),a=document.createElement('a')
    a.href=url;a.download='livewar-'+e.id+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return createPortal(<Dialog title="Share event" className="share-sheet" onClose={close}>
      <div className="share-preview">
        <canvas ref={canvas} width={W} height={H} hidden={!png} aria-label={e.title}/>
        {!png&&<div role="status">{png===null?<>Image unavailable. <button className="link" onClick={()=>{setResult(null);retry(n=>n+1)}}>Try again</button></>:'Preparing image…'}</div>}
      </div>
      <div className="share-actions">
        <button className="solid" disabled={!png} onClick={copyImage}>{done==='image'?<Check size={15}/>:<Copy size={15}/>}Copy image</button>
        <button onClick={copyLink}>{done==='link'?<Check size={15}/>:<Link2 size={15}/>}Copy event link</button>
        <button disabled={!png} onClick={save}><Download size={15}/>Download PNG</button>
        {done==='fail'&&<small role="status">This browser blocked the clipboard.</small>}
      </div>
  </Dialog>,document.body)
}
