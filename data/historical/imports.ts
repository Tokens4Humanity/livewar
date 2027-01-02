import type {Conflict} from '../../shared/types'
import {view} from './pack'

// A reviewed public replay can span multiple closed source periods. Store their
// stable keys with the D1 metadata, independently of the visitor-facing clock.
const base={mode:'archive' as const,precision:'day' as const,flags:[],trend:[],mentions:[],types:[],last:'',count:0,firstRecord:'',asOf:''}
export const imports:Conflict[]=[
  {...base,id:'korea',name:'Korean War',label:'Korea',emblem:'medium',region:'East Asia',
    ids:['235'],sourceKeys:['ucdp/235-1949'],center:[127.6,38.2],zoom:4.94,
    start:'1950-06-25T00:00:00Z',end:'1953-07-27T00:00:00Z',basis:'North Korea’s invasion through the armistice',
    subtitle:'Border fighting preceded the June 1950 invasion. The July 1953 armistice stopped large-scale fighting. The parties have yet to sign a peace treaty.',
    parties:['South Korea and UN forces','North Korea and China'],
    source:'https://www.archives.gov/milestone-documents/armistice-agreement-restoration-south-korean-state',
    keywords:['korean peninsula','dprk','rok','seoul','pusan','busan','pyongyang','inchon','incheon','38th parallel','usa','united states','china','armistice'],
    views:[view('south','Southern peninsula',[128.22,35.86],6.58),view('central','Seoul and the central front',[127.5,37.91],6.51),view('north','Northern peninsula',[127.45,40.31],5.78)],
    jumps:[
      {name:'Pusan perimeter · 1950',date:'1950-09-15',view:'south',center:[128.8,36.02],zoom:8.31},
      {name:'Inchon landing · 1950',date:'1950-09-15',view:'central',center:[126.78,37.52],zoom:8.22},
      {name:'Chosin Reservoir · 1950',date:'1950-11-27',view:'north',center:[127.26,40.48],zoom:7.32},
      {name:'Armistice talks · 1951',date:'1951-07-10',view:'central'},
      {name:'Armistice · 1953',date:'1953-07-27',view:'central'}]},
  {...base,id:'angola',name:'Angolan Civil War',label:'Angola',emblem:'armor',region:'Southern Africa',
    ids:['327'],sourceKeys:['ucdp/327-1975','ucdp/327-1998'],center:[17.45,-11.05],zoom:4.68,
    start:'1975-11-11T00:00:00Z',end:'2002-04-04T00:00:00Z',basis:'Independence through the Luena ceasefire agreement',
    subtitle:'The replay starts at independence. Fighting between liberation movements began earlier. The timeline includes the peace process between major rounds of fighting.',
    parties:['MPLA government','UNITA','FNLA'],
    source:'https://sahistory.org.za/article/angolan-civil-war-1975-2002-timeline-events',
    keywords:['luanda','huambo','angola','bicesse','lusaka','luena','savimbi','dos santos','south africa','cuba','cuito cuanavale'],
    views:[view('north','Luanda and the north',[15.6,-8.17],5.89),view('central','Central highlands',[16.32,-12.63],6.36),view('south','Southern Angola',[17.33,-15.58],5.84)],
    jumps:[
      {name:'Cuito Cuanavale · 1988',date:'1988-03-23',view:'south'},
      {name:'Bicesse Accords · 1991',date:'1991-05-31'},
      {name:'Huambo · 1993',date:'1993-03-07',view:'central',center:[15.746,-12.77],zoom:10.58},
      {name:'Lusaka Protocol · 1994',date:'1994-11-20'},
      {name:'Ceasefire · 2002',date:'2002-04-04',view:'north'}]},
  {...base,id:'bosnia',name:'Bosnian War',label:'Bosnia',emblem:'artillery',region:'Southeast Europe',
    ids:['389','398','397'],sourceKeys:['ucdp/389-1992','ucdp/398-1992','ucdp/397-1993'],center:[17.69,44.10],zoom:6.62,
    start:'1992-04-06T00:00:00Z',end:'1995-12-14T00:00:00Z',basis:'Fighting in Sarajevo through the signing of the Dayton agreement',
    subtitle:'The opening marks international recognition and fighting in Sarajevo. Violence had begun earlier elsewhere. This replay covers several fronts and changing alliances.',
    parties:['Bosnian government','Bosnian Serbs','Bosnian Croats'],
    source:'https://www.ohr.int/dayton-peace-agreement/',
    keywords:['bosnia and herzegovina','bih','balkans','yugoslavia','sarajevo','srebrenica','bihac','jajce','dayton','bosniaks','serbia','croatia','nato','republika srpska','bosnian croats'],
    views:[view('sarajevo','Sarajevo and central Bosnia',[18.11,43.98],7.52),view('east','Eastern Bosnia',[19.05,44.15],7.62),view('west','Western Bosnia',[16.92,44.49],7.40)],
    jumps:[
      {name:'Ahmići · 1993',date:'1993-04-16',view:'sarajevo'},
      {name:'Markale market · 1994',date:'1994-02-05',view:'sarajevo'},
      {name:'Srebrenica · 1995',date:'1995-07-11',view:'east'},
      {name:'Jajce · 1995',date:'1995-09-13',view:'west',center:[17.18,44.34],zoom:8.04},
      {name:'Dayton agreement · 1995',date:'1995-12-14'}]},
  // No UCDP record reaches back to 1936, so the source key is the Correlates of War war number.
  {...base,id:'spain',name:'Spanish Civil War',label:'Spain',emblem:'rifleman',region:'Southwest Europe',
    ids:[],sourceKeys:['cow/intra-state-718'],center:[-3.3,40.2],zoom:5.3,
    start:'1936-07-17T00:00:00Z',end:'1939-04-01T00:00:00Z',basis:'Army rising in Spanish Morocco through Franco declaring the war over',
    subtitle:'The replay runs from the army rising on 17 July 1936 to 1 April 1939, when Franco declared the war over. A US Library of Congress study ends the war with a surrender on 31 March.',
    parties:['Spanish Republic','Nationalists'],
    source:'https://warwick.ac.uk/services/library/mrc/collections/digital/scw/timeline2/',
    keywords:['spain','españa','guerra civil','franco','nationalists','republicans','madrid','barcelona','guernica','gernika','international brigades','ebro','teruel'],
    views:[view('north','Northern Spain',[-3.2,43.1],6.6),view('central','Madrid and the centre',[-3.6,40.3],7),view('east','Aragón and Catalonia',[.4,41],6.4),view('south','Southern Spain and Morocco',[-4.6,36.9],5.8)],
    jumps:[
      {name:'Military rising · 1936',date:'1936-07-17',view:'south'},
      {name:'Siege of Madrid · 1936',date:'1936-11-07',view:'central',center:[-3.7,40.42],zoom:8.5},
      {name:'Guernica · 1937',date:'1937-04-26',view:'north',center:[-2.68,43.31],zoom:8.5},
      {name:'Teruel · 1937',date:'1937-12-14',view:'east',center:[-1.11,40.34],zoom:8},
      {name:'Mediterranean · 1938',date:'1938-04-15',view:'east'},
      {name:'Ebro · 1938',date:'1938-07-25',view:'east',center:[.6,41.12],zoom:8.3},
      {name:'War ends · 1939',date:'1939-04-01'}]}
]
