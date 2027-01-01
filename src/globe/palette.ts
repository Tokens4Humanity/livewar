import {token} from './theme'

// Colors for the deck.gl layers, read from the same tokens as the interface.
// Side 0 and side 1 are the two parties, side 2 is contested ground.
type RGB=[number,number,number]
export type Color=[number,number,number,number]

const rgb=(value:string,fallback:RGB):RGB=>{
  const hex=value.replace('#','')
  const full=hex.length===3?hex.split('').map(c=>c+c).join(''):hex.slice(0,6)
  return /^[0-9a-f]{6}$/i.test(full)?[0,2,4].map(i=>parseInt(full.slice(i,i+2),16)) as RGB:fallback
}

function read(){
  const get=(name:string,fallback:RGB)=>rgb(token(name),fallback)
  const sides:RGB[]=[get('low',[134,160,172]),get('critical',[234,102,82]),get('high',[201,160,58])]
  return {
    sides,
    ink:get('ink',[236,235,230]),
    halo:get('space-bg',[13,14,16]),
    reported:get('high',[201,160,58]),
    strike:get('critical',[234,102,82]),
    calm:get('low',[134,160,172]),
    water:get('low',[134,160,172])
  }
}

let cache:{key:string;value:ReturnType<typeof read>}|null=null
export const themeKey=()=>document.documentElement.dataset.theme??'dark'
export function palette(){
  const key=themeKey()
  if(cache?.key!==key)cache={key,value:read()}
  return cache.value
}
export const withAlpha=(c:RGB,a=255):Color=>[c[0],c[1],c[2],a]
export const sideColor=(side:number|undefined,a=255):Color=>{
  const {sides}=palette()
  return withAlpha(sides[side??1]??sides[2],a)
}
