import type {Conflict} from '../../shared/types'
import {monitored} from '../../shared/catalog'
// Alias lists follow the same order as the parties in the conflict catalog.
// A mention describes coverage. It is not necessarily a claim by that party.
const groups:Record<string,string[][]>={
  cuba:[['cuban','cubans','cubano','cubanas','cubanos','cubana','habana','havana','diaz canel','díaz-canel'],['united states','estados unidos','estadounidense','estadounidenses','eeuu','ee uu','washington','trump','pentagon','u.s.','us strikes','us attack','us military']],
  ukraine:[['ukrainian','kyiv','zelenskyy','україн','украин','київ','киев'],['russian','moscow','kremlin','putin','росси','росій','москв']],
  sudan:[['saf','sudanese army','al-burhan','الجيش السوداني'],['rsf','dagalo','hemedti','الدعم السريع']],
  gaza:[['israeli','idf','netanyahu','إسرائيل','الاحتلال'],['hamas','al-qassam','حماس'],['islamic jihad','palestinian militants','resistance groups']],
  myanmar:[['junta','tatmadaw','military regime'],['nug','pdf forces','people’s defence force'],['arakan army','kachin','karen army','ethnic rebels']],
  'iran-war':[['iranian','tehran','irgc','ایران'],['israeli','idf','israelis','إسرائيل'],['american','pentagon','u.s.','us forces','washington']],
  lebanon:[['israeli','idf','netanyahu','إسرائيل'],['hizbollah','hezbollah','hizbullah','حزب الله']],
  yemen:[['houthi','houthis','ansarallah','أنصار الله'],['yemeni government','leadership council','plc'],['southern transitional council','stc forces']],
  somalia:[['somali government','somali army','somali national army'],['al shabaab','shabab','al-shabab'],['islamic state in somalia','isis somalia']],
  'dr-congo':[['fardc','congolese army','kinshasa','forces armées de la rdc'],['m23','afc','armée du fleuve congo'],['allied democratic forces'],['milices','wazalendo','codeco']],
  ethiopia:[['ethiopian army','endf','ethiopian government'],['amhara militia'],['oromo liberation army'],['tigray people’s liberation front']],
  pakistan:[['pakistani army','pakistani','islamabad'],['pakistani taliban','tehreek-e-taliban'],['is-k','iskp','isis-k']],
  balochistan:[['pakistani','pakistan army','islamabad'],['bla','blf','baloch liberation army','baloch insurgents']],
  mali:[['malian army','fama','armée malienne'],['gsim','jama’at nusrat'],['azawad','touareg','tuareg'],['islamic state','eigs','état islamique']],
  'burkina-faso':[['burkinabè','burkinabe','burkinabé','armée burkinabè'],['gsim'],['islamic state','eigs','état islamique']],
  nigeria:[['nigerian','abuja'],['islamic state west africa'],['boko haram'],['bandits','gunmen']],
  niger:[['nigerien','nigérienne','niamey'],['gsim'],['islamic state','eigs','état islamique']],
  'afghanistan-pakistan':[['afghan forces','taliban','kabul'],['pakistani','islamabad']],
  afghanistan:[['taliban','kabul government'],['national resistance front'],['iskp','is-k','isis-k'],['afghanistan freedom front']],
  syria:[['syrian army','syrian government','damascus'],['syrian democratic forces','kurdish-led','قسد'],['isis','islamic state','daesh'],['armed factions','militias']],
  haiti:[['haitian police','pnh','haitian government'],['viv ansanm'],['gangs','gang leaders']],
  colombia:[['colombian military','ejército colombiano','gobierno colombiano'],['ejército de liberación nacional'],['farc','disidencias','emc'],['clan del golfo','autodefensas']],
  mozambique:[['mozambican forces','fadm'],['islamic state','insurgents','al-shabaab']],
  cameroon:[['cameroonian','camerounaise'],['ambazonia','anglophone separatists','séparatistes'],['boko haram']],
  iran:[['iranian','irgc','ایران'],['jaish al-adl','jaish-ul-adl'],['pjak','kurdish separatists']],
  'south-sudan':[['sspdf','south sudanese army','kiir'],['splm-io','machar','spla-io']],
  'west-papua':[['indonesian military','tni','indonesian troops'],['west papua national liberation army','tpnpb','free papua']],
  philippines:[['philippine army','afp'],['new people’s army','new people\'s army'],['islamic state','abu sayyaf']],
  thailand:[['thai army','thai military'],['barisan revolusi nasional','separatists']],
  iraq:[['iraqi military','iraqi security forces','baghdad'],['isis','islamic state','daesh'],['militias','armed factions']],
  india:[['indian','security forces'],['maoists','naxalites','maoist']],
  kashmir:[['indian army','indian military'],['militants','lashkar-e-taiba']],
  kenya:[['kenyan','kdf'],['al shabaab','al shabab','al-shabab']],
  car:[['faca','armée centrafricaine'],['coalition des patriotes'],['milices','groupes armés']],
  benin:[['béninoise','beninese','béninois'],['gsim']],
  mexico:[['ejército mexicano','mexican military','guardia nacional','mexican police'],['sinaloa','chapitos','mayos'],['jalisco nueva generación','jalisco new generation'],['cartels','cárteles']],
  ecuador:[['fuerzas armadas','policía nacional','noboa'],['lobos'],['choneros'],['bandas criminales','grupos armados']]
}
export const fold=(s:string)=>s.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu,'').replace(/[^\p{L}\d]+/gu,' ').trim()
export const padded=(s:string)=>' '+fold(s)+' '
export function has(text:string,term:string){
  return /[а-яіїє]/i.test(term)&&term.length>4?text.includes(term):text.includes(' '+term+' ')
}
export const aliases=new Map(monitored.map(c=>[c.id,c.parties.map((p,i)=>[...new Set([p,...(groups[c.id]?.[i]??[])].map(fold).filter(t=>t.length>=3))])]))
export function mentioned(c:Conflict,text:string){
  const n=padded(text)
  const words=aliases.get(c.id)??[]
  return c.parties.filter((party,i)=>words[i]?.some(alias=>has(n,alias))||
    party==='United States'&&/\bUS\b/.test(text))
}
export const keyTerms=new Map(monitored.map(c=>[c.id,c.keywords.map(fold)]))

