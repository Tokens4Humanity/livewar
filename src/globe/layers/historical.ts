import type {Layer} from '@deck.gl/core'
import {GeoJsonLayer} from '@deck.gl/layers'
import {FillStyleExtension,type FillStyleExtensionProps} from '@deck.gl/extensions'
import type {Control,Snapshot} from '../../../shared/types'
import {indexOfStage,pairForMap,type Comparison,type ReplayAtlas} from '../../simulation/comparison'

const hatch=[new FillStyleExtension({proceduralPattern:true})]
const pattern={gain:{type:'hatch',angle:45,strokeWidth:1.28,gap:6.4}} as const
const above={depthWriteEnabled:false,depthCompare:'always' as const}
import {palette,sideColor as color,withAlpha,themeKey,type Color} from '../palette'
const split=new WeakMap<Snapshot,{land:Control;front:Control}>()

function parts(frame:Snapshot){
  let pieces=split.get(frame)
  if(!pieces){
    const land:Control={type:'FeatureCollection',features:[]}
    const front:Control={type:'FeatureCollection',features:[]}
    for(const f of (frame.display??frame.data).features){
      const group=f.properties.side===-1?front:land
      group.features.push(f)
    }
    pieces={land,front}
    split.set(frame,pieces)
  }
  return pieces
}

// Order matters. The pale line and its dark casing sit over the change
// pattern, the original gradient bands, and the fainter orientation wash.
export function historicalLayers(frame:Snapshot,atlas:ReplayAtlas|null,comparison:Comparison|null):Layer[]{
  const layers:Layer[]=[]
  const tone=palette(),key=themeKey()
  const {land,front}=parts(frame)
  const id='archive-'+(frame.theater??'all')+'-'
  const pair=comparison??pairForMap(atlas,frame.theater??'all',frame.timestamp)
  const stage=pair?indexOfStage(pair,frame.timestamp):0
  const context=pair?.context?.[stage]
  if(context)layers.push(new GeoJsonLayer({id:id+'context',data:context,stroked:false,
    getFillColor:f=>color(f.properties?.side,6),updateTriggers:{getFillColor:key},parameters:above}))
  if(land.features.length)layers.push(new GeoJsonLayer({id:id+'bands',data:land,filled:true,stroked:true,
    getFillColor:f=>color(f.properties?.side,f.properties?.contextKm?12:65),
    getLineColor:f=>f.properties?.contextKm?[0,0,0,0]:color(f.properties?.side,172),
    updateTriggers:{getFillColor:key,getLineColor:key},lineWidthUnits:'pixels',getLineWidth:1.12,lineJointRounded:true,parameters:above}))
  // Draw only a comparison requested by the viewer. A historical scrub
  // never borrows a later position to interpolate a front.
  if(comparison?.change&&comparison.gain!==undefined){
    const side=stage?comparison.gain:comparison.oneSided?2:1-comparison.gain
    const stripe:Color=side===2?withAlpha(tone.ink,151):color(side,177)
    const base:Color=side===2?withAlpha(tone.ink,23):color(side,46)
    const tint=(c:Color,strength:number):Color=>[c[0],c[1],c[2],Math.round((c[3]??255)*strength)]
    layers.push(new GeoJsonLayer<{strength:number},FillStyleExtensionProps>({id:id+'change',data:comparison.change,
      extensions:hatch,fillPatternMapping:pattern,fillPatternSizeUnits:'pixels',getFillPattern:()=> 'gain',
      getFillPatternBackgroundColor:f=>tint(base,f.properties.strength),
      getFillColor:f=>tint(stripe,f.properties.strength),
      updateTriggers:{getFillColor:[side,key],getFillPatternBackgroundColor:[side,key]},stroked:false,parameters:above}))
  }
  if(pair?.water)layers.push(new GeoJsonLayer({id:id+'rivers',data:pair.water,filled:false,
    getLineColor:withAlpha(tone.water,143),lineWidthUnits:'pixels',getLineWidth:1.38,lineJointRounded:true,parameters:above}))
  if(front.features.length){
    for(const edge of [true,false]){
      layers.push(new GeoJsonLayer({id:id+(edge?'edge':'line'),data:front,filled:false,
        getLineColor:edge?withAlpha(tone.halo,206):withAlpha(tone.ink,255),getLineWidth:edge?5.15:2.65,
        lineWidthUnits:'pixels',lineJointRounded:true,lineCapRounded:true,parameters:above}))
    }
  }
  return layers
}
