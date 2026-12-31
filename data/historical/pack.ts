import type {ArchiveView,Conflict,EventType,LonLat,Model,Unit,WarEvent} from '../../shared/types'
import sheets from './atlas.json'

export type Entry=[
  date:string, theater:string, title:string, place:string, position:LonLat|null, party:string, side:0|1|2,
  type:EventType, model:Model|null, source:string|number, extraSource?:string|number, note?:string
]
export const view=(id:string,name:string,center:LonLat,zoom:number):ArchiveView=>({id,name,center,zoom})
const atlas=sheets as Record<string,string>
const url=(key:string|number)=>typeof key==='string'?key:atlas[key]
const kinds:Partial<Record<Model,Unit>>={biplane:'airforce',propeller:'airforce',rifleman:'infantry',landship:'armor',medium:'armor',battleship:'naval'}
export function assemble(c:Conflict,entries:Entry[]):WarEvent[]{
  return entries.map(([date,theater,title,place,coordinates,actor,side,event_type,model,source,extra,note],i)=>{
    const source_urls=[url(source)]
    if(extra)source_urls.push(url(extra))
    const regional=event_type==='naval_patrol'||/Sea|Ocean|coast|Front|Gulf/.test(place)
    return {
      id:c.id+'-'+date+'-'+String(i).padStart(3,'0'),conflictId:c.id,theater,timestamp:Date.parse(date+'T00:00:00Z'),
      title,place,coordinates,actor,event_type,side,model:model??undefined,unit_type:model?kinds[model]??model as Unit:null,
      summary:note,precisionKm:!coordinates?null:regional?100:event_type==='clash'?45:25,precision:'day',confidence:null,
      source:typeof source==='number'?'West Point atlas':new URL(source).hostname.replace(/^www\./,''),source_urls,status:'reconstruction'
    }
  })
}
export const ww1Source='https://www.theworldwar.org/learn/about-wwi/key-dates'
export const ww2Source='https://encyclopedia.ushmm.org/content/en/article/world-war-ii-key-dates'
export const vietnamSource='https://www.vietnamwar50th.com/assets/1/7/When_Did_the_Vietnam_War_Start_for_the_United_States.pdf'
const empty={mode:'archive' as const,precision:'day' as const,flags:[],ids:[],trend:[],deaths:[],types:[],last:'',count:0,firstRecord:'',asOf:''}
export const longWars:Conflict[]=[
  {...empty,id:'vietnam',name:'Vietnam War',label:'Vietnam',emblem:'helicopter',region:'Southeast Asia',center:[106.8,16.08],zoom:4.63,
    start:'1955-11-01T00:00:00Z',end:'1975-04-30T00:00:00Z',basis:'US advisory mission in Vietnam through the fall of Saigon',
    subtitle:'The replay starts with the US military advisory mission in 1955. US ground combat units arrived in 1965. Fighting in Vietnam had begun earlier.',
    parties:['North Vietnam and the NLF','South Vietnam and the US'],source:vietnamSource,keywords:['viet nam','usa','america','united states','second indochina war','vietnam/usa','vietnam usa','saigon','tet','viet cong','vietnamese'],
    views:[view('north','North Vietnam',[105.9,20.06],5.49),view('central','Central Vietnam',[107.68,15.1],5.95),view('south','Southern Vietnam',[106.66,10.72],6.42),view('region','Laos and Cambodia',[105.48,15.18],4.95)],
    jumps:[{name:'US combat troops · 1965',date:'1965-03-08',center:[108.12,16.09],zoom:6.92},{name:'Tet Offensive · 1968',date:'1968-01-30'},{name:'Paris agreement · 1973',date:'1973-01-27'},{name:'Final offensive · 1975',date:'1975-03-10',center:[107.78,13.07],zoom:5.42}]},
  {...empty,id:'ww2',name:'World War II',label:'World War II',emblem:'propeller',region:'Global',center:[18.1,50.48],zoom:3.88,
    start:'1939-09-01T00:00:00Z',end:'1945-09-02T00:00:00Z',basis:'Invasion of Poland through Japan’s formal surrender',
    subtitle:'This replay starts with the invasion of Poland in Europe. The war between Japan and China was already under way in 1937.',
    parties:['Allies','Axis powers'],source:ww2Source,keywords:['wwii','ww2','ww 2','world war 2','second world war','d-day','normandy','stalingrad','germany','nazi','soviet','japan','china','poland','britain','france','usa','russia','pacific'],
    views:[view('west','Western Front',[4,49.75],5.07),view('east','Eastern Front',[29.12,51.25],3.98),view('med','Mediterranean',[15.71,37.28],4.17),view('asia','East and Southeast Asia',[113.9,22.17],3.08),view('pacific','Pacific Ocean',[162,14.4],2.96)],
    jumps:[{name:'Fall of France · 1940',date:'1940-05-10',view:'west',center:[5.5,50.2],zoom:5.49},{name:'Barbarossa · 1941',date:'1941-06-22',view:'east'},{name:'Pearl Harbor · 1941',date:'1941-12-07',view:'pacific',center:[-157.93,21.41],zoom:8.1},{name:'D-Day · 1944',date:'1944-06-06',view:'west',center:[-.774,49.34],zoom:8.42},{name:'Berlin · 1945',date:'1945-04-16',view:'east',center:[14.36,52.26],zoom:6.11},{name:'Surrender · 1945',date:'1945-09-02',view:'pacific',center:[139.8,35.42],zoom:7.25}]},
  {...empty,id:'ww1',name:'World War I',label:'World War I',emblem:'biplane',region:'Global',center:[14.69,48.55],zoom:3.98,
    start:'1914-07-28T00:00:00Z',end:'1918-11-11T00:00:00Z',basis:'Declaration of war on Serbia through the Western Front armistice',
    subtitle:'The clock runs from Austria-Hungary’s declaration of war to the armistice on the Western Front. Fighting in East Africa continued after 11 November.',
    parties:['Allies','Central Powers'],source:ww1Source,keywords:['wwi','ww1','ww 1','world war 1','first world war','great war','ottoman','germany','austria','russia','france','britain','usa','serbia','belgium','gallipoli','verdun','somme'],
    views:[view('west','Western Front',[4.48,49.53],5.81),view('east','Eastern Front',[23.35,51.31],4.51),view('south','Italy and the Balkans',[16.23,44.82],4.99),view('middle','Middle East',[36.57,34.4],4.56),view('africa','Africa',[18.34,1.38],3.49),view('pacific','Asia and the Pacific',[153.5,10.16],2.82)],
    jumps:[{name:'The Marne · 1914',date:'1914-09-05',view:'west'},{name:'Gallipoli · 1915',date:'1915-04-25',view:'middle',center:[26.26,40.22],zoom:7.69},{name:'The Somme · 1916',date:'1916-07-01',view:'west',center:[2.78,50.02],zoom:8.16},{name:'Caporetto · 1917',date:'1917-10-24',view:'south',center:[13.22,46.13],zoom:7.06},{name:'Hundred Days · 1918',date:'1918-08-08',view:'west'}]}
]
