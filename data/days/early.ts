import {ww1Source,ww2Source} from '../historical/pack'

// The dates as precise as each source gives them: a day, a month or only a year.
export type Dated=[date:string,source:string]
export type EarlyWar={
  id:string; name:string; sides:string
  // Matching rows in docs/archive-1914-1945.csv, and the UCDP periods that continue the war.
  list:string[]; keys?:string[]
  from:Dated; to:Dated; page?:string; world?:boolean
}
const loc=(country:string,page:number)=>'https://countrystudies.us/'+country+'/'+page+'.htm'
const frus=(path:string)=>'https://history.state.gov/historicaldocuments/'+path
const milestone=(path:string)=>'https://history.state.gov/milestones/'+path

// UCDP starts in 1946. These are the earlier wars LiveWar has dated from sources that are free to
// cite, one by one. The list is a selection. docs/ARCHIVE-IMPORT.md has the rest to review.
export const early:EarlyWar[]=[
  {id:'mexican-revolution',name:'Mexican Revolution',sides:'Mexican governments · Revolutionary armies',
    list:['intra-state-652','intra-state-673'],from:['1910-11-20',loc('mexico',26)],to:['1920-05',loc('mexico',30)]},
  {id:'contestado-war',name:'Contestado War',sides:'Brazil · Settlers of the Contestado region',list:['intra-state-672.5'],
    from:['1912-10','https://www12.senado.leg.br/noticias/materias/2016/07/01/ha-100-anos-o-fim-da-sangrenta-guerra-do-contestado'],
    to:['1916-07','https://www12.senado.leg.br/noticias/materias/2016/07/01/ha-100-anos-o-fim-da-sangrenta-guerra-do-contestado']},
  {id:'world-war-i',name:'World War I',sides:'Allies · Central Powers',list:['inter-state-106'],page:'ww1',world:true,
    from:['1914-07-28',ww1Source],to:['1918-11-11',ww1Source]},
  {id:'finnish-civil-war',name:'Finnish Civil War',sides:'Finnish Whites · Finnish Reds',list:['intra-state-680'],
    from:['1918-01-27',loc('finland',15)],to:['1918-05-16',loc('finland',15)]},
  {id:'russian-civil-war',name:'Russian Civil War',sides:'Red Army · White armies and foreign forces',list:['intra-state-677'],
    from:['1918-04',loc('russia',8)],to:['1922-10-25',frus('frus1922v02/papers')]},
  {id:'estonian-war-of-independence',name:'Estonian War of Independence',sides:'Estonia · Soviet Russia',list:['inter-state-107'],
    from:['1918',loc('estonia',2)],to:['1920-02',loc('estonia',2)]},
  {id:'polish-soviet-war',name:'Polish-Soviet War',sides:'Poland · Soviet Russia',list:['inter-state-109'],
    from:['1919-02','https://eng.ipn.gov.pl/en/news/4377,The-Polish-Soviet-War-of-1920.html'],
    to:['1920-10-18','https://eng.ipn.gov.pl/en/news/4397,Battle-of-Warsaw-1920.html']},
  {id:'greco-turkish-war',name:'Greco-Turkish War',sides:'Greece · Turkish nationalists',list:['inter-state-115'],
    from:['1919-05-15',frus('frus1919Parisv09/d3')],to:['1922-10-11','https://mjp.univ-perp.fr/traites/1922moudania.htm']},
  {id:'central-asian-revolt',name:'Central Asian revolt',sides:'Soviet Russia · Central Asian insurgents, whom the Russians called Basmachi',list:['intra-state-687'],
    from:['1921',loc('tajikistan',7)],to:['1924',loc('tajikistan',7)]},
  {id:'rif-war',name:'Rif War',sides:'Spain and France · Riffian forces',list:['extra-state-449'],
    from:['1921-07','https://artsandculture.google.com/story/the-rif-war-agencia-efe/HQXR34yVgnJIKw?hl=en'],
    to:['1926-05','https://artsandculture.google.com/story/the-rif-war-agencia-efe/HQXR34yVgnJIKw?hl=en']},
  {id:'italo-senussi-war',name:'Second Italo-Senussi War',sides:'Italy · Senussi forces in Libya',list:['extra-state-447'],
    from:['1923',loc('libya',21)],to:['1932-01-24','https://www.avvenire.it/agora/cultura/libia-gli-italiani-che-fecero-il-muro_11718']},
  {id:'great-syrian-revolt',name:'Great Syrian Revolt',sides:'France · Syrian rebels',list:['extra-state-451'],
    from:['1925-07-20',loc('syria',9)],to:['1926-12',frus('frus1926v02/d103')]},
  {id:'cristero-war',name:'Cristero War',sides:'Mexican government · Cristero rebels',list:['intra-state-701'],
    from:['1926','https://www.laits.utexas.edu/jaime/cwp5/crg/english/history'],
    to:['1929-06','https://www.laits.utexas.edu/jaime/cwp5/crg/english/history']},
  {id:'northern-expedition',name:'Northern Expedition',sides:'Chinese Nationalists · Northern warlords',list:['intra-state-700'],
    from:['1926-07',loc('china',21)],to:['1928',loc('china',21)]},
  {id:'chinese-civil-war',name:'Chinese Civil War',sides:'Chinese government · Communist Red Army',
    list:['intra-state-702','intra-state-710','intra-state-723.5'],keys:['202-1946'],
    from:['1927-08-01','http://www.china.org.cn/china/2021-06/10/content_77559864.htm'],to:['1936-12-25',frus('frus1936v04/d460')]},
  {id:'afghan-civil-war-1928',name:'Afghan Civil War of 1928-1929',sides:'King Amanullah · Shinwari rebels, Habibullah and Nadir Khan',list:['intra-state-705'],
    from:['1928-11',loc('afghanistan',19)],to:['1929-10-10',loc('afghanistan',20)]},
  {id:'invasion-of-manchuria',name:'Japanese invasion of Manchuria',sides:'Japan · China',list:['inter-state-121'],
    from:['1931-09-18',milestone('1921-1936/mukden-incident')],to:['1933-05-31',frus('frus1931-41v01/papers')]},
  {id:'chaco-war',name:'Chaco War',sides:'Bolivia · Paraguay',list:['inter-state-124'],
    from:['1932-07',loc('paraguay',15)],to:['1935-06-14',frus('frus1938v05/d153')]},
  {id:'italo-ethiopian-war',name:'Second Italo-Ethiopian War',sides:'Italy · Ethiopia',list:['inter-state-127'],
    from:['1935-10-03',loc('ethiopia',19)],to:['1936-05-05',loc('ethiopia',19)]},
  {id:'arab-revolt',name:'Arab Revolt in Palestine',sides:'United Kingdom · Palestinian Arab rebels',list:['extra-state-454'],
    from:['1936-04','https://www.un.org/unispal/document/auto-insert-199840/'],to:['1939','https://www.un.org/unispal/document/auto-insert-206581/']},
  {id:'spanish-civil-war',name:'Spanish Civil War',sides:'Spanish Republic · Nationalists',list:['intra-state-718'],page:'spain',
    from:['1936-07-17','https://encyclopedia.ushmm.org/content/en/article/spanish-civil-war'],to:['1939-03-31',loc('spain',21)]},
  {id:'sino-japanese-war',name:'Second Sino-Japanese War',sides:'China · Japan',list:['inter-state-130'],
    from:['1937-07-07',milestone('1937-1945/pearl-harbor')],to:['1945-09-02',ww2Source]},
  {id:'khalkhin-gol',name:'Battles of Khalkhin Gol',sides:'Soviet Union and Mongolia · Japan',list:['inter-state-136'],
    from:['1939-05',loc('mongolia',30)],to:['1939-09-16',frus('frus1939v03/d65')]},
  {id:'world-war-ii',name:'World War II',sides:'Allies · Axis powers',list:['inter-state-139'],page:'ww2',world:true,
    from:['1939-09-01',ww2Source],to:['1945-09-02',ww2Source]},
  {id:'winter-war',name:'Winter War',sides:'Finland · Soviet Union',list:['inter-state-142'],
    from:['1939-11-30',loc('finland',19)],to:['1940-03-13',loc('finland',19)]},
  {id:'ukrainian-insurgency',name:'Ukrainian insurgency',sides:'Soviet Union · Ukrainian Insurgent Army',
    list:['intra-state-721','intra-state-722'],keys:['213-1946'],
    from:['1942','https://www.encyclopediaofukraine.com/display.asp?linkpath=pages%5CU%5CK%5CUkrainianInsurgentArmy.htm'],
    to:['1949','https://www.encyclopediaofukraine.com/display.asp?linkpath=pages%5CU%5CK%5CUkrainianInsurgentArmy.htm']},
  {id:'lithuanian-partisan-war',name:'Lithuanian partisan war',sides:'Soviet Union · Lithuanian partisans',
    list:['intra-state-723'],keys:['212-1946'],from:['1944',loc('lithuania',3)],to:['1952',loc('lithuania',3)]},
  {id:'indonesian-revolution',name:'Indonesian National Revolution',sides:'Indonesian republicans · British and Dutch forces',
    list:['extra-state-456'],from:['1945-10-28',loc('indonesia',16)],to:['1949-12-27',loc('indonesia',16)]}
]
