import type {Conflict} from './types'
import {allConflicts,byId} from './catalog'
import {dateOf} from './time'

// Permanent route keys, independent of list order, editorial names or feeds.
// Keep old aliases when moving a campaign from monitored to the archive.
export const slugs:Record<string,string>={
  cuba:'usa-cuba-101',ukraine:'russia-ukraine-102',sudan:'sudan-civil-war-103',
  gaza:'israel-gaza-104',myanmar:'myanmar-civil-war-105','iran-war':'iran-israel-usa-106',
  lebanon:'israel-hezbollah-107',yemen:'yemen-civil-war-108',somalia:'somalia-109',
  'dr-congo':'eastern-dr-congo-110',ethiopia:'ethiopia-111',pakistan:'pakistan-insurgency-112',
  balochistan:'balochistan-113',mali:'mali-114','burkina-faso':'burkina-faso-115',
  nigeria:'nigeria-116',niger:'niger-117','afghanistan-pakistan':'afghanistan-pakistan-118',
  afghanistan:'afghanistan-119',syria:'syria-120',haiti:'haiti-121',colombia:'colombia-122',
  mozambique:'mozambique-cabo-delgado-123',cameroon:'cameroon-124',iran:'iran-insurgencies-125',
  'south-sudan':'south-sudan-126','west-papua':'west-papua-127',philippines:'philippines-128',
  thailand:'southern-thailand-129',iraq:'iraq-insurgency-130',india:'india-maoist-insurgency-131',
  kashmir:'kashmir-132',kenya:'north-east-kenya-133',car:'central-african-republic-134',
  benin:'northern-benin-135',mexico:'mexico-cartels-136',ecuador:'ecuador-137',
  venezuela:'usa-venezuela-201',gulf:'gulf-war-202',falklands:'falklands-malvinas-203',
  ww1:'world-war-i-204',ww2:'world-war-ii-205',vietnam:'vietnam-war-206',
  korea:'korean-war-207',angola:'angolan-civil-war-208',bosnia:'bosnian-war-209',spain:'spanish-civil-war-210',strait:'orion-strait-simulation'
}
export const site='https://livewar.org'
// A map without the panels, for other sites. Monitored and archived wars only.
export const embedPath=(c:Conflict)=>'/embed'+route(c)
export function embedded(path:string){
  if(!path.startsWith('/embed/'))return null
  const c=lookup(path.slice(6))
  return c&&c.mode!=='simulation'?c:null
}
export const route=(c:Conflict|string)=>'/'+slugs[typeof c==='string'?c:c.id]
export const slugIndex=new Map(allConflicts.map(c=>[route(c),c]))
export const paths=['/','/archive','/forces',...slugIndex.keys()]
export const formPaths=['/alerts','/unsubscribe']
// The wall of days is a page of its own under the archive.
export const daysPath='/archive/days'
paths.push(daysPath)
export function lookup(path:string){
  const key=path.replace(/\/+$/,'')||'/'
  return slugIndex.get(key)??byId.get(key.slice(1))
}
export function pageInfo(path:string){
  if(path===daysPath)return {c:undefined,canonical:path,address:site+path,title:'A war on record every day, 1914 to 2025 | LiveWar',
    desc:'See which war covers each day from 1 January 1914 to 31 December 2025, list every war on record that day and check its sources.',
    image:site+'/preview/livewar.png'}
  const c=lookup(path)
  const canonical=c?route(c):path
  const address=site+canonical
  const topic=c?.mode==='simulation'?'3D conflict simulation':c?.mode==='archive'?'Historical map and replay':'Live map and timeline'
  const title=c?c.name+' – '+topic+' | LiveWar':path==='/archive'?'Historical war maps and replays | LiveWar':
    path==='/forces'?'Military forces by country: spending, personnel and warheads | LiveWar':
    formPaths.includes(path)?'Email alerts | LiveWar':'LiveWar – Global conflict map and historical replay'
  const desc=c?.mode==='archive'?'Replay '+c.name+' from '+dateOf(c.start)+' to '+dateOf(c.end!)+'. Explore the interactive map, chronology and historical sources.':
    c?.mode==='simulation'?'Explore Orion Strait, a fictional 3D conflict simulation with unit movements, control changes, and historical replay.':
    c?'Follow '+c.name+' on a 3D map. Compare reports involving '+c.parties.slice(0,3).join(', ')+', review sources and replay events since '+dateOf(c.start)+'.':
    path==='/forces'?'Rank countries by military spending, active personnel and nuclear warheads, and compare two side by side. Every value shows its source and year.':
    path==='/archive'?'Replay historical wars on interactive maps with a UTC timeline, dated events and original references.':'Explore the global conflict map, compare regional reporting and replay historical campaigns on LiveWar.'
  const image=site+'/preview/'+(c?.id==='ukraine'?'ukraine':'livewar')+'.png'
  return {c,canonical,address,title,desc,image}
}
