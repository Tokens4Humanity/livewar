import {withHistory} from '../data/conflicts/openings'
import {longWars} from '../data/historical/pack'
import {imports} from '../data/historical/imports'
import catalog from '../data/conflicts/catalog.json'
import emerging from '../data/conflicts/emerging.json'
import type {Conflict} from './types'
export const monitored=([...emerging,...catalog] as Conflict[]).map(withHistory)
export const datasetDate=catalog[0].asOf
const empty={ids:[],keywords:[],basis:'Opening of hostilities',precision:'day' as const,mode:'archive' as const,last:'',firstRecord:'',count:0,asOf:'',trend:[],deaths:[],types:[]}
const originals:Conflict[]=[
  {...empty,id:'venezuela',name:'US operation in Venezuela',label:'Venezuela',flags:['ve','us'],region:'Americas',center:[-66.99,10.48],zoom:8.06,parties:['Venezuela','United States'],ids:['277'],start:'2026-01-03T03:46:00Z',end:'2026-01-03T08:29:00Z',precision:'minute',basis:'US authorization at 22:46 EST on 2 January, through the force returning over water',source:'https://www.govinfo.gov/content/pkg/DCPD-202600003/html/DCPD-202600003.htm',subtitle:'Operation Absolute Resolve · 3 January 2026',keywords:['caracas','maduro','absolute resolve','invasion','venezuela raid','usa','united states','captura','operation','january 3'],shortOperation:true},
  {...empty,id:'gulf',name:'Gulf War',label:'Kuwait',flags:['kw','iq','us'],region:'Middle East',center:[47.55,29.3],zoom:6.96,parties:['Iraq','Kuwait','US-led coalition'],start:'1990-08-02T00:00:00Z',end:'1991-02-28T05:00:00Z',source:'https://www.nam.ac.uk/explore/gulf-war',subtitle:'Invasion and liberation of Kuwait'},
  {...empty,id:'falklands',name:'Falklands / Malvinas War',label:'Falklands / Malvinas',flags:['ar','gb'],region:'South Atlantic',center:[-59.28,-51.78],zoom:7.07,parties:['Argentina','United Kingdom'],start:'1982-04-02T00:00:00Z',end:'1982-06-14T23:59:00Z',source:'https://www.nam.ac.uk/explore/british-army-and-falklands-war',subtitle:'The South Atlantic campaign'},
  ...longWars
]
export const archive=[...originals,...imports].sort((a,b)=>b.start.localeCompare(a.start))
export const simulation:Conflict={...empty,id:'strait',mode:'simulation',name:'Orion Strait',label:'Orion Strait',flags:[],region:'Fictional scenario',center:[9.19,41.32],zoom:8.29,parties:['North Union','Coastal Republic'],start:'2026-12-11T06:00:00Z',precision:'minute',basis:'Simulation start',source:'',subtitle:'Fictional coastal conflict'}
export const allConflicts=[...monitored,...archive,simulation]
export const byId=new Map(allConflicts.map(c=>[c.id,c]))
