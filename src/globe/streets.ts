import type {Map as MapGL,LayerSpecification,ExpressionSpecification as Expr} from 'maplibre-gl'
import {store,type Toggles} from '../app/store'
import {paintTheme} from './theme'

// Vector detail is requested only when the camera approaches a region. The
// underlying Earth and relief layers stay available while tiles arrive.
export const detailZoom=7.1
const ramp=(...v:(string|number)[]):Expr=>['interpolate',['linear'],['zoom'],...v] as Expr
const kind:Expr=['get','class']
const name:Expr=['coalesce',['get','name:en'],['get','name_en'],['get','name_int'],['get','name']]
const color=(...v:string[]):Expr=>['match',kind,...v] as Expr
const text={'text-field':name,'text-font':['Inter'],'text-padding':5,'text-max-width':10}
const halo={'text-halo-color':'#0e1828','text-halo-width':1.55,'text-color':'#d9e3ed'}
type Style=Omit<LayerSpecification,'source'|'source-layer'>
function vector(id:string,source:string,minzoom:number,props:Style|Record<string,unknown>):LayerSpecification{
  return {source:'streets','source-layer':source,id:'street-'+id,minzoom,...props} as LayerSpecification
}
const roadGroups=[
  {id:'path',classes:['path','track','service'],start:13,width:[13,.42,16,1.25,18,3.8],paint:'#546474'},
  {id:'local',classes:['minor','tertiary','unclassified','residential','service_minor','street'],start:10,width:[10,.33,13,.92,15,2.4,18,8.5],paint:'#647585'},
  {id:'primary',classes:['primary','secondary'],start:8,width:[8,.42,11,1.05,14,2.6,17,7.6,19,16],paint:'#90a0a9'},
  {id:'highway',classes:['motorway','trunk'],start:7.1,width:[7,.64,10,1.35,13,2.34,16,6.8,19,18],paint:'#c7b086'}
]
const roads=roadGroups.flatMap(({id,classes,start,width,paint})=>[true,false].map(outline=>
  vector(id+(outline?'-edge':''),'transportation',start,{
    type:'line',filter:['all',['==',['geometry-type'],'LineString'],['in',kind,['literal',classes]]],
    layout:{'line-cap':'round','line-join':'round'},
    paint:{'line-color':outline?'#101b27':paint,'line-width':ramp(...width.map((v,i)=>outline&&i%2?v*1.23+.6:v)),
      'line-opacity':ramp(start,0,start+1,id==='path'?.52:outline?.72:.85)}
  })
))
const details:LayerSpecification[]=[
  {id:'street-base',type:'background',minzoom:detailZoom,paint:{'background-color':'#192838','background-opacity':ramp(7.1,0,9,.48,10.6,.93,12,1)}},
  vector('cover','landcover',7.1,{type:'fill',paint:{'fill-color':color('wood','#183c38','grass','#223f38','ice','#496074','sand','#534c42','farmland','#353c37','#253539'),'fill-opacity':ramp(7.1,0,9,.46,13,.77)}}),
  vector('landuse','landuse',7.1,{type:'fill',paint:{'fill-color':color('residential','#2f4051','commercial','#34435a','industrial','#3e4050','retail','#393d50','hospital','#433b4a','cemetery','#223e38','park','#214439','school','#36475a','#283746'),'fill-opacity':ramp(7.1,0,9,.42,12,.85,16,.68)}}),
  vector('park','park',9.5,{type:'fill',paint:{'fill-color':'#21493e','fill-opacity':.6}}),
  vector('river','waterway',8.5,{type:'line',paint:{'line-color':'#235075','line-width':ramp(8,.46,12,1.4,16,4.2),'line-opacity':.88}}),
  vector('water','water',7.1,{type:'fill',paint:{'fill-color':'#0c2239','fill-opacity':ramp(7.1,0,9,.94,11,1)}}),
  vector('shore','water',7.5,{type:'line',paint:{'line-color':'#39617c','line-opacity':ramp(7.5,0,10,.64),'line-width':1.12}}),
  vector('borders','boundary',7.1,{type:'line',filter:['<=',['to-number',['get','admin_level'],99],6],paint:{'line-color':'#b8c5dc','line-opacity':.57,'line-width':ramp(7,.94,12,1.58),'line-dasharray':[5,3]}}),
  vector('rail','transportation',10.3,{type:'line',filter:['==',kind,'rail'],paint:{'line-color':'#97a5b4','line-width':1.2,'line-opacity':.67,'line-dasharray':[3,3]}}),
  ...roads,
  vector('buildings','building',13,{type:'fill-extrusion',paint:{
    'fill-extrusion-color':'#526379','fill-extrusion-height':['coalesce',['get','render_height'],4],
    'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':ramp(13,0,14.4,.74,15.8,.87)}}),
  vector('water-label','water_name',9.5,{type:'symbol',layout:{...text,'text-size':12,'text-letter-spacing':.1},paint:{...halo,'text-color':'#7daace'}}),
  vector('roads-label','transportation_name',11.5,{type:'symbol',layout:{...text,'symbol-placement':'line','symbol-spacing':340,'text-size':ramp(11,10.5,16,12.4,18,13.7),'text-max-angle':35,'text-pitch-alignment':'viewport'},paint:{...halo,'text-color':'#bccad7'}}),
  vector('town-label','place',7.8,{type:'symbol',filter:['in',kind,['literal',['city','town','village','suburb','borough','hamlet','quarter','neighbourhood','isolated_dwelling']]],layout:{
    ...text,'symbol-sort-key':['coalesce',['get','rank'],9],'text-size':ramp(7,11,11,13,16,15),'text-letter-spacing':.035,'text-padding':11,'text-radial-offset':1.25,'text-variable-anchor':['top','right','bottom','left']},paint:{...halo,'text-opacity':ramp(7.8,0,8.2,1)}})
]
const basic=['coast','borders','regions','rivers','lakes','city-names','cities']
export function streetVisibility(map:MapGL,t:Toggles,fictional:boolean,archive:boolean){
  if(!map.getSource('streets'))return
  const on=t.streets&&!fictional
  for(const layer of details){
    const labels=layer.id.endsWith('-label')
    const visible=on&&(!labels||t.labels&&!(archive&&layer.id==='street-town-label'))&&(layer.id!=='street-borders'||t.borders&&!(archive&&store().selected?.views))
    if(map.getLayer(layer.id))map.setLayoutProperty(layer.id,'visibility',visible?'visible':'none')
  }
  for(const id of basic)if(map.getLayer(id))map.setLayerZoomRange(id,id==='coast'||id==='borders'?0:id==='city-names'||id==='lakes'?4.65:5,on?8.1:24)
  map.getContainer().dataset.streets=on?'on':'off'
}
export function attachStreets(map:MapGL,t:Toggles,fictional:boolean,archive:boolean){
  if(map.getSource('streets')||fictional||!t.streets)return
  map.addSource('streets',{type:'vector',url:'https://tiles.openfreemap.org/planet'})
  for(const layer of details)map.addLayer(layer,'countries')
  streetVisibility(map,t,fictional,archive)
  paintTheme(map,t.lights)
}
