import type {WarEvent} from '../../../shared/types'
import {clamp} from '../../../shared/time'
import {havana,openingFrame} from '../../simulation/airOpening'

type P=[number,number,number]
export type Glyph={
  e:WarEvent;pos:P;angle:number;progress:number;path:P[];timestamps:number[];size:number;air:boolean;chosen:boolean
  visual?:'fighter'|'glide'|'airforce'|'drone'|'missile';bank?:number;pitch?:number
}

// Illustrative staging relative to Havana. These are display offsets for the
// formation, never positions from a sensor, a departure airfield or a base.
const [lon,lat]=havana.city
const stretch=Math.cos(lat*Math.PI/180)
const formation=[[0,0],[-.41,1.12],[1.1,-.28],[.69,.84]]
const east=.58,north=.82
const turnDuration=(havana.impact.timestamp-havana.release.timestamp)/(havana.release.timestamp-havana.order.timestamp)
const finish=(havana.end-havana.impact.timestamp)/(havana.impact.timestamp-havana.release.timestamp)

function airborne(visual:'fighter'|'glide',e:WarEvent,t:number,length:number,size:number,at:(s:number)=>P):Glyph{
  const a=at(t-.001),b=at(t+.001)
  const angle=Math.atan2(b[1]-a[1],(b[0]-a[0])*stretch)*180/Math.PI
  // Only past positions contribute to the fading trail. Seeking backwards
  // reconstructs exactly the same geometry, including the release frame.
  const path:P[]=[],timestamps:number[]=[]
  if(t>0)for(let i=0;i<=24;i++){
    const u=t-Math.min(length,t)*(1-i/24)
    path.push(at(u))
    timestamps.push(100*(u-t)/length)
  }
  return {e,visual,pos:at(t),angle,progress:t,path,timestamps,size,air:true,chosen:false}
}

export function flightGlyphs(time:number,meter:number,room:number):Glyph[]{
  const {approach,glide,aftermath}=openingFrame(time)
  if(time<havana.order.timestamp||aftermath>=1)return []
  const turn=glide+aftermath*finish
  const size=clamp(room/30,8.5,19.5)
  const step=Math.min(.57,3.55*size*meter/111320)
  const height=Math.min(38000,size*meter*2.65)
  const point=(x:number,y:number,h:number):P=>[lon+x/stretch,lat+y,height*h]
  const models:Glyph[]=[]
  // Heading is tangent to the curve. Banking and departure continue while
  // the single amber symbol separates from the lead jet and descends.
  for(const [x,y] of formation){
    const at=(u:number):P=>{
      const dx=x*step,dy=y*step
      if(u<=1){
        const back=1-u
        return point(east+dx+1.52*back+.39*back*back,north+dy+1.31*back+.015*back*back,1+.12*Math.sin(Math.PI*back))
      }
      const t=(u-1)/turnDuration
      return point(east+dx-1.52*turnDuration*t-.48*t*t+.302*t*t*t,
        north+dy-1.31*turnDuration*t+1.2*t*t-.174*t*t*t,1+.25*t)
    }
    const fade=1-clamp((aftermath-.25)/.75)
    const jet=airborne('fighter',time<havana.release.timestamp?havana.order:havana.release,
      approach+turn*turnDuration,.235,size*fade,at)
    jet.bank=29*Math.sin(Math.PI*clamp(turn/1.26))
    models.push(jet)
  }
  if(time>=havana.release.timestamp&&time<havana.impact.timestamp){
    const at=(t:number)=>point(east*(1-t),north*(1-t),1-t*t)
    const bomb=airborne('glide',havana.release,glide,.49,size*.76,at)
    bomb.pitch=8+25*glide
    models.push(bomb)
  }
  return models
}
