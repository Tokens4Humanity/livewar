// Membership of the blocs on the map. A year is given only where the source states
// one; a member without a year counts for every year. Every bloc cites an official
// page: the organisation's own, or a government's or the UN's (see docs/DATA.md).
export type Member={code:string;from?:number;to?:number}
export type BlocGroup='Military and defence'|'Political and economic'|'Regional'
export type Bloc={id:string;name:string;full:string;group:BlocGroup;members:Member[];source:{name:string;url:string};checked:string;note?:string}
// "nato" style lists: codes separated by spaces, optionally code:from or code:from-to.
function list(text:string):Member[]{
  return text.trim().split(/\s+/).map(item=>{
    const [code,years='']=item.split(':')
    const [from,to]=years.split('-').map(Number)
    return {code,...(from?{from}:{}),...(to?{to}:{})}
  })
}
const checked='2026-12-29'
const bloc=(id:string,group:BlocGroup,name:string,full:string,source:Bloc['source'],members:string,note?:string):Bloc=>
  ({id,name,full,group,source,checked,members:list(members),note})
const military='Military and defence',political='Political and economic',regional='Regional'
export const blocs:Bloc[]=[
  bloc('nato',military,'NATO','North Atlantic',{name:'NATO',url:'https://www.nato.int/cps/en/natohq/nato_countries.htm'},
    'al:2009 be:1949 bg:2004 ca:1949 hr:2009 cz:1999 dk:1949 ee:2004 fi:2023 fr:1949 de:1955 gr:1952 hu:1999 is:1949 it:1949 lv:2004 lt:2004 lu:1949 me:2017 mk:2020 nl:1949 no:1949 pl:1999 pt:1949 ro:2004 sk:2004 si:2004 es:1982 se:2024 tr:1952 gb:1949 us:1949'),
  bloc('csto',military,'CSTO','Russia and allies',{name:'CSTO',url:'https://en.odkb-csto.org/structure/'},'am:1992 by:1993 kz:1992 kg:1992 ru:1992 tj:1992'),
  bloc('aukus',military,'AUKUS','Australia, UK, US',{name:'UK Government',url:'https://www.gov.uk/government/news/uk-us-and-australia-launch-new-security-partnership'},'au:2021 gb:2021 us:2021'),
  bloc('quad',military,'Quad','Indo-Pacific',{name:'Australian Foreign Minister',url:'https://www.foreignminister.gov.au/minister/penny-wong/media-release/joint-statement-quad-foreign-ministers-meeting-new-delhi'},'au in:2007 jp:2007 us:2007','A security dialogue, not a treaty alliance.'),
  bloc('eu',political,'EU','European Union',{name:'European Union',url:'https://european-union.europa.eu/principles-countries-history/eu-countries_en'},
    'at:1995 be:1958 bg:2007 hr:2013 cy:2004 cz:2004 dk:1973 ee:2004 fi:1995 fr:1958 de:1958 gr:1981 hu:2004 ie:1973 it:1958 lv:2004 lt:2004 lu:1958 mt:2004 nl:1958 pl:2004 pt:1986 ro:2007 sk:2004 si:2004 es:1986 se:1995 gb:1973-2020'),
  bloc('brics',political,'BRICS','Emerging economies',{name:'Government of India',url:'https://mybharat.gov.in/pages/brics_2026'},'br:2009 ru:2009 in:2009 cn:2009 za:2010 eg:2024 et:2024 ir:2024 ae:2024 id:2025','Full members only. India’s 2026 presidency also lists Saudi Arabia, which is not shown until a second source confirms it.'),
  bloc('sco',political,'SCO','Shanghai Cooperation',{name:'SCO',url:'https://eng.sectsco.org/20170110/192193.html'},'cn:2001 kz:2001 kg:2001 ru:2001 tj:2001 uz:2001 in:2017 pk:2017 ir:2023 by:2024'),
  bloc('g7',political,'G7','Advanced economies',{name:'French Presidency',url:'https://www.elysee.fr/en/G7evian/2025/12/13/what-is-the-g7-1'},'us:1973 gb:1973 de:1973 fr:1973 jp:1973 it:1975 ca:1976'),
  bloc('g20',political,'G20','Largest economies',{name:'German Economy Ministry',url:'https://www.bundeswirtschaftsministerium.de/Redaktion/EN/Textsammlungen/Foreign-Trade/world-economic-summit.html'},'ar au br ca cn fr de in id it jp mx ru sa za kr tr gb us','The European Union and the African Union are also members.'),
  bloc('opec',political,'OPEC','Oil exporters',{name:'US Energy Information Administration',url:'https://www.eia.gov/outlooks/steo/archives/nov26.pdf'},'dz:1969 cg:2018 gq:2017 ga:1975 ir:1960 iq:1960 kw:1960 ly:1962 ng:1971 sa:1960 ve:1960 ae:1967-2026 ao:2007-2023 qa:1961-2019 ec:2007-2020'),
  bloc('au',regional,'African Union','Africa',{name:'African Union',url:'https://au.int/en/member_states/countryprofiles2'},'dz:1963 ao:1975 bj:1963 bw:1966 bf:1963 bi:1963 cm:1963 cv:1975 cf:1963 td:1963 km:1975 cd:1963 cg:1963 dj:1977 eg:1963 gq:1968 er:1993 sz:1968 et:1963 ga:1963 gm:1965 gh:1963 gn:1963 gw:1973 ci:1963 ke:1963 ls:1966 lr:1963 ly:1963 mg:1963 mw:1964 ml:1963 mr:1963 mu:1968 ma:2017 mz:1975 na:1990 ne:1963 ng:1963 rw:1963 eh:1982 st:1975 sn:1963 sc:1976 sl:1963 so:1963 za:1994 ss:2011 sd:1963 tz:1963 tg:1963 tn:1963 ug:1963 zm:1964 zw:1980',
    'Includes suspended members. Years are when each state joined the African Union or, before 2002, the Organisation of African Unity it replaced.'),
  bloc('arab-league',regional,'Arab League','Arab states',{name:'European External Action Service',url:'https://www.eeas.europa.eu/eeas/league-arab-states-las-and-eu_en'},'dz bh km dj eg iq jo kw lb ly mr ma om ps qa sa so sd sy tn ae ye'),
  bloc('asean',regional,'ASEAN','Southeast Asia',{name:'UK Government',url:'https://www.gov.uk/government/publications/uk-asean-association-of-south-east-asian-nations-factsheet/uk-asean-association-of-south-east-asian-nations-factsheet'},'id:1967 my:1967 ph:1967 sg:1967 th:1967 bn:1984 vn:1995 la:1997 mm:1997 kh:1999 tl:2025'),
  bloc('oas',regional,'OAS','Americas',{name:'US Congressional Research Service',url:'https://www.congress.gov/crs_external_products/R/PDF/R47230/R47230.6.pdf'},'ag ar bs bb bz bo br ca cl co cr cu dm do ec sv gd gt gy ht hn jm mx pa py pe kn lc vc sr tt us uy ve ni:1948-2023','Cuba is a member but has not taken part since 1962.'),
  bloc('ecowas',regional,'ECOWAS','West Africa',{name:'ECOWAS',url:'https://www.ecowas.int/member-states/'},'bj cv ci gh gn gw lr ng sn sl gm tg bf:1975-2025 ml:1975-2025 ne:1975-2025'),
  bloc('aes',regional,'Alliance of Sahel States','Mali, Burkina Faso, Niger',{name:'United Nations',url:'https://documents.un.org/doc/undoc/gen/n23/287/81/pdf/n2328781.pdf'},'bf:2023 ml:2023 ne:2023')
]
export const blocById=new Map(blocs.map(b=>[b.id,b]))
// The year a bloc was founded, where it is not the first year on its list.
const founded:Record<string,number>={au:2002,'arab-league':1945,g20:1999}
export const foundedIn=(bloc:Bloc)=>founded[bloc.id]??Math.min(...bloc.members.flatMap(m=>m.from??[]))
// The members in a past year. Nobody is counted before the bloc existed, and a
// member whose joining year is not recorded is kept apart, not assumed.
export function membersIn(bloc:Bloc,year:number){
  if(year<foundedIn(bloc))return {dated:[],undated:[]}
  const codes=membersOf(bloc,year),known=new Set(bloc.members.filter(m=>m.from!==undefined).map(m=>m.code))
  return {dated:codes.filter(code=>known.has(code)),undated:codes.filter(code=>!known.has(code))}
}
// A member that left during a year is still counted in the years before it.
export const membersOf=(bloc:Bloc,year=new Date(bloc.checked).getUTCFullYear())=>
  bloc.members.filter(m=>(m.from??0)<=year&&(m.to===undefined||year<m.to)).map(m=>m.code)
