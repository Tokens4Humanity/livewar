import {countries} from './countries'
import {editionAt} from './time'
import {DAY,type Conflict,type NewsArticle} from './types'

export type AirspaceNotice={
  country:string;title:string;number:string;url:string;issued:number;revised?:number;until:number
}
export type AviationSnapshot={checked:number;notices:AirspaceNotice[]}

// Keep the publisher's scope. An airport shutdown, a carrier rerouting
// or aircraft missing from a tracker does not establish a national closure.
const change=/^(?:live(?: updates)?\s*[:–-]\s*)?([a-z ]{2,32}?) (?:has )?(?:(reopens?|reopened|closes?|closed|shuts?|shut) (?:its )?(?:civil(?:ian)? )?airspace|airspace (?:is |has been )?(reopens?|reopened|closes?|closed|shuts?|shut))\b/i
export function airspaceChange(title:string){
  if(!/airspace/i.test(title)||/[?]|\b(?:may|might|maybe|if|could|would|will|likely|plans?|reportedly|alleged\w*|claims?|rumou?rs?|denies|denied|part\w*|some|sections?|portions?|only|not|except|over|near|expected|yesterday|last (?:week|month|year)|years? ago)\b/i.test(title))return
  if(/\bairspace (?:to|for) (?!all (?:(?:civilian|commercial) )?flights\b|(?:civilian|commercial) flights\b|\d+ (?:hours|minutes|days)\b)|\bflights (?:to|from|except|between|by)\b/i.test(title))return
  const m=change.exec(title.trim().replace(/['’]s /g,' '))
  if(!m)return
  const code=Object.keys(countries).find(k=>countries[k].name.toLowerCase()===m[1].toLowerCase())
  if(code)return {code,country:countries[code].name,action:/^reopen/i.test(m[2]??m[3])?'Reopening':'Closure'}
}

export function airspaceReports(c:Conflict,articles:NewsArticle[],now:number){
  const updates=new Map<string,{country:string;action:string;article:NewsArticle}>()
  for(const a of articles){
    const time=editionAt(a)
    if(a.conflictId!==c.id||a.simulated||a.role==='context'||a.translation?.pending||time>now||now-time>=DAY)continue
    const match=airspaceChange(a.title)
    if(!match||!c.flags.includes(match.code))continue
    const previous=updates.get(match.code)
    if(!previous||editionAt(previous.article)<time)updates.set(match.code,{...match,article:a})
  }
  return [...updates.values()].sort((a,b)=>editionAt(b.article)-editionAt(a.article))
}
