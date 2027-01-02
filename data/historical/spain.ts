import type {Entry} from './pack'
const wk='https://warwick.ac.uk/services/library/mrc/collections/digital/scw/timeline2/'
const um='https://encyclopedia.ushmm.org/content/en/article/spanish-civil-war'
const loc='https://countrystudies.us/spain/21.htm'
const d357='https://history.state.gov/historicaldocuments/frus1936v02/d357'
const d185='https://history.state.gov/historicaldocuments/frus1937v01/d185'
const d292='https://history.state.gov/historicaldocuments/frus1937v01/d292'
const d725='https://history.state.gov/historicaldocuments/frus1939v02/d725'
const d736='https://history.state.gov/historicaldocuments/frus1939v02/d736'
const alba='https://alba-valb.org/resource/history/timeline'
const ib='https://international-brigades.org.uk/news-and-blog/content-eyewitness-account-11th-brigades-arrival-madrid/'
const par='https://vscw.ca/en/node/120'
const bcn='https://vscw.ca/en/node/101'
const m63='https://vscw.ca/en/node/63'
const bcc='https://ajuntament.barcelona.cat/memoriademocratica/en/programa/barcelona-bombed-1936-1939-we-want-peace-not-oblivion/'
const ter='https://alba-valb.org/wp-content/uploads/2020/01/Battle-of-Teruel.pdf'
const des='https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/politica-territorial-memoria-democratica/paginas/2025/070225-la-desbanda-lugar-de-memoria.aspx'
const nat='Nationalists',rep='Spanish Republic'
export const spain:Entry[]=[
  ['1936-07-17','south','Army officers rise in Spanish Morocco','Melilla',[-2.94,35.29],nat,1,'clash','rifleman',d357,um,'Generals including Francisco Franco and Emilio Mola set out to overthrow the elected republic.'],
  ['1936-07-18','all','The military rising spreads to mainland Spain','Mainland Spain',null,nat,1,'clash',null,wk,um,'Mass violence followed on both sides. The US Holocaust Memorial Museum says the Nationalists executed 100,000 people during the war. It also counts almost 7,000 Catholic clergy killed, mostly in the first months, often by anarchists and other radicals.'],
  ['1936-07-19','central','The rising is defeated in Madrid and Barcelona','Madrid',[-3.7,40.42],'Government forces and militias',0,'clash','rifleman',wk,undefined,'The rebels soon controlled Morocco, Galicia, Navarre, Old Castile and Seville.'],
  ['1936-08-14','south','Nationalists take Badajoz and massacre civilians','Badajoz',[-6.97,38.88],nat,1,'territorial_capture','rifleman',wk,undefined,'Warwick University estimates that 2,000 to 4,000 civilians were massacred after the capture.'],
  ['1936-09-05','north','Nationalists take Irun','Irun',[-1.79,43.34],nat,1,'territorial_capture','rifleman',wk,undefined,'Retreating Republicans, usually identified as anarchist militants, set large parts of the town on fire.'],
  ['1936-09-09','all','The Non-Intervention Committee first meets','London',[-.12,51.5],'Non-Intervention Committee',2,'diplomatic_shift',null,wk,um,'Germany, Italy and the Soviet Union signed the agreement and openly broke it.'],
  ['1936-09-13','north','Nationalists take San Sebastián','San Sebastián',[-1.98,43.32],nat,1,'territorial_capture','rifleman',wk],
  ['1936-09-27','central','Nationalists relieve the Alcázar of Toledo','Toledo',[-4.02,39.86],nat,1,'territorial_capture','rifleman',wk,undefined,'Government forces had besieged Civil Guards and cadets in the citadel since July.'],
  ['1936-10-01','all','Franco becomes leader of Nationalist Spain','Burgos',[-3.7,42.34],nat,1,'diplomatic_shift',null,wk],
  ['1936-11-07','central','The Nationalist assault on Madrid begins','Madrid',[-3.7,40.42],nat,1,'clash','rifleman',wk,undefined,'The government had left for Valencia the day before. General José Miaja led the defence.'],
  ['1936-11-07','central','Mass killings of prisoners begin at Paracuellos','Paracuellos de Jarama',[-3.53,40.5],'Republican security forces and militias',0,'humanitarian',null,par,undefined,'About 2,500 prisoners from Madrid, held as suspected Nationalist sympathizers, were murdered by 5 December.'],
  ['1936-11-08','central','International Brigade volunteers reach Madrid','Madrid',[-3.7,40.42],'International Brigades',0,'troop_movement','rifleman',ib,undefined,'Accounts differ on whether the 11th Brigade fought that day or only from 13 November.'],
  ['1936-11-18','all','Germany and Italy recognize Franco’s government','Berlin and Rome',null,'Germany and Italy',2,'diplomatic_shift',null,wk],
  ['1937-02-06','central','The Battle of Jarama begins southeast of Madrid','Jarama River',[-3.55,40.31],nat,1,'clash','rifleman',wk,undefined,'The Nationalist offensive to cross the river lasted most of February.'],
  ['1937-02-07','south','Civilians fleeing Málaga are attacked on the Almería road','Málaga to Almería road',[-4.1,36.74],nat,1,'humanitarian',null,des,m63,'Spain’s government says rebel forces kept attacking the column and at least 120,000 people set out. The Virtual Spanish Civil War museum says up to 50,000 continued under fire from planes and ships, and some 5,000 died.'],
  ['1937-02-08','south','Nationalists take Málaga','Málaga',[-4.42,36.72],nat,1,'territorial_capture','rifleman',m63,wk,'The Virtual Spanish Civil War museum says repression in the days after the capture killed at least 4,000 people. Warwick University dates the capture to 7 February.'],
  ['1937-03-08','central','The Battle of Guadalajara begins','Guadalajara Front',[-2.95,40.77],nat,1,'clash','rifleman',wk,alba,'Italian army units fought in the offensive and were defeated. Warwick University ends the battle on 18 March.'],
  ['1937-04-26','north','German and Italian aircraft destroy Guernica','Guernica',[-2.68,43.31],'German and Italian air forces',1,'airstrike','propeller',um,d185,'The three-hour attack killed 200 civilians or more.'],
  ['1937-05-03','east','Republican factions fight in Barcelona','Barcelona',[2.17,41.39],'Rival Republican groups',0,'clash','rifleman',wk,undefined,'Street fighting between communists, socialists and anarchists lasted until 8 May.'],
  ['1937-06-19','north','Nationalists enter Bilbao','Bilbao',[-2.93,43.26],nat,1,'territorial_capture','rifleman',wk],
  ['1937-07-06','central','Republicans attack at Brunete','Brunete',[-4,40.4],rep,0,'clash','rifleman',wk,undefined,'The battle west of Madrid lasted until late July.'],
  ['1937-08-24','east','Republicans open the Belchite offensive in Aragón','Belchite',[-.75,41.3],rep,0,'clash','rifleman',wk,alba,'Republican forces captured Belchite on 6 September.'],
  ['1937-08-26','north','Nationalists capture Santander','Santander',[-3.81,43.46],nat,1,'territorial_capture','rifleman',wk,d292],
  ['1937-10-21','north','Gijón falls and the northern front ends','Gijón',[-5.66,43.54],nat,1,'territorial_capture','rifleman',wk,undefined,'The whole northern coast was now under Nationalist control.'],
  ['1937-12-14','east','Republicans open the Battle of Teruel','Teruel',[-1.11,40.34],rep,0,'clash','rifleman',wk,ter,'The city surrendered to Republican forces on 8 January. A counterattack later forced them back. Some accounts date the start to 15 December.'],
  ['1938-02-22','east','Nationalist counterattack ends the Battle of Teruel','Teruel',[-1.11,40.34],nat,1,'territorial_capture','rifleman',wk,undefined,'The Republicans were forced to retreat.'],
  ['1938-03-09','east','Nationalists launch the Aragón offensive','Aragón Front',[-.8,41.2],nat,1,'troop_movement','rifleman',wk],
  ['1938-03-16','east','Italian aircraft begin three days of raids on Barcelona','Barcelona',[2.17,41.39],'Italian air force',1,'airstrike','propeller',bcn,bcc,'Twelve raids killed 979 people, according to the Virtual Spanish Civil War museum. Barcelona City Council says recent studies offer roughly a thousand dead.'],
  ['1938-04-15','east','Nationalists reach the Mediterranean at Vinaròs','Vinaròs',[.47,40.47],nat,1,'territorial_capture','rifleman',wk,undefined,'This cut Catalonia off from the rest of Republican Spain.'],
  ['1938-07-25','east','Republicans cross the Ebro','Ebro River',[.6,41.12],rep,0,'clash','rifleman',wk,undefined,'Nationalist counterattacks forced them back across the river by 16 November.'],
  ['1938-09-21','all','The Republic announces it will withdraw foreign volunteers','League of Nations, Geneva',[6.14,46.23],'Prime Minister Juan Negrín',0,'diplomatic_shift',null,wk,undefined,'The International Brigades left the front on 4 October.'],
  ['1938-12-23','east','Nationalists launch the Catalonia offensive','Catalonia Front',[.9,41.75],nat,1,'troop_movement','rifleman',wk],
  ['1939-01-26','east','Nationalists enter Barcelona','Barcelona',[2.17,41.39],nat,1,'territorial_capture','rifleman',wk,undefined,'The Republican government had moved to Figueres.'],
  ['1939-02-10','east','Catalonia falls to the Nationalists','Catalonia',[2.8,42.3],nat,1,'territorial_capture','rifleman',wk,um,'Thousands of refugees had fled to France in the preceding week. The US Holocaust Memorial Museum says some 500,000 escaped there when the war ended.'],
  ['1939-02-27','all','Britain and France recognize Franco’s government','London and Paris',null,'Britain and France',2,'diplomatic_shift',null,wk],
  ['1939-03-05','central','Colonel Casado turns against the Republican government','Madrid',[-3.7,40.42],'Casado’s National Defence Council',0,'clash','rifleman',wk,d725,'His coup set off fighting among Republican forces.'],
  ['1939-03-28','central','Nationalists take Madrid','Madrid',[-3.7,40.42],nat,1,'territorial_capture','rifleman',wk,d736,'The city surrendered that morning.'],
  ['1939-04-01','all','Franco declares the war over','Spain',null,nat,1,'ceasefire',null,wk,loc,'A US Library of Congress study instead ends the war with a surrender on 31 March.']
]
