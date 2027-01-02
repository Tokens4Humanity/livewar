import type {GeoJSONSource,Map as MapGL} from 'maplibre-gl'
import type {MultiPolygon,Polygon,Position} from 'geojson'
import inside from '@turf/boolean-point-in-polygon'
import type {LonLat} from '../../../shared/types'
import type {RegionalSymbol} from '../../../shared/regional'
import {clamp} from '../../../shared/time'
import {land} from '../countryShapes'
import type {Glyph} from './flight'

export async function countryLabel(map:MapGL,code:string){
  const data=await map.getSource<GeoJSONSource>('names')?.getData()
  if(data?.type!=='FeatureCollection')return
  const point=data.features.find(f=>f.properties?.code===code.toUpperCase())?.geometry
  if(point?.type==='Point')return point.coordinates as LonLat
}

// Re-space a closed contour by length so detailed coastlines and straight
// borders pass at the same speed. Both ends of the loop share a tangent.
const area=(ring:Position[])=>Math.abs(ring.reduce((s,[x,y],i)=>i?s+x*ring[i-1][1]-y*ring[i-1][0]:s,0))
function spaced(ring:Position[],scale:number,n:number){
  const lengths=[0]
  for(let i=0;i<ring.length;i++){
    const [x,y]=ring[i],[u,v]=ring[(i+1)%ring.length]
    lengths.push(lengths[i]+Math.hypot((u-x)*scale,v-y))
  }
  let edge=0
  return Array.from({length:n},(_,i):LonLat=>{
    const d=i*lengths.at(-1)!/n
    while(lengths[edge+1]<=d&&edge<ring.length-1)edge++
    const a=ring[edge],b=ring[(edge+1)%ring.length]
    const f=(d-lengths[edge])/(lengths[edge+1]-lengths[edge]||1)
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
  })
}

// A display contour derived solely from the country's largest land polygon.
// Smooth the coastline and inset it a little. No bases, cities, flight data
// or report coordinates enter this illustration or get stored as a route.
export function countryContour(geometry:Polygon|MultiPolygon){
  const rings=geometry.type==='Polygon'?[geometry.coordinates[0]]:geometry.coordinates.map(p=>p[0])
  const ring=rings.reduce((a,b)=>area(a)>area(b)?a:b)
  const scale=Math.cos(ring.reduce((s,p)=>s+p[1],0)/ring.length*Math.PI/180)
  const n=256,points=spaced(ring,scale,n)
  const center=points.reduce<LonLat>((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0])
  const weights=Array.from({length:41},(_,i)=>Math.exp(-.5*((i-20)/7)**2))
  const total=weights.reduce((a,b)=>a+b,0)
  const smooth=points.map((_,i):LonLat=>{
    let x=0,y=0
    for(let k=0;k<weights.length;k++){
      const p=points[(i+k-20+n)%n]
      x+=p[0]*weights[k];y+=p[1]*weights[k]
    }
    return [.93*x/total+.07*center[0],.93*y/total+.07*center[1]]
  })
  // Smoothing can cut a corner across a concave border. Pull only those
  // bends inward, easing the adjustment into both adjacent straight runs.
  const mainland:Polygon={type:'Polygon',coordinates:[ring]}
  const inset=(p:LonLat,d:number):LonLat=>[p[0]+(center[0]-p[0])*d,p[1]+(center[1]-p[1])*d]
  for(let pass=0;pass<3;pass++){
    const shifts=new Float32Array(n)
    let changed=false
    for(let i=0;i<n;i++){
      if(inside(smooth[i],mainland))continue
      for(let d=.02;d<=.36;d+=.02){
        if(!inside(inset(smooth[i],d),mainland))continue
        for(let j=-12;j<=12;j++){
          const k=(i+j+n)%n
          shifts[k]=Math.max(shifts[k],(d+.035)*(.5+.5*Math.cos(Math.PI*j/12)))
        }
        changed=true
        break
      }
    }
    if(!changed)break
    for(let i=0;i<n;i++)smooth[i]=inset(smooth[i],shifts[i])
  }
  return spaced(smooth,scale,n)
}
export async function outlineOf(code:string){
  const feature=(await land()).features.find(f=>f.properties?.code===code)
  return feature&&countryContour(feature.geometry)
}
export function contourFrame(ring:LonLat[],elapsed:number,small:boolean){
  const t=(.19+elapsed/(small?7400:9400))%1
  const at=(s:number):[number,number,number]=>{
    const i=((s+1)%1)*ring.length,k=Math.floor(i),f=i-k,a=ring[k],b=ring[(k+1)%ring.length]
    return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,0]
  }
  const pos=at(t)
  const scale=Math.cos(pos[1]*Math.PI/180)
  const heading=(s:number)=>{
    const a=at(s-.007),b=at(s+.007)
    return Math.atan2(b[1]-a[1],(b[0]-a[0])*scale)*180/Math.PI
  }
  const turn=(heading(t+.015)-heading(t-.015)+540)%360-180
  // Leave only a fading wake. Drawing a full, stationary line would look
  // like a new boundary or a documented route.
  const path=Array.from({length:49},(_,i)=>at(t-(48-i)/256))
  const timestamps=path.map((_,i)=>(i-48)*29/48)
  return {pos,angle:heading(t),bank:clamp(turn*.7,-24,24),path,timestamps,progress:t}
}

export function regionGlyph(map:MapGL,anchor:LonLat,ring:LonLat[]|undefined,item:RegionalSymbol,button:HTMLButtonElement,
                            small:boolean,elapsed:number,chosen:boolean):Glyph|undefined{
  const zoom=map.getZoom()
  if(zoom>7||zoom<2.6)return
  const p=map.project(anchor)
  const {clientWidth:w,clientHeight:h}=map.getContainer()
  if(!Number.isFinite(p.x+p.y)||p.x<0||p.y<0||p.x>w||p.y>h)return
  const surface=map.unproject(p)
  if(Math.abs(surface.lat-anchor[1])>.05||Math.abs(surface.lng-anchor[0])>.05)return
  const jet=item.model==='airforce'
  if(button.dataset.model!==item.model||button.dataset.event!==item.event.id||button.title!==item.event.title+' · Illustrative symbol'){
    button.textContent=item.country+' · Regional report'
    button.dataset.model=item.model
    button.dataset.event=item.event.id
    button.title=item.event.title+' · Illustrative symbol'
  }
  // Reuse the country label's own footprint so nearby cities stay readable.
  const transform='translate3d('+Math.round(p.x)+'px, '+Math.round(p.y+(jet&&ring?0:38))+'px, 0px) translate(-50%, -50%)'
  if(button.style.transform!==transform)button.style.transform=transform
  const still=map.unproject([p.x,p.y-21])
  const frame=jet&&ring?contourFrame(ring,elapsed,small):{
    pos:[still.lng,still.lat,0] as Glyph['pos'],angle:30,bank:0,progress:0,path:[],timestamps:[]}
  return {e:item.event,visual:item.model,...frame,size:(small?13:18)*(chosen?1.12:1),air:true,chosen}
}
