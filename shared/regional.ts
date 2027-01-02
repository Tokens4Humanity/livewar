import {countries} from './countries'
import {qualifiedReport} from './models'
import {DAY,type Conflict,type WarEvent} from './types'

// Only direct, affirmative reporting of a strike *on* the named country.
// The party list alone can't distinguish an attack on Iran from one by Iran.
const context=/[?]|\b(?:if|will|might|could|would|may|should|threat\w*|consider\w*|prepar\w*|warn\w*|deni\w*|no|not|false|unconfirmed|suspected|alleged\w*|expected|plan\w*|decid\w*|approve\w*|weigh\w*|fears?|before|after|following|anniversary|years? ago|last (?:week|month|year)|why|condemn\w*|air raid sirens?)\b/i
const attack=/\b(?:air[ -]?strikes?|air raids?|aerial (?:attacks?|bombardment)|drone (?:strikes?|attacks?)|missile (?:strikes?|attacks?)) (?:against|on|hit|hits|in|over|across|target|targeting|rock) (.+)/i

export function regionalSymbol(c:Conflict,e:WarEvent){
  if(c.mode!=='monitored'||e.conflictId!==c.id||e.coordinates||e.place||e.path||e.precision!=='minute'||
    (e.status!=='reported'&&e.status!=='corroborated')||!['airstrike','drone'].includes(e.event_type)||
    !e.source_urls.length||e.translation?.pending||qualifiedReport(e)||context.test(e.title))return
  const country=countries[c.flags[0]]?.name
  if(!country)return
  const target=attack.exec(e.title)
  if(!target||!target[1].toLowerCase().startsWith(country.toLowerCase()))return
  const rest=target[1].slice(country.length)
  // Avoid possessives ("Iran's allies"), national adjectives and a second target.
  if(!/^(?:$|[.,;:!]| (?:as|amid|again|targeting|target|in|says?|reports?|–|—)\b)/i.test(rest))return
  const model=/^drone/i.test(target[0])?'drone':/^missile/i.test(target[0])?'missile':'airforce'
  return {country,model,event:e} as const
}
export type RegionalSymbol=NonNullable<ReturnType<typeof regionalSymbol>>

// One illustrative symbol per theater. Its time is the report's time.
// Never persist the display position or treat it as an incident location.
export function regionalAt(items:RegionalSymbol[],time:number){
  for(let i=items.length-1;i>=0;i--){
    const item=items[i]
    if(item.event.timestamp>time)continue
    if(time-item.event.timestamp<DAY/4)return item
    break
  }
}