export const blocsOf=(code:string)=>blocs.filter(b=>membersOf(b).includes(code))
// A bloc's note, where it changes what membership means for this country.
export const memberNote=(bloc:Bloc,code:string)=>bloc.id==='au'||(bloc.id==='oas'&&code==='cu')?bloc.note:undefined
// States named as parties in a conflict's own party list, which the conflict panel
// shows and the conflict's source supports. A flag on the list is not evidence of
// taking part, and armed groups or unnamed forces ("Federal forces") are not states.
const stateParties:Record<string,string>={
  Afghanistan:'af',Benin:'bj','Burkina Faso':'bf',Cameroon:'cm',Colombia:'co',Cuba:'cu','DR Congo':'cd',
  'Ecuadorian authorities':'ec','Haitian authorities':'ht',India:'in',Indonesia:'id',Iran:'ir',Iraq:'iq',Israel:'il',
  Kenya:'ke',Mali:'ml','Mexican authorities':'mx',Mozambique:'mz',Niger:'ne',Nigeria:'ng',Pakistan:'pk',
  Philippines:'ph',Russia:'ru','South Sudan':'ss','Syrian authorities':'sy',Thailand:'th',Ukraine:'ua',
  'United States':'us',Venezuela:'ve'
}
export const statesIn=(parties:string[])=>parties.flatMap(p=>stateParties[p]?[stateParties[p]]:[])
export function partyTo(parties:string[],chosen:Bloc[]){
  const states=statesIn(parties)
  return chosen.flatMap(b=>{
    const members=membersOf(b),codes=states.filter(f=>members.includes(f))
    return codes.length?[{bloc:b.id,codes}]:[]
  })
}
export const parseBlocs=(search:string)=>[...new Set((new URLSearchParams(search).get('blocs')??'').split(','))].filter(id=>blocById.has(id)).slice(0,2)
// Choosing a third bloc drops the one chosen first.
export const pickBloc=(chosen:string[],id:string)=>chosen.includes(id)?chosen.filter(x=>x!==id):[...chosen,id].slice(-2)
export const parseCard=(search:string)=>{
  const id=new URLSearchParams(search).get('card')
  return id&&blocById.has(id)?id:null
}
// Joins and departures by year, from the years on the membership list. Members
// listed without a year have no place in it.
export type BlocChange={year:number;joined:string[];left:string[]}
export function blocChanges(bloc:Bloc):BlocChange[]{
  const years=new Map<number,BlocChange>()
  const at=(year:number)=>years.get(year)??years.set(year,{year,joined:[],left:[]}).get(year)!
  for(const m of bloc.members){
    if(m.from)at(m.from).joined.push(m.code)
    if(m.to)at(m.to).left.push(m.code)
  }
  return [...years.values()].sort((a,b)=>a.year-b.year)
}
export const worldFields=['population','gdp','military_usd','oil_twh','gas_twh','coal_twh','exports','arms_exports','warheads'] as const
// The five permanent members of the UN Security Council, each with a veto.
export const permanentSeats=['cn','fr','gb','ru','us']
// A bloc's share of a world total, from each member's latest value. Members without
// a value are named, so a share is never silently short.
export type WorldFact={code:string;field:string;value:number;year:number;checked:number}
// current leaves out values older than the world total, for a series where an old
// figure says nothing about today.
export function shareOf(facts:WorldFact[],field:string,codes:string[],current=false){
  const total=facts.find(f=>f.field===field&&f.code==='world')
  if(!total)return null
  const found=facts.filter(f=>f.field===field&&codes.includes(f.code)&&(!current||f.year===total.year))
  if(!found.length)return null
  const sum=found.reduce((n,f)=>n+f.value,0)
  return {share:sum/total.value,year:total.year,checked:total.checked,
    missing:codes.filter(code=>!found.some(f=>f.code===code)),
    older:found.filter(f=>f.year<total.year).map(f=>f.code)}
}
