import type {Conflict,Control,Snapshot} from './types'
import {DAY} from './types'
import {dateOf,through} from './time'

const supported=new Set(['ukraine','falklands','gulf','strait','ww1','ww2','vietnam','korea','angola','bosnia','spain'])
export const hasTerritory=(id:string)=>supported.has(id)
export interface ControlPack{
  base?:Control['features'][0]
  source:string
  snapshots:{date:string|number;label?:string;features:Control['features'];tint?:Control['features'];theater?:string;url?:string;until?:string}[]
}
export function decodeMaps(c:Conflict,pack:ControlPack):Snapshot[]{
  const sim=c.mode==='simulation',ua=c.id==='ukraine'
  return pack.snapshots.map((f,i)=>{
    const timestamp=typeof f.date==='number'?Date.parse(c.start)+f.date*DAY:Date.parse(f.date)
    const source=ua?'VIINA 2.0':sim?'Orion Strait':f.url?.includes('westpoint.edu')?'West Point atlas':
      f.url?.includes('gpo64057')?'US Army engineers':f.url?.includes('anzacportal.dva.gov.au')?'Australian DVA':
      f.url?.includes('spaincountrystud')?'Spain: A Country Study':
      f.url?.includes('Western_Bosnia')?'Balkan Battlegrounds':f.url?.includes('fordlibrarymuseum.gov')?'Ford Library':
      f.url?.includes('digitallibrary.un.org')?'UN Secretary-General':
      f.url?.includes('gpo82049')?'The Final Collapse':f.url?.includes('gpo247397')?'Last Battles':
      f.url?.includes('cheminsdememoire')?'Chemins de mémoire':f.url?.includes('ibs019')?'US State Department':'Campaign reconstruction'
    return {id:c.id+'-control-'+i,conflictId:c.id,timestamp,theater:f.theater,until:f.until?Date.parse(f.until):undefined,
      label:f.label??dateOf(timestamp),source,url:f.url??pack.source,status:ua?'reported':sim?'simulated':'reconstruction',
      display:f.tint?.length?{type:'FeatureCollection',features:[...f.tint,...f.features]}:undefined,
      data:{type:'FeatureCollection',features:pack.base?[pack.base,...f.features]:f.features}}
  })
}

// The last observation in each sector wins. Expired maps never revive an older
// boundary. Sorting by date is stable when several sectors change together.
export function mapsAt(frames:Snapshot[],time:number,theater='all'):Snapshot[]{
  const n=through(frames,time,s=>s.timestamp)
  if(!n)return []
  if(!frames[n-1].theater)return [frames[n-1]]
  const reached=new Set<string>(),result:Snapshot[]=[]
  for(let i=n-1;i>=0;i--){
    const frame=frames[i],area=frame.theater??'all'
    if(theater!=='all'&&area!=='all'&&area!==theater||reached.has(area))continue
    reached.add(area)
    if(frame.until===undefined||time<frame.until)result.push(frame)
    if(theater!=='all')break
  }
  return result
}
export function nextMap(frames:Snapshot[],time:number,theater:string){
  return frames.find(f=>f.timestamp>time&&(!f.theater||f.theater==='all'||theater==='all'||f.theater===theater))
}
