import {ScenegraphLayer} from '@deck.gl/mesh-layers'
import type {GeoJSONSource,Map as MapGL} from 'maplibre-gl'
import type {LonLat,WarEvent} from '../../../shared/types'
import type {RegionalSymbol} from '../../../shared/regional'

export async function countryLabel(map:MapGL,code:string){
  const data=await map.getSource<GeoJSONSource>('names')?.getData()
  if(data?.type!=='FeatureCollection')return
  const point=data.features.find(f=>f.properties?.code===code.toUpperCase())?.geometry
  if(point?.type==='Point')return point.coordinates as LonLat
}

// The symbol sits above the country name. Keep it out of the flight, impact
// and unit animation layers. Its original news record stays ungeocoded.
export function regionalMarker(map:MapGL,anchor:LonLat,item:RegionalSymbol,small:boolean,chosen:boolean){
  if(map.getZoom()>7||map.getZoom()<2.6)return
  const p=map.project(anchor)
  const {clientWidth:w,clientHeight:h}=map.getContainer()
  if(!Number.isFinite(p.x+p.y)||p.x<0||p.y<0||p.x>w||p.y>h)return
  const surface=map.unproject(p)
  if(Math.abs(surface.lat-anchor[1])>.05||Math.abs(surface.lng-anchor[0])>.05)return
  const {lng,lat}=map.unproject([p.x,p.y-(small?26:32)])
  const size=(small?13:17)*(chosen?1.12:1)
  return new ScenegraphLayer<WarEvent>({
    id:'models-regional-'+item.model,data:[item.event],scenegraph:'/models/'+item.model+'.glb',
    getPosition:[lng,lat,0],getOrientation:[0,30,90],sizeMinPixels:size,sizeMaxPixels:size,
    pickable:true,_lighting:'pbr',_animations:null,parameters:{depthCompare:'less-equal',depthWriteEnabled:true}
  })
}
