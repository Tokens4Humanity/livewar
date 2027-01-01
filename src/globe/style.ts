import type {StyleSpecification,Map,LayerSpecification} from 'maplibre-gl'
import type {Toggles} from '../app/store'
import {paintTheme,token,light} from './theme'
export function earthStyle():StyleSpecification{
  // The first frame already uses the theme, so the globe never flashes the other palette.
  const day=light()
  const path=location.origin+'/maps/'
  const geo=(name:string)=>({type:'geojson' as const,data:path+name+'.geojson',tolerance:.45})
  return {
    version:8,
    'font-faces':{Inter:[{url:location.origin+'/fonts/archivo-latin-wdth-normal.woff2','unicode-range':['U+0000-00FF']},{url:location.origin+'/fonts/archivo-latin-ext-wdth-normal.woff2','unicode-range':['U+0100-024F']},{url:location.origin+'/fonts/Inter.woff2'}]},
    projection:{type:'globe'},
    sources:{
      earth:{type:'raster',tiles:[path+'earth/{z}/{x}/{y}.webp'],minzoom:0,maxzoom:5,tileSize:256},
      borders:geo('borders'),coast:geo('coast'),names:geo('names'),countries_land:geo('countries')
    },
    layers:[
      {id:'base',type:'background',paint:{'background-color':token('ocean')}},
      {id:'land',type:'fill',source:'countries_land',paint:{'fill-color':token('land')}},
      {id:'earth',type:'raster',source:'earth',paint:{'raster-fade-duration':120,'raster-opacity':day?.07:.16,'raster-saturation':-1}},
      {id:'coast',type:'line',source:'coast',paint:{'line-color':token('coast'),'line-width':['interpolate',['linear'],['zoom'],1,.4,4,.86,7,1.14],'line-opacity':['interpolate',['linear'],['zoom'],1,.31,4,.45,8,.69]}},
      {id:'borders',type:'line',source:'borders',paint:{'line-color':token('border'),'line-width':['interpolate',['linear'],['zoom'],1,.45,3,.75,5,1.25,8,1.67],'line-opacity':['interpolate',['linear'],['zoom'],1,.37,4,.57,6,.79]}},
      {id:'countries',type:'symbol',source:'names',minzoom:2.9,layout:{'text-field':['upcase',['get','name']],'text-font':['Inter'],'symbol-sort-key':['get','rank'],'text-size':['interpolate',['linear'],['zoom'],3,10,5,12,8,15],'text-letter-spacing':.14,'text-padding':12,'text-max-width':10},paint:{'text-color':token('muted'),'text-halo-color':token('space-bg'),'text-halo-width':1.4,'text-opacity':['interpolate',['linear'],['zoom'],2.9,0,3.8,.72,7,.95]}},
    ]
  }
}
export function localDetail(map:Map){
  if(map.getSource('places'))return
  for(const name of ['regions','lakes','rivers','places']){
    map.addSource(name,{type:'geojson',data:location.origin+'/maps/'+name+'.geojson',tolerance:.59})
  }
  const overlays:LayerSpecification[]=[
    {id:'regions',type:'line',source:'regions',minzoom:5,paint:{'line-dasharray':[4,3],'line-color':'#b0c1db','line-opacity':.38,'line-width':.85}},
    {id:'lakes',type:'fill',source:'lakes',minzoom:4.7,paint:{'fill-color':'#0a1e35','fill-opacity':.82}},
    {id:'rivers',type:'line',source:'rivers',minzoom:5,paint:{'line-color':'#71acd5','line-opacity':.47,'line-width':['interpolate',['linear'],['zoom'],5,.72,9,1.6]}},
    {id:'cities',type:'circle',source:'places',minzoom:5,filter:['<=',['get','rank'],['+', ['zoom'],1]],paint:{'circle-radius':['case',['get','capital'],3,1.9],'circle-color':'#d6e4f2','circle-stroke-width':1,'circle-stroke-color':'#293644'}},
    {id:'city-names',type:'symbol',source:'places',minzoom:4.65,filter:['<=',['get','rank'],['+', ['zoom'],1.7]],layout:{'text-font':['Inter'],'text-field':['get','name'],'text-radial-offset':1.32,'text-variable-anchor':['top','bottom','right','left'],'symbol-sort-key':['get','rank'],'text-size':['interpolate',['linear'],['zoom'],4.65,11,8,13.4,11,15],'text-padding':5},paint:{'text-color':'#eef4ff','text-halo-color':'#0e1c2a','text-halo-width':1.5,'text-opacity':.92}}
  ]
  for(const layer of overlays)map.addLayer(layer,'countries')
}
export function styleOptions(map:Map,toggles:Toggles,fictional:boolean,archive=false,historical=false){
  if(!map.getLayer('earth'))return
  for(const id of ['borders','regions','countries','cities','city-names']){
    const on=(id==='borders'||id==='regions'?toggles.borders:toggles.labels)&&!fictional&&!historical&&!(archive&&['cities','city-names'].includes(id))
    if(map.getLayer(id))map.setLayoutProperty(id,'visibility',on?'visible':'none')
  }
  for(const {id} of map.getStyle().layers)if(id.startsWith('terrain-'))
    map.setPaintProperty(id,'raster-opacity',toggles.lights?(id==='terrain-detail'?.88:.95):0)
  if(map.getLayer('replay-names'))map.setLayoutProperty('replay-names','visibility',toggles.labels?'visible':'none')
  paintTheme(map,toggles.lights)
}
