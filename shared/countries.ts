// Countries that appear in monitored conflicts. taxdaq is the slug of the country
// page there; it is left out when TaxDAQ has no page for the country.
export type Country={name:string;iso3:string;taxdaq?:string}
const row=(name:string,iso3:string,taxdaq?:string):Country=>({name,iso3,taxdaq})
export const countries:Record<string,Country>={
  af:row('Afghanistan','AFG','afghanistan'), bf:row('Burkina Faso','BFA','burkina-faso'), bj:row('Benin','BEN'),
  cd:row('DR Congo','COD','congo-kinshasa'), cf:row('Central African Republic','CAF','central-african-republic'),
  cm:row('Cameroon','CMR','cameroon'), co:row('Colombia','COL','colombia'), cu:row('Cuba','CUB','cuba'),
  ec:row('Ecuador','ECU','ecuador'), et:row('Ethiopia','ETH','ethiopia'), ht:row('Haiti','HTI','haiti'),
  id:row('Indonesia','IDN','indonesia'), il:row('Israel','ISR','israel'), in:row('India','IND','india'),
  iq:row('Iraq','IRQ','iraq'), ir:row('Iran','IRN','iran'), ke:row('Kenya','KEN','kenya'),
  lb:row('Lebanon','LBN','lebanon'), ml:row('Mali','MLI','mali'), mm:row('Myanmar','MMR','myanmar-burma'),
  mx:row('Mexico','MEX','mexico'), mz:row('Mozambique','MOZ','mozambique'), ne:row('Niger','NER','niger'),
  ng:row('Nigeria','NGA','nigeria'), ph:row('Philippines','PHL','philippines'), pk:row('Pakistan','PAK','pakistan'),
  ps:row('Palestine','PSE','palestinian-territories'), ru:row('Russia','RUS','russia'), sd:row('Sudan','SDN','sudan'),
  so:row('Somalia','SOM','somalia'), ss:row('South Sudan','SSD'), sy:row('Syria','SYR'),
  th:row('Thailand','THA','thailand'), ua:row('Ukraine','UKR','ukraine'), us:row('United States','USA','united-states'),
  ye:row('Yemen','YEM')
}
export const taxdaqUrl=(code:string)=>countries[code]?.taxdaq&&'https://taxdaq.org/countries/'+countries[code].taxdaq
export const indicators={population:'SP.POP.TOTL',gdp:'NY.GDP.MKTP.CD',military_gdp:'MS.MIL.XPND.GD.ZS',military_usd:'MS.MIL.XPND.CD',personnel:'MS.MIL.TOTL.P1',exports:'NE.EXP.GNFS.CD',arms_exports:'MS.MIL.XPRT.KD'} as const
export type Indicator=keyof typeof indicators
// Energy production, in terawatt-hours a year.
export const fuels={oil_twh:'oil',gas_twh:'gas',coal_twh:'coal'} as const
export type Fuel=keyof typeof fuels
export type CountryField=Indicator|Fuel|'established'|'capital'|'head'|'refugees'|'idps'|'warheads'
export type CountryFact={value:number|string;year?:number;event?:string;url?:string}
export type CountryCard={code:string;name:string;facts:Partial<Record<CountryField,CountryFact&{checked:number}>>}
export function factSource(field:CountryField,code:string,url?:string):{name:string;url:string}{
  if(field in indicators){
    const name=field==='population'||field==='gdp'||field==='exports'?'World Bank':field==='personnel'?'IISS via World Bank':'SIPRI via World Bank'
    return {name,url:'https://data.worldbank.org/indicator/'+indicators[field as Indicator]+'?locations='+code.toUpperCase()}
  }
  if(field==='refugees'||field==='idps')return {name:'UNHCR',url:'https://www.unhcr.org/refugee-statistics/'}
  if(field==='warheads')return {name:'FAS via Our World in Data',url:'https://ourworldindata.org/grapher/nuclear-warhead-stockpiles'}
  return {name:'Wikidata',url:url??'https://www.wikidata.org/'}
}
