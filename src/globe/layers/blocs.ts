import {useEffect,useState} from 'react'
import type {Map,MapMouseEvent,ExpressionSpecification,FilterSpecification} from 'maplibre-gl'
import {blocById,membersOf} from '../../../shared/blocs'

export const blocColors=['#86a0ac','#c9a03a']
const layers=['bloc-fill','bloc-both','bloc-line','bloc-hit']
function stripes(){
  const size=12,canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const g=canvas.getContext('2d')!
  g.fillStyle=blocColors[0];g.fillRect(0,0,size,size)
  g.strokeStyle=blocColors[1];g.lineWidth=4
  for(const x of [-size,0,size]){g.beginPath();g.moveTo(x,size);g.lineTo(x+size,0);g.stroke()}
  return g.getImageData(0,0,size,size)
}
function setup(map:Map){
  if(map.getSource('bloc-countries'))return
  map.addSource('bloc-countries',{type:'geojson',data:location.origin+'/maps/countries.geojson'})
  map.addImage('bloc-stripes',stripes())
  const source='bloc-countries'
  map.addLayer({id:'bloc-fill',type:'fill',source,paint:{'fill-opacity':.42}},'coast')
  map.addLayer({id:'bloc-both',type:'fill',source,paint:{'fill-pattern':'bloc-stripes','fill-opacity':.6}},'coast')
  map.addLayer({id:'bloc-line',type:'line',source,paint:{'line-width':1.1}},'coast')
  map.addLayer({id:'bloc-hit',type:'fill',source,paint:{'fill-opacity':0}},'coast')
}
const among=(codes:string[]):ExpressionSpecification=>['in',['get','code'],['literal',codes]]
export type Hover={code:string;x:number;y:number}
// Paints the chosen blocs and reports the country under the pointer.
export function useBlocLayer(map:Map|null,chosen:string[],outline=false){
  const [hover,setHover]=useState<Hover|null>(null)
  useEffect(()=>{
    if(!map)return
    if(!chosen.length){
      for(const id of layers)if(map.getLayer(id))map.setLayoutProperty(id,'visibility','none')
      return
    }
    setup(map)
    for(const id of layers)map.setLayoutProperty(id,'visibility',outline&&(id==='bloc-fill'||id==='bloc-both')?'none':'visible')
    map.setPaintProperty('bloc-line','line-width',outline?2:1.1)
    const [first=[],second=[]]=chosen.map(id=>membersOf(blocById.get(id)!))
    const color:ExpressionSpecification=['case',among(first),blocColors[0],blocColors[1]]
    const any=among([...first,...second]) as FilterSpecification
    map.setFilter('bloc-fill',any);map.setFilter('bloc-line',any)
    map.setFilter('bloc-both',['all',among(first),among(second)] as FilterSpecification)
    map.setPaintProperty('bloc-fill','fill-color',color)
    map.setPaintProperty('bloc-line','line-color',color)
    const move=(e:MapMouseEvent)=>{
      const code=map.queryRenderedFeatures(e.point,{layers:['bloc-hit']})[0]?.properties.code
      setHover(code?{code,x:e.point.x,y:e.point.y}:null)
    }
    const leave=()=>setHover(null)
    map.on('mousemove',move);map.getCanvas().addEventListener('mouseleave',leave)
    return ()=>{map.off('mousemove',move);map.getCanvas().removeEventListener('mouseleave',leave);setHover(null)}
  },[map,chosen,outline])
  return hover
}
