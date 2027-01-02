import type {FeatureCollection, LineString, MultiLineString, MultiPolygon, Polygon} from 'geojson'
export type LonLat=[number,number]
export type Mode='monitored'|'simulation'|'archive'
export const units=['airforce','helicopter','drone','infantry','armor','artillery','naval','carrier','strike','base'] as const
export type Unit=typeof units[number]
export const archivalModels=['biplane','propeller','landship','medium','battleship','rifleman'] as const
export const reportModels=['missile','sam','mlrs','submarine','fortification','convoy','smoke'] as const
export type Model=Unit|typeof archivalModels[number]|typeof reportModels[number]|'fighter'|'glide'
export type ArchiveView={id:string;name:string;center:LonLat;zoom:number}
export type ArchiveJump={name:string;date:string;view?:string;center?:LonLat;zoom?:number}
export const eventTypes=['clash','airstrike','artillery','drone','naval_patrol','territorial_capture','troop_movement','diplomatic_shift','base','humanitarian','ceasefire','statement'] as const
// Map readings belong to the archive only, and attacks on civilians to UCDP history packs.
// Keep the ingestion vocabulary and numeric feed codes stable.
export type EventType=typeof eventTypes[number]|'map_observation'|'civilian_attack'
export interface Conflict {
  id:string; name:string; label:string; flags:string[]; region:string; center:LonLat; zoom:number
  parties:string[]; ids:string[]; start:string; end?:string; basis:string; precision:'minute'|'day'|'approximate'
  source:string; keywords:string[]; mode:Mode; last:string; firstRecord:string; count:number; attacks?:number
  history?:{epoch:string; ucdpFirst:string; ucdpCount:number; milestones:WarEvent[]; regional?:{count:number;url:string;unmapped:number;monthOnly:number;yearOnly:number}}
  views?:ArchiveView[]; jumps?:ArchiveJump[]; emblem?:Model
  sourceKeys?:string[]
  asOf:string; emerging?:boolean; shortOperation?:boolean; trend:number[]; deaths:number[]; types:number[]; subtitle?:string
}
export type SourceRole='official'|'context'|'press'
export interface Assessment {
  independent:number; publishers?:number; total:number; disputed:number; opposing?:number; checked:number; reason:string
  sources:{publisher:string;url:string;published:number;observed?:boolean;weight:'counted'|'same origin'|'dispute'|'context';origin?:string}[]
}
// Figures are parsed from the original edition before the title is translated.
export interface Translation {
  from:string; pending?:boolean; figures:{name:string;value:string;kind?:'reported'|'disputed'|'corroborated'}[]
}
export interface LinkedArticle {
  url:string; publisher:string; title:string; published:number; observed?:boolean; origin?:string
  stance:'report'|'dispute'|'context'
}
export type EvidencePage={items:LinkedArticle[];next:string|null}
export type Relations={action:'sever'|'suspend'|'restore';partner:string}
export interface WarEvent {
  relations?:Relations; language?:string; translation?:Translation
  assessment?:Assessment; model?:Model; theater?:string
  id:string; conflictId:string; timestamp:number; end?:number; published?:number; event_type:EventType
  unit_type:Unit|null; actor:string; title:string; coordinates:LonLat|null; precisionKm:number|null
  precision:'minute'|'day'|'range'; source_urls:string[]; source:string; confidence:number|null
  status:'dataset'|'candidate'|'simulated'|'reconstruction'|'reported'|'corroborated'|'disputed'
  calendarPrecision?:'year'|'month'
  timeBasis?:'publication'|'estimate'|'observation'; summary?:string; path?:LonLat[]; side?:number; weight?:number; place?:string; articleIds?:string[]
}
export interface NewsArticle {
  translation?:Translation
  id:string; conflictId:string; title:string; url:string; source:string; perspective:string
  language:string; published:number; fetched:number; rhetoric:number; simulated?:boolean; subjects?:string[]; claimIds?:string[]
  firstSeen?:number; revised?:number; observedUpdate?:number; origin?:string; revision?:number; role?:SourceRole; group?:string
}
export type Control=FeatureCollection<Polygon|MultiPolygon|LineString|MultiLineString,{side:number;label:string;contextKm?:number}>
export interface Snapshot {display?:Control; theater?:string; until?:number; id:string; conflictId:string; timestamp:number; label:string; data:Control; source:string; url:string; status:'reconstruction'|'simulated'|'reported'}
export interface Prediction {
  title:string; probability:number; reason:string; citations:string[]; factors?:{name:string;value:string}[]
}
export interface Outlook {
  asOf:number; model:string; horizon:number; scenarios:Prediction[]; simulated:boolean
}
export interface Reading {
  // Velocity, kinetic and rhetoric describe the news alone. Archive is the score of the deaths UCDP recorded.
  score:number; velocity:number|null; kinetic:number|null; rhetoric:number|null; archive:number|null; asOf:number; coverage:number
}
export interface LiveState {
  aviation?:import('./airspace').AviationSnapshot
  articles:NewsArticle[]; events:WarEvent[]; outlook?:Outlook; reading?:Reading; lastCheck?:number
  sources?:SourceStatus[]; seq:number; updated?:number; configured?:boolean
}
export type SourceStatus={id:string;name:string;perspective:string;url:string;lastSuccess?:number;lastCheck?:number;lastPublished?:number;fetchMs?:number;fast?:boolean;status:string;note?:string;count?:number}
// CNMH case ID, partial ISO date, rounded position, place / actors / action indices.
export type RegionalPack={names:string[];rows:[number,string,number|null,number|null,number,number,number][]}
export type HistoryRow=[number,number,number,number,number,number,number,number,number,number,number]
// An attack on civilians is a row that ends with UCDP's type of violence, 3 for one-sided.
export type HistoryPack={regional?:RegionalPack; names:string[]; rows:HistoryRow[]; attacks?:[...HistoryRow,number][]}
export const DAY=86400000
export const PERIOD=300000
export const descriptions:Record<Unit,string>={infantry:'Infantry',armor:'Armor',airforce:'Aircraft',drone:'Drone',naval:'Warship',base:'Base',strike:'Strike',artillery:'Artillery',carrier:'Carrier',helicopter:'Helicopter'}
export const eventNames:Record<EventType,string>={clash:'Reported fighting',airstrike:'Airstrike',artillery:'Shelling',drone:'Drone activity',naval_patrol:'Naval activity',territorial_capture:'Change of control',troop_movement:'Troop movement',diplomatic_shift:'Diplomatic report',base:'Base',humanitarian:'Humanitarian update',ceasefire:'Ceasefire',statement:'Public statement',map_observation:'Map observation',civilian_attack:'Attack on civilians'}
export const unitFor:Record<EventType,Unit|null>={clash:null,airstrike:'strike',artillery:'artillery',drone:'drone',naval_patrol:'naval',territorial_capture:null,troop_movement:'infantry',diplomatic_shift:null,base:'base',humanitarian:null,ceasefire:null,statement:null,map_observation:null,civilian_attack:null}
