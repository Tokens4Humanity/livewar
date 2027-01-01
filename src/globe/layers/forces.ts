import {useEffect,useState} from 'react'
import type {Map,MapMouseEvent,ExpressionSpecification,FilterSpecification} from 'maplibre-gl'
import {band,world,type Measure,type Ranked} from '../../../shared/forces'
import {store} from '../../app/store'
import {bandOpacity,compareColors} from '../../components/Forces'
import {token} from '../theme'

const layers=['force-fill','force-pick','force-line','force-hit']
const source='force-countries'
function setup(map:Map){
  if(map.getSource(source))return
  map.addSource(source,{type:'geojson',data:location.origin+'/maps/countries.geojson'})
  // Bloc outlines, when chosen, stay above the shading.
  const before=map.getLayer('bloc-fill')?'bloc-fill':'coast'
  map.addLayer({id:'force-fill',type:'fill',source,paint:{'fill-color':token('ink')||'#e6edf7','fill-opacity':0}},before)
  map.addLayer({id:'force-pick',type:'fill',source,paint:{'fill-opacity':.82}},before)
  map.addLayer({id:'force-line',type:'line',source,paint:{'line-width':1.4}},before)
  map.addLayer({id:'force-hit',type:'fill',source,paint:{'fill-opacity':0}},before)
}
const among=(codes:string[]):ExpressionSpecification=>['in',['get','code'],['literal',codes]]
export type ForceHover={code:string;x:number;y:number}
// Shades countries by the open measure, paints the compared ones in their colour,
// and lets a click on a country add it to the comparison.
export function useForcesLayer(map:Map|null,on:boolean,measure:Measure,rows:Ranked[]|null,compare:string[]){
  const [hover,setHover]=useState<ForceHover|null>(null)
  useEffect(()=>{
    if(!map)return
    if(!on){
      for(const id of layers)if(map.getLayer(id))map.setLayoutProperty(id,'visibility','none')
      setHover(null)
      return
    }
    setup(map)
    for(const id of layers)map.setLayoutProperty(id,'visibility','visible')
    const groups=bandOpacity.map((_,i)=>(rows??[]).filter(r=>band(measure,r.value)===i).map(r=>r.code)).map((codes,i)=>[codes,bandOpacity[i]] as const).filter(([codes])=>codes.length)
    map.setPaintProperty('force-fill','fill-opacity',groups.length?['match',['get','code'],...groups.flatMap(([codes,o])=>[codes,o]),0] as unknown as ExpressionSpecification:0)
    const picked=among(compare) as FilterSpecification
    const color:ExpressionSpecification=['case',['==',['get','code'],compare[0]??''],compareColors[0],compareColors[1]]
    map.setFilter('force-pick',picked);map.setFilter('force-line',picked)
    map.setPaintProperty('force-pick','fill-color',color);map.setPaintProperty('force-line','line-color',color)
  },[map,on,measure,rows,compare])
  useEffect(()=>{
    if(!map||!on)return
    let pointer:MapMouseEvent['point']|null=null
    const code=(point:MapMouseEvent['point'])=>{
      const value=map.queryRenderedFeatures(point,{layers:['force-hit']})[0]?.properties.code
      return typeof value==='string'&&world.has(value)?value:null
    }
    // The globe can become interactive before the country polygons arrive.
    // Pick again under a stationary pointer once the new tiles are drawn.
    const refresh=()=>{
      if(!pointer)return
      const c=code(pointer),{x,y}=pointer
      setHover(prev=>prev?.code===c&&prev.x===x&&prev.y===y?prev:c?{code:c,x,y}:null)
      map.getCanvas().style.cursor=c?'pointer':''
    }
    const move=(e:MapMouseEvent)=>{pointer=e.point;refresh()}
    const click=(e:MapMouseEvent)=>{const c=code(e.point);if(c)store().toggleCompare(c)}
    const leave=()=>{pointer=null;setHover(null);map.getCanvas().style.cursor=''}
    map.on('mousemove',move);map.on('click',click);map.getCanvas().addEventListener('mouseleave',leave)
    map.on('idle',refresh)
    return ()=>{
      map.off('idle',refresh);map.off('mousemove',move);map.off('click',click)
      map.getCanvas().removeEventListener('mouseleave',leave);leave()
    }
  },[map,on])
  return hover
}
