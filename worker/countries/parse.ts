import {countries,fuels,type CountryField,type CountryFact,type Fuel,type Indicator} from '../../shared/countries'
import {world} from '../../shared/forces'
export type Fact=CountryFact&{code:string;field:CountryField}
// A reading without a value withdraws what was stored for that field.
export type Reading=Fact|{code:string;field:CountryField;value?:undefined}
const byIso3=new Map(Object.entries(countries).map(([code,c])=>[c.iso3,code]))
// A zero in these series stands for missing data, never for a real count.
const positive=(v:unknown):v is number=>typeof v==='number'&&v>0
export function parseWorldBank(field:Indicator,body:any):Fact[]{
  return (body?.[1]??[]).flatMap((r:any):Fact[]=>{
    // "1W" is the World Bank's world total, which bloc shares are measured against.
    const code=r.country?.id==='1W'?'world':String(r.country?.id).toLowerCase()
    return (world.has(code)||code==='world')&&positive(r.value)?[{code,field,value:r.value,year:Number(r.date)}]:[]
  })
}
// The nine states with nuclear weapons, by the ISO code Our World in Data uses.
const nuclear:Record<string,string>={USA:'us',RUS:'ru',CHN:'cn',FRA:'fr',GBR:'gb',PAK:'pk',IND:'in',ISR:'il',PRK:'kp'}
// Our World in Data republishes the Federation of American Scientists' yearly
// estimates as CSV: entity,code,year,number_of_warheads. A zero is not a stockpile.
const cellsOf=(line:string)=>[...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].slice(0,-1).map(m=>m[1].replace(/^"|"$/g,'').replaceAll('""','"'))
export function parseWarheads(csv:string):Fact[]{
  const [head,...lines]=csv.trim().split(/\r?\n/)
  const columns=cellsOf(head),at=(name:string)=>columns.indexOf(name)
  const [code,year,count]=[at('code'),at('year'),at('number_of_warheads')]
  if(code<0||year<0||count<0)return []
  const latest=new Map<string,Fact>()
  for(const line of lines){
    const cells=cellsOf(line),key=nuclear[cells[code]]
    const fact={code:key,field:'warheads' as const,value:Number(cells[count]),year:Number(cells[year])}
    if(key&&positive(fact.value)&&!((latest.get(key)?.year??0)>fact.year))latest.set(key,fact)
  }
  return [...latest.values()]
}
// ISO codes, three letters then two, of the producers in the energy series.
const producers=new Map(('AFGaf AGOao ALBal AREae ARGar ARMam AUSau AUTat AZEaz BELbe BGDbd BGRbg BHRbh BIHba BLRby BLZbz BOLbo BRAbr BRBbb BRNbn BTNbt BWAbw CANca CHLcl CHNcn CIVci CMRcm CODcd COGcg '+
  'COLco CUBcu CZEcz DEUde DNKdk DZAdz ECUec EGYeg ESPes ETHet FRAfr GABga GBRgb GEOge GHAgh GNQgq GRCgr GTMgt GUYgy HRVhr HUNhu IDNid INDin IRLie IRNir IRQiq ISRil ITAit JORjo JPNjp KAZkz KGZkg '+
  'KHMkh KORkr KWTkw LAOla LBYly LTUlt MARma MEXmx MKDmk MMRmm MNEme MNGmn MOZmz MWImw MYSmy NERne NGAng NLDnl NORno NPLnp NZLnz OMNom PAKpk PERpe PHLph PNGpg POLpl PRKkp QATqa ROUro RUSru RWArw '+
  'SAUsa SDNsd SENsn SRBrs SSDss SURsr SVKsk SVNsi SWZsz SYRsy TCDtd THAth TJKtj TKMtm TLStl TTOtt TUNtn TURtr TWNtw TZAtz UKRua USAus UZBuz VENve VNMvn YEMye ZAFza ZMBzm ZWEzw').split(' ').map(x=>[x.slice(0,3),x.slice(3)]))
// Our World in Data's fossil fuel production: entity,code,year,<fuel>_production_twh.
export function parseEnergy(field:Fuel,csv:string):Reading[]{
  const [head,...lines]=csv.trim().split(/\r?\n/)
  const columns=cellsOf(head),at=(name:string)=>columns.indexOf(name)
  const [code,year,amount]=[at('code'),at('year'),at(fuels[field]+'_production_twh')]
  if(code<0||year<0||amount<0)return []
  const latest=new Map<string,{value:number;year:number}>()
  for(const line of lines){
    const cells=cellsOf(line),key=cells[code]==='OWID_WRL'?'world':producers.get(cells[code])
    const read={value:Number(cells[amount]),year:Number(cells[year])}
    if(key&&cells[amount]!==''&&!((latest.get(key)?.year??0)>read.year))latest.set(key,read)
  }
  // Production that has stopped withdraws the last stored figure.
  return [...latest].map(([key,read]):Reading=>read.value>0?{code:key,field,...read}:{code:key,field})
}
export function parseUnhcr(body:any):Fact[]{
  const latest=new Map<string,any>()
  for(const r of body?.items??[]){
    const code=byIso3.get(r.coo_iso)
    if(code&&!(latest.get(code)?.year>r.year))latest.set(code,r)
  }
  return [...latest].flatMap(([code,r])=>(['refugees','idps'] as const).flatMap((field):Fact[]=>{
    const value=Number(r[field])
    return value>0?[{code,field,value,year:r.year}]:[]
  }))
}
// An item without a label comes back as its identifier, which is not a name.
const named=(label:string)=>!/^Q\d+$/.test(label)
export function parseWikidata(body:any,now:number):Reading[]{
  type Row={url:string;capital:Set<string>;head:Map<string,number|undefined>;established:{date:string;event?:string}[]}
  const rows=new Map<string,Row>()
  for(const b of body?.results?.bindings??[]){
    const code=String(b.code?.value).toLowerCase()
    if(!countries[code])continue
    let r=rows.get(code)
    if(!r)rows.set(code,r={url:String(b.c.value).replace('http://www.wikidata.org/entity/','https://www.wikidata.org/wiki/'),capital:new Set(),head:new Map(),established:[]})
    if(b.capitalLabel)r.capital.add(b.capitalLabel.value)
    const current=!b.died&&!(Date.parse(b.since?.value)>now)&&!(Date.parse(b.until?.value)<=now)
      &&!(Date.parse(b.dissolved?.value)<=now)
    if(b.headLabel&&current)r.head.set(b.headLabel.value,b.since?Number(b.since.value.slice(0,4)):undefined)
    if(b.inception){
      const event=[b.subjectLabel,b.contextLabel,b.causeLabel].map(l=>l?.value).find(l=>l&&named(l))
      r.established.push({date:b.inception.value.slice(0,10),event})
    }
  }
  return [...rows].flatMap(([code,r])=>{
    const url=r.url
    const latest=r.established.sort((a,b)=>a.date.localeCompare(b.date)||Number(!!a.event)-Number(!!b.event)).at(-1)
    const capital=[...r.capital],head=[...r.head.keys()]
    return [
      latest?{code,field:'established',value:latest.date.endsWith('-01-01')?latest.date.slice(0,-6):latest.date,event:latest.event,url}:{code,field:'established'},
      capital.length&&capital.every(named)?{code,field:'capital',value:capital.join(', '),url}:{code,field:'capital'},
      // One unresolved name would leave the list of current holders incomplete.
      head.length&&head.every(named)?{code,field:'head',value:head.join(', '),year:head.length===1?[...r.head.values()][0]:undefined,url}:{code,field:'head'}
    ] as Reading[]
  })
}
