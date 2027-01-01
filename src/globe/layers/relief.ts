import places from '../../../data/historical/places.json'
import type {Map as MapGL} from 'maplibre-gl'
import type {Conflict,LonLat} from '../../../shared/types'
import {simPlaces} from '../../../data/simulated/campaign'
import {store} from '../../app/store'
import {reliefOpacity,token} from '../theme'
type Corners=[LonLat,LonLat,LonLat,LonLat]
export const names:Record<string,[string,LonLat][]>={
  ...Object.fromEntries(Object.entries(places).map(([id,towns])=>[id,Object.entries(towns) as [string,LonLat][]])),
  strait:simPlaces
}
export function attachRelief(map:MapGL,c:Conflict){
  const clean=new AbortController()
  const labels=names[c.id]
  if(c.views){
    const name=c.id==='ww1'?'borders_1914':c.id==='ww2'?'borders_1938':c.id
    map.addSource('period-borders',{type:'geojson',data:location.origin+'/maps/historical/'+name+'.geojson',tolerance:.48})
    map.addLayer({id:'period-borders',type:'line',source:'period-borders',layout:{visibility:store().toggles.borders?'visible':'none'},
      paint:{'line-color':token('coast'),'line-opacity':.53,'line-width':['interpolate',['linear'],['zoom'],2,.55,5,1.02,8,1.46]}},'countries')
  }
  if(labels){
    map.addSource('replay-places',{type:'geojson',data:{type:'FeatureCollection',features:labels.map(([name,coordinates])=>({type:'Feature',properties:{name},geometry:{type:'Point',coordinates}}))}})
    map.addLayer({id:'replay-names',type:'symbol',source:'replay-places',minzoom:c.views?2.36:4.55,layout:{'text-field':['get','name'],'text-font':['Inter'],'text-size':c.views?['interpolate',['linear'],['zoom'],2.3,10,5,12.5,7,14]:13,'text-radial-offset':1.32,
      // Place the port name above its radar dish at overview zoom.
      ...c.mode==='simulation'?{'text-anchor':['match',['get','name'],'Port Meridian','bottom','top']}:{'text-variable-anchor':['top','bottom','left','right']},
      'text-padding':10},paint:{'text-color':token('text'),'text-halo-color':token('space-bg'),'text-halo-width':1.65}})
  }
  const additions=new Set<string>()
  let areas:Record<string,Corners>={}
  function addRelief(){
    if(clean.signal.aborted||map.getZoom()<5.55||!c.views)return
    for(const [id,coordinates] of Object.entries(areas)){
      if(!id.startsWith(c.id+'-')||additions.has(id))continue
      const center=map.getCenter()
      const [west,north]=coordinates[0],[east,south]=coordinates[2]
      if(center.lat<south-1||center.lat>north+1||center.lng<west-1||center.lng>east+1)continue
      additions.add(id)
      map.addSource('relief-'+id,{type:'image',url:'/maps/relief/'+id+'.webp',coordinates})
      map.addLayer({id:'terrain-'+id,type:'raster',source:'relief-'+id,minzoom:5.5,paint:{'raster-fade-duration':125,'raster-saturation':-.85,'raster-opacity':store().toggles.lights?reliefOpacity():0}},'borders')
    }
  }
  map.on('moveend',addRelief)
  fetch('/maps/relief/index.json',{signal:clean.signal}).then(r=>r.json() as Promise<Record<string,Corners>>).then((lookup)=>{
    if(clean.signal.aborted||!lookup[c.id])return
    map.addSource('local-relief',{type:'image',url:'/maps/relief/'+c.id+'.webp',coordinates:lookup[c.id]})
    map.addLayer({id:'terrain-detail',type:'raster',source:'local-relief',minzoom:3.85,paint:{'raster-fade-duration':120,'raster-saturation':-.85,'raster-opacity':store().toggles.lights?reliefOpacity():0}},'borders')
    areas=lookup
    addRelief()
  }).catch(err=>{if(!clean.signal.aborted)console.warn(err)})
  return ()=>{
    clean.abort()
    map.off('moveend',addRelief)
    for(const id of additions){
      if(map.getLayer('terrain-'+id))map.removeLayer('terrain-'+id)
      if(map.getSource('relief-'+id))map.removeSource('relief-'+id)
    }
    for(const id of ['terrain-detail','replay-names','period-borders'])if(map.getLayer(id))map.removeLayer(id)
    for(const id of ['local-relief','replay-places','period-borders'])if(map.getSource(id))map.removeSource(id)
  }
}
