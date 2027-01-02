import {airspaceChange} from '../../shared/airspace'
import {sourceLanguage} from '../translation/language'
import type {Source} from './sources'
import type {Entry} from './feed'
import {normalizeURL} from './feed'
import type {Conflict,EventType,LonLat,NewsArticle,WarEvent} from '../../shared/types'
import {unitFor} from '../../shared/types'
import {clamp,dayFloor,editionAt} from '../../shared/time'
import {byId} from '../../shared/catalog'
import gazetteer from '../../data/conflicts/places.json'
import {fingerprint} from '../env'
import {mentionsTies,relationship} from './relations'
import {conditional,assessesStrike,deniesContact} from './qualifiers'
import {fold,has,mentioned,keyTerms,padded} from './actors'

const categories:[EventType,RegExp][]=[
 ['territorial_capture',/\b(captured? (?:the )?(?:town|city|district|territory|region|village|port)|seized? (?:the )?(?:town|city|district|territory|region|village|port)|retook|recaptured|taken control of|takes? control of|gains? control|prennent le controle|a pris le controle|tomaron el control|tomo el control|recupero el control)\b|захватил|взял под контроль|سيطر على/],
 ['ceasefire',/\b(cease ?fire|truce|cessation of hostilities|peace deal|cessez le feu|tregua|alto el fuego)\b|перемир|وقف اطلاق النار|اتش بس/],
 ['diplomatic_shift',/\b(negotiations?|mediators?|mediation|negotiators?|direct talks|diplomatic talks|peace talks|negociaciones|negociations|dialogue de paix|pourparlers|peace process)\b|переговор|مفاوضات/],
 ['airstrike',/\b(air ?strikes?|air ?raids?|ataques? aereos?|bombardea\w*|bombardeo|bombardeiam|frappes?|luftangriff\w*|aerial bombardment|missile strikes?|missile attacks?|air attacks?|airstrikes?|bombardeos?|raid aereo|attacco aereo|bombardamenti aerei|frappes? aeriennes?|attaques? aeriennes?|bombardements? aeriens?)\b|авиаудар|авіаудар|غارات|غارة|ضربة جوية/],
 ['drone',/\b(drones?|uavs?|unmanned aircraft)\b|беспилотн|безпілотн|дрон|مسير[ةا]/],
 ['artillery',/\b(shelling|shelled|mortars?|artillery|rocket fire|tirs d artillerie|artilleria|bombardements?)\b|обстр[іе]л|قصف مدفعي/],
 ['naval_patrol',/\b(warships?|destroyer|naval patrol|naval blockade|navy patrol|navires? de guerre|buques? de guerra)\b/],
 ['troop_movement',/\b(redeployed|troops? (?:advance[ds]?|withdraw\w*|move[ds]?|retreat\w*)|ground offensive|retreats?|retreated|troop movements?|ground incursion|forces (?:advance[ds]?|move[ds]?|withdraw\w*)|troops? withdrew|forces withdrew|withdrawal of troops|avance militaire|retrait des troupes|avance militar|retirada militar)\b/],
 ['clash',/\b(clashes?|clashed|firefight|gunfire|assault|ambush(?:ed)?|fighting|battle|combat|gunmen|armed attack|attacked|attack kills|attacks?|strikes? on|launch(?:es|ed)? (?:major |new |fresh |joint )*strikes against|bombing|agresion militar|ataques?|atacan|ataca|angriff\w*|explosion\w*|ataque militar|military strikes?|air defense|affrontements?|combats?|ataques? armados?|enfrentamientos?|tiroteos?|emboscadas?|violencia armada|attentats?|attaque|attaques)\b|столкновен|наступлен|боевые действия|бойові дії|اشتباك|هجوم/],
 ['humanitarian',/\b(evacuat\w+|humanitarian|displaced|refugees|refugies|humanitaire|desplazados|ayuda humanitaria|refugiados)\b|نازح/]
]
const conflictTerms=/\b(army|armed|arms|attacco|attacchi|militare|bombardamenti|gobierno revolucionario|bombarde\w*|combate\w*|conflicto|agresion|ataques?|reacciona\w*|condena\w*|de guerra|misiles?|geopolitic\w*|intervencion|ataques?|ataque\w*|militar\w*|militarisch\w*|luftangriff\w*|angriff\w*|冲突|空袭|襲撃|爆撃|terrorist|terrorism|military|weapons?|insurgents?|troops|rebels|militants?|militias?|junta|soldiers?|war|missiles?|bombs?|explosions?|raid|attacks?|strikes?|cartels?|gangs?|security forces|hostages?|kidnapped|killed|hostilities|sanctions|invasion|peacekeeping|militaires?|armee|terroristes?|forces armees|conflit|guerre|djihadistes?|rebel\w*|tues?|crimen organizado|carteles?|ejercito|armados?|militar\w*|muertos?|asesinato|guerra|bandas|guerrilla|terrorismo)\b|войн|війна|військ|военн|армии|حرب|جيش|جنگ/
const notConflict=/\b(football|soccer|world cup|cricket|rugby|premier league|baseball|trade war|bidding war|box office|league title|basketball)\b/
export const typeOf=(s:string)=>categories.find(([,pattern])=>pattern.test(fold(s)))?.[0]
export const tone=(s:string)=>{
  const t=fold(s)
  const heated=t.match(/\b(attack\w*|escalat\w*|retaliat\w*|ataqu\w*|bombarde\w*|muert\w*|herid\w*|agresion\w*|angriff\w*|kill\w*|dead|destroy\w*|warn\w*|threat\w*|fierce|severe|deadly|crisis|urgent|offensive|fatal\w*|massacre|muert\w*|asesina\w*|tues?|violenc\w*|frappes?)\b|قتل|تهديد|погиб|удар/gu)?.length??0
  const soft=t.match(/\b(truce|agreement|peace|talks|diplom\w*|ceasefire|pause|aid|deal|de escalat\w*|tregua|acuerdo|paix|cessez le feu)\b|перемир|مفاوضات/gu)?.length??0
  return Math.round(clamp(38+heated*17-soft*13,2,98))
}
const cubaTerms=keyTerms.get('cuba')!.concat(['kuba','havanna','cubain','cubaine','cubains','kubanischen','campagne cubaine','гаван','گوبا'])
export function otherEpisode(id:string,headline:string){
  if(id!=='cuba')return false
  const title=padded(headline)
  return /\b(iran|ukrain\w*|russia|gaza|israel|lebanon|syria|sudan|haiti|yemen|afghan\w*|pakistan)\b/.test(title)&&!cubaTerms.some(k=>has(title,k))
}
export function relate(source:Source,entry:Entry){
  const text=padded(entry.title+' '+entry.description.slice(0,320))
  const title=padded(entry.title)
  if(notConflict.test(title))return []
  const airspace=airspaceChange(entry.title)
  if(airspace){
    // A standalone closure notice is context, even without combat keywords.
    // Avoid attaching national news to an unrelated local insurgency.
    const theaters=source.scope.map(id=>byId.get(id)).filter((c):c is Conflict=>!!c&&c.mode==='monitored'&&
      c.flags.includes(airspace.code)&&!['iran','balochistan','kashmir','afghanistan-pakistan'].includes(c.id))
    const specific=theaters.filter(c=>keyTerms.get(c.id)?.some(k=>has(title,k)))
    if(specific.length)return specific
    // A reopening may name only the other side. Carry the civil notice
    // across the relevant regional feeds, without adding incidents.
    if(theaters.length&&airspace.code!=='us')return theaters
  }
  const incident=typeOf(text)
  if(!incident&&!conflictTerms.test(text)&&!mentionsTies(title)&&!deniesContact(title)&&!assessesStrike(title))return []
  // Statements about another country belong to the episode being discussed.
  // Regional source preferences should never hide reporting of a new campaign.
  const episode=byId.get('cuba')!
  const cuba=cubaTerms
  const differentPlace=otherEpisode('cuba',entry.title)
  if((cuba.some(k=>has(title,k))||!differentPlace&&cuba.some(k=>has(text,k))&&/\b(havana|habana|cuba|kuba|havanna)\b.{0,75}\b(strike|attack|bombing|ataque|agresion)|\b(strikes?|attacks?|bombing|ataques?|bombardeo|agresion)\b.{0,56}\b(havana|habana|cuba|kuba|havanna)\b/.test(text))&&editionAt(entry)>=Date.parse(episode.start))return [episode]
  const matches:{c:Conflict;rank:number}[]=[]
  for(const id of source.scope){
    const c=byId.get(id)
    if(!c||c.mode!=='monitored'||c.emerging)continue
    let body=text,h=title
    if(id==='sudan'){body=body.replaceAll('south sudan','');h=h.replaceAll('south sudan','')}
    if(id==='niger'){body=body.replaceAll('niger state','');h=h.replaceAll('niger state','')}
    const terms=keyTerms.get(id)!
    const count=terms.filter(t=>has(body,t)).length,headline=terms.filter(t=>has(h,t)).length
    const local=source.scope.length===1
    const specific=mentioned(c,entry.title).filter(p=>!['United States','Iran','Israel','Russia','Pakistan','India','Government forces','Armed groups','Federal forces'].includes(p))
    if(id==='iran-war'&&!(has(body,'israel')||/\bU\.?S\.?\s+(?:military |forces |air|str|attack|launch)/.test(entry.title)||/\b(irgc|tehran|pentagon|nuclear|us forces|iranian military|iranian authorities|american|united states|persian gulf)\b|إيران|ایران/.test(body)))continue
    if(['afghanistan','pakistan','afghanistan-pakistan'].includes(id)){
      const frontier=/\b(pakistan|pakistani|islamabad)\b/.test(body)&&/\b(afghanistan|afghan|kabul|taliban)\b/.test(body)&&/\b(airstrikes?|air strikes?|border|torkham|durand line|incursion|peace talks|cross border)\b/.test(body)
      if(frontier&&id!=='afghanistan-pakistan')continue
      if(frontier&&id==='afghanistan-pakistan'){matches.push({c,rank:12});continue}
    }
    if(id==='nigeria'&&/\b(chad|chadian|tchad|tchadiens?)\b/.test(title)&&!/\b(nigeria|nigerian|borno)\b/.test(title))continue
    if(id==='afghanistan'&&/durand line|pakistan border|afghan border|torkham|chaman/.test(body))continue
    if(!count&&(!local||!specific.length))continue
    if(id==='india'&&!terms.some(t=>has(body,t)))continue
    if(id==='pakistan'&&/baloch|quetta|gwadar/.test(body)&&!/\b(ttp|khyber|pakistani taliban)\b/.test(body))continue
    if(id==='gaza'&&/\b(palestine texas|west bank)\b/.test(body)&&!/\b(gaza|hamas|rafah)\b/.test(body))continue
    const rank=headline*3+count+Math.min(2,specific.length)+(local?1:0)
    if(rank>=2||source.scope.length<8&&rank>=1)matches.push({c,rank})
  }
  return matches.sort((a,b)=>b.rank-a.rank).filter((m,i,a)=>i===0||m.rank>=a[0].rank*.7).slice(0,2).map(m=>m.c)
}
type Location={name:string;position:LonLat;country:string;terms:string[]}
const alternative:Record<string,string[]>={
 Havana:['la habana','habana','havanna','هافانا','гавана','гаване'], 'Kyiv':['kiev','киев','київ','києв'],Odesa:['odessa','одесса','одеса'],Lviv:['lvov','львов','львів'],Kharkiv:['kharkov','харьков','харків'],Dnipro:['dnepropetrovsk','днепр','дніпро'],Zaporizhzhia:['zaporozhye','запоріжжя','запорожье'],
 Gaza:['gaza city','مدينة غزة'],Beirut:['بيروت'],Khartoum:['الخرطوم'],Tehran:['تهران','طهران'],Sanaa:["sana'a",'صنعاء'],Mogadishu:['muqdisho'],Yangon:['rangoon']
}
const extras:[string,string,number,number][]=[['CU','Havana',-82.38,23.12],['PS','Rafah',34.25,31.28],['PS','Khan Younis',34.3,31.35],['PS','Deir al-Balah',34.35,31.42],['PS','Jabalia',34.48,31.53],['UA','Pokrovsk',37.2,48.28],['UA','Kupiansk',37.61,49.71],['UA','Bakhmut',38,48.6],['SD','El Fasher',25.35,13.63],['SD','El Obeid',30.22,13.18],['LB','Nabatieh',35.48,33.38],['YE','Hodeidah',42.95,14.8]]
const byCountry=new Map<string,Location[]>()
for(const [country,name,x,y] of [...extras,...gazetteer as [string,string,number,number][]]){
  const area=byCountry.get(country)??[]
  const terms=[name,...alternative[name]??[]].map(fold).filter(t=>t.length>=3&&!['war','ale','the','air','army','union','peace','san jose','border','mali','sudan','tripoli','victoria','liberty','springfield','santa ana'].includes(t))
  if(terms.length&&!(country==='PS'&&name==='Gaza'&&terms.length<2)){
    area.push({name,position:[x,y],country,terms:name==='Gaza'?terms.filter(t=>t!=='gaza'):terms})
    byCountry.set(country,area)
  }
}
export function quantize([x,y]:LonLat):LonLat{
  return [Math.round(x*4)/4,Math.round(y*4)/4]
}
export function geocode(c:Conflict,headline:string,description='',place?:string){
  const title=padded(headline),body=padded(description),target=place?fold(place):''
  const matches:Location[]=[]
  for(const flag of c.emerging?c.flags.slice(0,1):c.flags){
    for(const entry of byCountry.get(flag.toUpperCase())??[]){
      if(target&&!entry.terms.includes(target)&&fold(entry.name)!==target)continue
      if(entry.terms.some(t=>has(title,t)||!!target&&has(body,t)))matches.push(entry)
    }
  }
  const known=new Map(matches.map(v=>[v.country+v.name,v]))
  if(known.size!==1)return null
  const result=[...known.values()][0]
  // The quarter-degree cell centre is offshore here. Reuse the reviewed
  // city-level marker, retaining the same uncertainty for every account.
  const coordinates:LonLat=result.country==='CU'&&result.name==='Havana'?[-82.4,23.1]:quantize(result.position)
  return {place:result.name,coordinates,precisionKm:25,confidence:result.terms.some(t=>has(title,t))?.82:.68}
}
const additionalStrike=/\b(fresh|another|second|additional|new|renewed|nuev[oa]s?|segund[oa]s?|otr[oa]s?) (?:(?:us |u s |military |wave of |air |aerial |round of ){0,3})(?:attacks?|strikes?|airstrikes?|bombings?|ataques?|bombardeos?|oleada|frappes?|drone attacks?)\b/
const reaction=/\b(condemn\w*|criticiz\w*|criticis\w*|condena\w*|reacts?|reactions?|reaccion\w*|deplora\w*|advierte\w*|tras (?:el |los )?ataques?|amid|following|why|after|response to|what we know|explainer|live updates|repercussions|aftermath|threatens?|retrospective|how did|against the backdrop|statement on)\b/
// Publication on another day is not evidence of another attack. Require
// affirmative incident language for kinetic reports in the Havana episode.
const repeatAction=/\b(?:strikes?|attacks?|bombs?|hits?) (?:again|anew)\b|\b(?:vuelve a (?:atacar|bombardear)|ataca de nuevo|bombardea de nuevo|otra vez bombardea|nouvelle[s]? frappes?|neue luftangriffe?|novos? ataques?|nuov[oi] attacch[io])\b|(?:новы[йе] (?:авиа)?удар|нови[ий] (?:авіа)?удар|غارات جديدة|حمله جدید)/u
// A dateline on an analysis or a meeting is not a time for the attack.
const freshIncident=/\b(?:launch(?:es|ed)|carries out|carried out|hits?|strikes|attacks|bombs|bombed|struck|attacked|hit by|lanza|lanzo|ataca|ataco|bombardea|bombardeo hoy)\b.{0,60}\b(?:today|tonight|this morning|just now|hoy|esta madrugada|esta noche)\b/
const contextOnly=/\b(?:tras|despues de|apos|apres|analisis|analyse|posibilidad|possibilite|risque|temor|temen|amenaza|witness|recounts?|testimonios?|podcast|commentary|anniversary|recap|critic\w*|celebrat\w*|denounc\w*|investigat\w*|apuestas|solidaridad|rumou?rs?|plans?|prepar\w*|fears?|risk of|no (?:habra|hubo|hay|preparaba)|descarta\w*|denies|niega|unconfirmed|expected)\b/
export function openingCoverage(c:Conflict,entry:Entry,extracted?:EventType){
  if(c.id!=='cuba')return false
  const h=fold(entry.title)
  if(conditional(h)||assessesStrike(h)||deniesContact(h))return true
  if(/\b(warns?|threatens?|could|would|if|threat|amenaza|advierte|respond forcefully|further aggression|ready to respond|retaliation|retaliate if)\b/.test(h))return true
  if([typeOf(h),extracted].some(kind=>kind&&['airstrike','clash','drone','artillery'].includes(kind))){
    if(reaction.test(h.replace(/^live updates /,''))||contextOnly.test(h))return true
    if(additionalStrike.test(h)||repeatAction.test(h))return false
    return !freshIncident.test(h)||editionAt(entry)<Date.parse(c.start)+24*3600000
  }
  if(reaction.test(h))return true
  if(/\b(cease ?fire|mediation|evacuat\w*|blockade|humanitarian|naval patrol|negotiations?|alto el fuego|negociaciones|diplomatic talks|peace talks|evacuacion|aid convoy|humanitaria|ground offensive|incursion|withdrawal)\b/.test(h))return false
  return editionAt(entry)<Date.parse(c.start)+24*3600000
}
export interface Candidate {c:Conflict;entry:Entry;article:NewsArticle;fingerprint:string;source:Source;event?:WarEvent;stance:'report'|'dispute'|'structured'|'context'}
export async function makeCandidate(c:Conflict,s:Source,entry:Entry,now:number):Promise<Candidate>{
  const {title,description,published,url}=entry
  const at=editionAt(entry)
  const id=await fingerprint(c.id+'|'+url)
  const actors=mentioned(c,title+' '+description)
  const language=s.kind==='rss'?sourceLanguage(title,s.language):'en'
  const article:NewsArticle={id,conflictId:c.id,title,url,source:s.name,perspective:s.perspective,language,published,fetched:now,rhetoric:tone(title),subjects:actors}
  const hash=await fingerprint(fold(title).replace(/\s+/g,''))
  const candidate:Candidate={c,entry,article,fingerprint:hash,source:s,stance:'context'}
  const cleanTitle=fold(title)
  if(otherEpisode(c.id,title)||airspaceChange(title)||conditional(cleanTitle)||title.includes('?'))return candidate
  if(mentionsTies(cleanTitle)){
    const shift=relationship(c,title)
    if(shift&&at>=Date.parse(c.start)&&s.kind==='rss'){
      candidate.stance=shift.disputed?'dispute':'report'
      candidate.event={id:'article-'+id,conflictId:c.id,title:shift.title,actor:shift.actor,relations:shift.relations,
        event_type:'diplomatic_shift',unit_type:null,published:at,timestamp:at,precision:'minute',timeBasis:entry.observedUpdate?'observation':'publication',
        coordinates:null,precisionKm:null,confidence:null,source_urls:[url],source:s.name,
        status:shift.disputed?'disputed':'reported',articleIds:[id]}
    }
    return candidate
  }
  const incidentText=cleanTitle.replace(/\b(christmas ceasefire|during (?:the )?ceasefire|ceasefire (?:ends|violations?|breaches?|talks))\b/g,' ')
  const event_type=typeOf(incidentText)
  if(openingCoverage(c,entry,event_type))return candidate
  if(/\b(world news in brief|press review|weekly roundup|opinion|editorial|in brief|quarter|annual report|health attack|heart attack|cyber attack|dog attack|market attack|shark attack|panic attack|labor strike|labour strike)\b/.test(cleanTitle))return candidate
  if(event_type==='ceasefire'&&!/\b(begins?|in effect|comes into force|effective|agrees?|agreed|announces?|announced|declares?|declared|signs?|signed|takes effect|starts?|seals?|extend\w*|entre en vigueur|acordaron)\b/.test(cleanTitle))return candidate
  if(event_type==='humanitarian'&&!conflictTerms.test(fold(title+' '+description)))return candidate
  const remove=/\b(might|may|could|if|likely|interview|opinion|analysis|warn\w*|anniversary|years ago|alleged|reportedly|allegedly|accuses?|calls? for|urges?|plans? to|propos\w*|potential|fears?|would|expected)\b/i.test(title)||title.includes('?')
  if(!event_type||remove||at<Date.parse(c.start)||reaction.test(additionalStrike.test(cleanTitle)?cleanTitle.replace(/^live updates /,''):cleanTitle))return candidate
  const disputed=/\b(denies|denied|deny|rejects|rumou?r|not confirmed|false claims?|disputed|hoax)\b/i.test(title)
  const loc=geocode(c,title)
  if(loc&&['diplomatic_shift','ceasefire'].includes(event_type)&&!new RegExp('\\b(?:in|near|over|at) '+fold(loc.place)+'\\b').test(cleanTitle))return candidate
  const actorList=mentioned(c,title)
  const actor=actorList.length?actorList.join(' · '):'Attribution pending'
  candidate.stance=disputed?'dispute':'report'
  candidate.event={id:'article-'+id,conflictId:c.id,title,language,actor,event_type,unit_type:unitFor[event_type],published:at,timestamp:at,precision:'minute',timeBasis:entry.observedUpdate?'observation':'publication',
    coordinates:null,precisionKm:null,confidence:null,...loc,source_urls:[url],source:s.name,status:disputed?'disputed':'reported',articleIds:[id],
  }
  return candidate
}

