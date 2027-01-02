import {assemble,type Entry} from './pack'
import {firstWar} from './ww1'
import {secondWar} from './ww2'
import {vietnam} from './vietnam'
import {korea} from './korea'
import {angola} from './angola'
import {bosnia} from './bosnia'
import {spain} from './spain'
import {venezuela} from './venezuela'
import type {Conflict,WarEvent,EventType,Unit,LonLat} from '../../shared/types'
const uk='https://www.nam.ac.uk/explore/british-army-and-falklands-war'
const ar='https://www.argentina.gob.ar/noticias/fin-de-la-guerra-continuidad-de-la-disputa-diplomatica'
const landing='https://www.argentina.gob.ar/ejercito/malvinas/defensa/sancarlos'
const start='https://www.argentina.gob.ar/noticias/2-de-abril-dia-del-veterano-y-de-los-caidos-en-la-guerra-de-malvinas-3'
const kuwait='https://www.nam.ac.uk/explore/gulf-war'
const us='https://www.usarcent.army.mil/About/History/Timeline/'
const un='https://main.un.org/securitycouncil/en/sanctions/661/resolutions'
type Stage=[string,string,string,EventType,Unit|null,number,LonLat[],string[],number?]
const campaigns:Record<string,Stage[]>={
  falklands:[
    ['1982-04-02','Argentine forces land near Stanley','Stanley / Puerto Argentino','troop_movement','naval',1,[[-57.52,-51.83],[-57.74,-51.8],[-57.79,-51.72]],[start,uk]],
    ['1982-04-02','Argentine troops occupy the capital','Stanley / Puerto Argentino','territorial_capture','infantry',1,[[-57.79,-51.728],[-57.85,-51.69]],[start,uk]],
    ['1982-04-03','UN Security Council calls for withdrawal','United Nations','diplomatic_shift',null,2,[],['https://docs.un.org/en/S/RES/502(1982)',ar]],
    ['1982-04-05','British task force sails south','South Atlantic','naval_patrol','carrier',0,[[-56.62,-50.32],[-56.71,-50.85],[-56.87,-51.4]],[uk],26],
    ['1982-04-11','Additional British brigade approved','United Kingdom','diplomatic_shift',null,0,[],[uk]],
    ['1982-04-25','British forces retake South Georgia','South Georgia','territorial_capture','naval',0,[[-36.52,-54.28]],[uk]],
    ['1982-05-01','Air operations begin over the islands','Stanley airfield','airstrike','airforce',0,[[-56.99,-51.48],[-57.44,-51.54],[-57.775,-51.685]],[uk,'https://www.iwm.org.uk/history/a-short-history-of-the-falklands-war']],
    ['1982-05-12','Reinforcements depart for the South Atlantic','Southampton','troop_movement',null,0,[],[uk]],
    ['1982-05-14','British raid on Pebble Island','Pebble Island','airstrike','helicopter',0,[[-59.74,-51.05],[-59.61,-51.31]],[uk]],
    ['1982-05-21','Landing at San Carlos Water','San Carlos','troop_movement','naval',0,[[-59.57,-51.168],[-59.22,-51.37],[-59.077,-51.515]],[landing,uk]],
    ['1982-05-21','Argentine aircraft engage landing ships','San Carlos Water','airstrike','airforce',1,[[-60.17,-51.96],[-59.6,-51.721],[-59.14,-51.51]],[landing,uk]],
    ['1982-05-23','British infantry prepares to move south','San Carlos','troop_movement','infantry',0,[[-59.055,-51.56],[-59.024,-51.699]],[uk],4],
    ['1982-05-25','Atlantic Conveyor is struck','Northeast of the islands','airstrike','strike',1,[[-56.96,-50.77]],[uk]],
    ['1982-05-28','Fighting at Darwin and Goose Green','Darwin','clash','infantry',0,[[-58.997,-51.76],[-58.971,-51.81]] ,[uk]],
    ['1982-05-29','Argentine garrison surrenders at Goose Green','Goose Green','territorial_capture','infantry',0,[[-58.974,-51.832]],[uk]],
    ['1982-05-30','British forces advance through Teal Inlet','Teal Inlet','troop_movement','infantry',0,[[-59.013,-51.519],[-58.723,-51.48],[-58.45,-51.555],[-58.219,-51.619]],[uk],4],
    ['1982-06-05','Southern advance reaches the Fitzroy area','Fitzroy','troop_movement','helicopter',0,[[-58.936,-51.829],[-58.229,-51.778]],[uk]],
    ['1982-06-08','Air attacks on the landing ships','Bluff Cove / Fitzroy','airstrike','strike',1,[[-58.216,-51.799]],[uk]],
    ['1982-06-11','Fighting begins on the outer heights','Mount Harriet','clash','infantry',0,[[-58.212,-51.69],[-58.012,-51.704]],[uk]],
    ['1982-06-13','The final approach to Stanley','Wireless Ridge','troop_movement','infantry',0,[[-58.134,-51.632],[-57.926,-51.67]],[uk]],
    ['1982-06-14T23:59','Argentine forces surrender at Stanley','Stanley / Puerto Argentino','ceasefire',null,2,[[-57.85,-51.69]],[ar,uk]]
  ],
  gulf:[
    ['1990-08-02','Iraqi forces cross into Kuwait','Northern Kuwait','troop_movement','armor',1,[[47.69,30.091],[47.729,29.609],[47.968,29.374]],[kuwait,us]],
    ['1990-08-02','Fighting reaches Kuwait City','Kuwait City','clash','infantry',1,[[48.01,29.389]],[kuwait]],
    ['1990-08-04','Iraqi forces consolidate control','Kuwait','territorial_capture','armor',1,[[47.861,29.29]],[kuwait]],
    ['1990-08-06','Security Council imposes sanctions','United Nations','diplomatic_shift',null,2,[],[un,kuwait]],
    ['1990-08-07','Coalition forces begin deploying to Saudi Arabia','Saudi Arabia','troop_movement','airforce',0,[[46.87,27.88],[47.53,28.22]],[us,kuwait],20],
    ['1990-08-08','Iraq announces annexation of Kuwait','Kuwait City','diplomatic_shift',null,1,[[47.98,29.38]],[kuwait]],
    ['1990-11-08','Additional coalition deployments announced','Saudi Arabia','troop_movement','armor',0,[[46.61,27.97],[46.92,28.72]],[kuwait],38],
    ['1990-11-29','Security Council sets a withdrawal deadline','United Nations','diplomatic_shift',null,2,[],['https://docs.un.org/en/S/RES/678(1990)']],
    ['1991-01-15','The withdrawal deadline passes','Kuwait','diplomatic_shift',null,2,[],[kuwait]],
    ['1991-01-17','Operation Desert Storm opens with air attacks','Iraq and Kuwait','airstrike','airforce',0,[[47.118,28.191],[47.272,29.257],[47.786,30.542]],[us,kuwait],4],
    ['1991-01-29','Iraqi forces enter Khafji','Khafji','troop_movement','armor',1,[[48.358,28.702],[48.482,28.432]],[us,'https://history.army.mil/portals/143/Images/Publications/catalog/70-110-1.pdf']],
    ['1991-01-31','Coalition forces regain Khafji','Khafji','territorial_capture','infantry',0,[[48.49,28.425]] ,[us,'https://history.army.mil/portals/143/Images/Publications/catalog/70-110-1.pdf']],
    ['1991-02-24','Coalition ground campaign begins','Western approaches','troop_movement','armor',0,[[46.563,28.76],[46.337,29.52],[46.645,30.196],[47.203,30.345]],[kuwait,us],2.65],
    ['1991-02-24','Coalition formations move north into Kuwait','Southern Kuwait','troop_movement','armor',0,[[47.822,28.431],[47.718,28.935],[47.953,29.306]],[kuwait],2.35],
    ['1991-02-25','Fighting intensifies around the capital','Kuwait City','clash','infantry',0,[[47.937,29.177],[47.99,29.337]],[kuwait]],
    ['1991-02-26','Iraqi forces withdraw north','Kuwait to Iraq','troop_movement','armor',1,[[47.973,29.374],[47.683,29.594],[47.714,30.084]],[kuwait],1.7],
    ['1991-02-27','Kuwait declared liberated','Kuwait City','territorial_capture','infantry',0,[[47.978,29.37]],[kuwait]],
    ['1991-02-28T05:00','Coalition suspends offensive operations','Kuwait','ceasefire',null,2,[[47.99,29.38]],[us,kuwait]]
  ]
}
const longWars:Record<string,Entry[]>={ww1:firstWar,ww2:secondWar,vietnam,korea,angola,bosnia,spain}
export function campaign(c:Conflict):WarEvent[]{
  if(longWars[c.id])return assemble(c,longWars[c.id])
  if(c.id==='venezuela')return venezuela
  const teams=c.id==='falklands'?['United Kingdom','Argentina','International']:['Kuwait and coalition','Iraq','United Nations']
  return campaigns[c.id].map(([d,title,place,event_type,unit_type,side,path,source_urls,span=1],n)=>{
    const timestamp=Date.parse(d+(d.length===10?'T00:00:00Z':':00Z'))
    return {id:c.id+'-'+n,conflictId:c.id,timestamp,end:path.length>1?timestamp+span*86400000:undefined,title,place,event_type,unit_type,actor:teams[side],coordinates:path.at(-1)??null,path:path.length>1?path:undefined,side,precisionKm:path.length?20:null,confidence:null,precision:d.length===10?'day':'minute',source_urls,source:'Campaign history',status:'reconstruction'}
  })
}
