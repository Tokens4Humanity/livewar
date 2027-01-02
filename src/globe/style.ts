import type {StyleSpecification,Map,LayerSpecification} from 'maplibre-gl'
import type {Toggles} from '../app/store'
export function earthStyle():StyleSpecification{
  const path=location.origin+'/maps/'
  const geo=(name:string)=>({type:'geojson' as const,data:path+name+'.geojson',tolerance:.45})
  return {
    version:8,
    'font-faces':{Inter:[{url:location.origin+'/fonts/Inter.woff2'}]},
    projection:{type:'globe'},
    sources:{
      earth:{type:'raster',tiles:[path+'earth/{z}/{x}/{y}.webp'],minzoom:0,maxzoom:5,tileSize:256},
      borders:geo('borders'),coast:geo('coast'),names:geo('names')
    },
    layers:[
      {id:'base',type:'background',paint:{'background-color':'#111f31'}},
      {id:'earth',type:'raster',source:'earth',paint:{'raster-fade-duration':120,'raster-opacity':1}},
      {id:'coast',type:'line',source:'coast',paint:{'line-color':'#9ebcd9','line-width':['interpolate',['linear'],['zoom'],1,.4,4,.86,7,1.14],'line-opacity':['interpolate',['linear'],['zoom'],1,.31,4,.45,8,.69]}},
      {id:'borders',type:'line',source:'borders',paint:{'line-color':'#c3d7ed','line-width':['interpolate',['linear'],['zoom'],1,.45,3,.75,5,1.25,8,1.67],'line-opacity':['interpolate',['linear'],['zoom'],1,.37,4,.57,6,.79]}},
      {id:'countries',type:'symbol',source:'names',minzoom:2.9,layout:{'text-field':['upcase',['get','name']],'text-font':['Inter'],'symbol-sort-key':['get','rank'],'text-size':['interpolate',['linear'],['zoom'],3,10,5,12,8,15],'text-letter-spacing':.14,'text-padding':12,'text-max-width':10},paint:{'text-color':'#cedaea','text-halo-color':'rgba(5,11,20,.82)','text-halo-width':1.4,'text-opacity':['interpolate',['linear'],['zoom'],2.9,0,3.8,.72,7,.95]}},
    ]
  }
}
export function localDetail(map:Map){
  if(map.getSource('places'))return
  for(const name of ['regions','lakes','rivers','places']){
    map.addSource(name,{type:'geojson',data:location.origin+'/maps/'+name+'.geojson',tolerance:.59})
  }
  const overlays:LayerSpecification[]=[
    // At national scale on a phone, keep the selected capital for context
    // until the regular place labels take over.
    {id:'theater-capital',type:'symbol',source:'places',minzoom:2.6,maxzoom:4.65,
      layout:{visibility:'none','text-font':['Inter'],'text-field':['get','name'],'text-anchor':'top','text-offset':[0,1.5],'text-size':12},
      paint:{'text-color':'#eef4ff','text-halo-color':'#0e1929','text-halo-width':1.6}},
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
  map.setPaintProperty('earth','raster-opacity',toggles.lights?1:.33)
  map.setPaintProperty('earth','raster-saturation',toggles.lights?0:-.99)
}
