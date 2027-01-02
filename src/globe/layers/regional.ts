import type {GeoJSONSource,Map as MapGL} from 'maplibre-gl'
import type {LonLat} from '../../../shared/types'
import type {RegionalSymbol} from '../../../shared/regional'
import type {Glyph} from './flight'

// Use the label on our basemap, never a capital, base, or inferred target.
export async function countryLabel(map:MapGL,code:string){
  const data=await map.getSource<GeoJSONSource>('names')?.getData()
  if(data?.type!=='FeatureCollection')return
  const point=data.features.find(f=>f.properties?.code===code.toUpperCase())?.geometry
  if(point?.type==='Point')return point.coordinates as LonLat
}

// A constant screen-space orbit is a report badge. It has no ground track,
// altitude, route or point to export, and disappears at street/city scale.
export function regionGlyph(map:MapGL,anchor:LonLat,item:RegionalSymbol,button:HTMLButtonElement,
                            small:boolean,elapsed:number,chosen:boolean):Glyph|undefined{
  const zoom=map.getZoom()
  if(zoom>7||zoom<3.6)return
  const p=map.project(anchor)
  const {clientWidth:w,clientHeight:h}=map.getContainer()
  if(!Number.isFinite(p.x+p.y)||p.x<0||p.y<0||p.x>w||p.y>h)return
  const surface=map.unproject(p)
  if(Math.abs(surface.lat-anchor[1])>.05||Math.abs(surface.lng-anchor[0])>.05)return
  const rx=small?39:62,ry=small?24:38
  const jet=item.model==='airforce'
  const theta=jet?elapsed*2*Math.PI/4700-.7:-.75
  const at=(a:number)=>map.unproject([p.x+rx*Math.cos(a),p.y+ry*Math.sin(a)])
  const pos=at(theta),ahead=at(theta+.01)
  const angle=Math.atan2(ahead.lat-pos.lat,(ahead.lng-pos.lng)*Math.cos(pos.lat*Math.PI/180))*180/Math.PI
  if(button.dataset.model!==item.model||button.dataset.event!==item.event.id||button.title!==item.event.title+' · Illustrative symbol'){
    button.textContent=item.country+' · Regional report'
    button.dataset.model=item.model
    button.dataset.event=item.event.id
    button.title=item.event.title+' · Illustrative symbol'
  }
  const transform='translate3d('+p.x+'px, '+(p.y+ry+24)+'px, 0px) translate(-50%, -50%)'
  if(button.style.transform!==transform){
    button.style.transform=transform
    button.style.setProperty('--orbit-x',rx+'px')
    button.style.setProperty('--orbit-y',ry+'px')
  }
  return {e:item.event,visual:item.model,pos:[pos.lng,pos.lat,0],angle,bank:jet?-16:0,progress:0,
    path:[],timestamps:[],size:(small?13:18)*(chosen?1.12:1),air:true,chosen}
}
