import {havana} from '../simulation/airOpening'
import {mapsAt} from '../../shared/territory'
import {dateButton,type Comparison} from '../simulation/comparison'
import type {Conflict,Snapshot} from '../../shared/types'
import {useEffect,useState} from 'react'
import {ArrowLeft,ChevronRight,Download} from 'lucide-react'
import {store,useStore,type Section} from '../app/store'
import {archivePeriod,useArchiveRows} from '../app/archive'
import {CivilianCoverage,CivilianNotes} from './CivilianNotes'
import {archive as campaigns,monitored,datasetDate} from '../../shared/catalog'
import {dateOf,atUTC} from '../../shared/time'
import {External} from './Shared'
import {AlertForm} from './Alerts'
import {Dialog} from './Dialog'
const names={sources:'Sources and methods',coverage:'Source coverage',guide:'Map guide',alerts:'Alert me',unsubscribe:'Email alerts'}
const tabs:[Section,string][]=[['sources','Methods'],['coverage','Coverage'],['guide','Controls']]
function ComparisonSources({pair,frames}:{pair:Comparison;frames:Snapshot[]}){
  return <div className="comparison-sources">
    <h3>{pair.name}</h3>
    {pair.times.map((time,i)=>{
      const f=frames.find(f=>f.timestamp===time&&(f.theater??'all')===pair.theater)
      return <div key={time} className="map-ref">
        <div><button onClick={()=>store().compareMaps(pair.id,time)}>
          {f?.label??pair.titles[i]} <ChevronRight size={13}/>
        </button><small>{dateButton(pair,time,true)}</small></div>
        {f&&<External url={f.url}>{f.source}</External>}
      </div>
    })}
    {pair.change&&pair.id!=='huambo'&&<p>{pair.oneSided?'Stripes mark areas added on the later map. The earlier map leaves their control unresolved.':'Stripes mark the approximate ground between the two positions. Switch dates to see which side held it on each map.'}</p>}
    {pair.detail&&<p>{pair.detail}</p>}
    {pair.source&&<p><External url={pair.source[1]}>{pair.source[0]}</External></p>}
  </div>
}
function ArchiveMaps({c,frames}:{c:Conflict;frames:Snapshot[]}){
  const time=useStore(s=>s.time),view=useStore(s=>s.view)
  const showing=mapsAt(frames,time,view)
  const pair=useStore(s=>s.comparison)
  const year=c.id==='ww1'?1914:c.id==='ww2'?1938:null
  const list=(items:Snapshot[],selectable=false)=>items.map(f=><div key={f.id} className="map-ref">
    <div>{selectable?<button onClick={()=>store().switchView(f.theater??'all',f.timestamp)}>{f.label} <ChevronRight size={13}/></button>:f.label}
      <small>{dateOf(f.timestamp)}{f.theater!=='all'&&' · '+c.views?.find(v=>v.id===f.theater)?.name}</small>
    </div>
    <External url={f.url}>{f.source}</External>
  </div>)
  return <>
    {pair?<ComparisonSources pair={pair} frames={frames}/>:showing.length?list(showing):<p>No dated map for this selection.</p>}
    <details className="method"><summary>All dated maps ({frames.length})</summary>
      <p>Choose a map to jump to its date.</p>
      {list(frames,true)}
    </details>
    <details className="method"><summary>How to read the map</summary>
      <p>{c.id==='vietnam'?'The first map shows military zones. Later maps cover specific fronts and documented areas of control.':c.id==='angola'?'The November 1975 briefing shows broad zones. Later shading covers Huambo only.':year||c.id==='korea'||c.id==='bosnia'?'The gold line follows a dated front or reference boundary. Blue and red indicate the opposing sides near it. The outer fades are visual guides.':'The colored areas show broad phases of the campaign. The gold line marks an approximate front.'} Unshaded areas have no control estimate.</p>
      <p>Compare maps holds the view still while you switch dates. The locator shows the campaign area and highlighted place. Select it to recenter.</p>
      <p>Each front changes on its own dates. Positions stay fixed until a new map or a gap. Select any event for its sources. Street detail and satellite imagery show modern geography.</p>
      {c.id==='angola'&&<p>Huambo uses a 1992 city outline derived from <External url="https://geoservice.dlr.de/web/datasets/wsf_evo">World Settlement Footprint Evolution</External> © 2024 DLR under <External url="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</External>.</p>}
      {!!year&&<p>{year} reference borders by <External url="https://github.com/aourednik/historical-basemaps">Historical Basemaps</External>. <a href={'/maps/historical/world_'+year+'.geojson'} download>GeoJSON</a> · <a href="/maps/historical/LICENSE.txt" target="_blank" rel="noreferrer">GPL 3.0</a></p>}
      <p><a href={'/territory/'+c.id+'.json'} download>Download the map series <Download size={12}/></a></p>
    </details>
  </>
}
function Methods(){
  const c=useStore(s=>s.selected),frames=useStore(s=>s.snapshots),stream=useStore(s=>s.stream)
  const checked=useStore(s=>s.checked)
  const browsing=useStore(s=>!s.selected&&s.page==='archive')
  const archive=browsing||c?.mode==='archive'
  const regional=c?.history?.regional
  const comparison=useStore(s=>s.comparison)
  return <>
    {browsing&&<section>
      <h3>Historical coverage</h3>
      <p>The archive covers {campaigns.length} completed wars and operations. Select a UTC date to find those underway that day, including their first and last days. Ongoing conflicts appear under Active.</p>
      <p>Each dot represents a conflict area. The dates follow the tracked episode and do not imply fighting every day. The globe uses present-day geography. Coverage is incomplete.</p>
      <button className="link" onClick={()=>store().set({section:'coverage'})}>Sources for this selection <ChevronRight size={14}/></button>
    </section>}
    {c&&<section>
      <h3>{c.name}</h3>
      <p>{c.basis} · <External url={c.source}>{dateOf(c.start)}{c.precision==='minute'?' · '+atUTC(Date.parse(c.start))+' UTC':''}</External>{c.precision!=='minute'&&(c.precision==='approximate'?' · Approximate date, clock starts at 00:00 UTC.':' · Date only, clock starts at 00:00 UTC.')}</p>
      {regional&&<>
        <p>{c.subtitle}</p>
        <p><External url={regional.url}>Colombia’s National Centre for Historical Memory (CNMH)</External> · {regional.count.toLocaleString('en-US')} military actions from 1964 to 1988. {regional.monthOnly} have only a month and {regional.yearOnly} only a year. Day-specific map markers require a date and a known municipality.</p>
      </>}
      <p>{c.mode==='simulation'?'Orion Strait uses fictional reports, units and borders on real terrain.':archive?c.views?c.subtitle:'Reconstructed milestones. Open each event for its sources.':c.id==='cuba'?<>The <External url={havana.release.source_urls[1]}>US briefing</External> places bomb release at {atUTC(havana.release.timestamp)} UTC and impact in Havana at {atUTC(havana.impact.timestamp)} UTC. The <External url={havana.order.source_urls[1]}>departure point was undisclosed</External>. The paths and formation are illustrative. One symbol represents the bombs.</>:c.emerging?'News times refer to publication unless the event time is documented.':(c.history?.ucdpCount??c.count).toLocaleString('en-US')+' UCDP records from '+dateOf(c.history?.ucdpFirst??c.firstRecord)+' through '+dateOf(c.last)+'.'}</p>
      {c.mode==='monitored'&&!c.emerging&&<p>Dates mark the tracked episode. Gaps in the record do not mean fighting stopped. Each historical milestone links to its source.</p>}
      {c.mode==='monitored'&&<CivilianNotes c={c}/>}
      {c.shortOperation&&comparison&&<ComparisonSources pair={comparison} frames={frames}/>}
      {archive&&frames.length>0?<ArchiveMaps c={c} frames={frames}/>:frames.length>0?<p>{frames.length} dated maps through {dateOf(frames.at(-1)!.timestamp)}. <a href={'/territory/'+c.id+'.json'} download>Download the map series <Download size={12}/></a></p>:c.mode==='monitored'&&<p>No verified control series for this region.</p>}
    </section>}
    {!archive&&<>
      <section>
        <h3>Reporting</h3>
        <p>{stream==='connected'?'Connected':'Stored data'}{checked?' · Last check '+dateOf(checked)+' at '+atUTC(checked)+' UTC':''}</p>
        <p>Priority feeds every minute. Other feeds and escalation every five minutes. Publication delays vary.</p>
        <button className="link" onClick={()=>store().set({section:'coverage'})}>View coverage and gaps <ChevronRight size={14}/></button>
      </section>
      <details className="method"><summary>How reports are checked</summary>
        <p>Headlines are translated into English automatically. Source links open the original reports.</p>
        <p>Corroboration requires two independent accounts, including one press source, that agree on incident, actor, area and six-hour window. Wire copies, shared publishers and repeated official claims count once when identifiable.</p>
        <p>Contradictions flag a claim for review. Agreement on an incident does not verify its purpose or casualty totals.</p>
        <p>Locations are approximate. Only simulations and historical reconstructions show illustrative routes. Follow local emergency warnings.</p>
      </details>
      <details className="method"><summary>Escalation and outlook</summary>
        <p>The 0–100 score combines kinetic reports (50%), news velocity (30%) and rhetoric (20%). It compares the last 72 hours with the previous 72. Repeated headlines are grouped. GDELT events appear on the map but do not count as kinetic reports. The score can read low where press coverage is thin. Each reporting perspective has equal weight for tone.</p>
        <p>The UCDP baseline takes part of the weight of kinetic reports and news velocity. It is about a quarter of the score when news coverage is full and more when news is sparse. It averages the deaths recorded in fighting over six months on a log scale, and each month counts half as much as the month after it. A steady 10 deaths a month scores 30, where elevated begins. About 83 a month, or 1,000 a year, scores 55, where high begins. About 630 a month scores 80, where critical begins.</p>
        <p>The baseline was tested against the deaths of the following month, from January 2023 to November 2026. It put the conflicts in an order closer to those deaths than the former formula did. The rule was chosen after seeing these same months, so new months still have to confirm it. The part that reads the news has not been tested. <External url="https://github.com/Tokens4Humanity/livewar/blob/main/docs/escalation-index-test.md">Test and results</External></p>
        <p>A higher baseline means more recorded deaths, not that deaths will rise. A low or falling score does not mean people are safe. In the test, deaths rose after most falls of 5 points or more.</p>
        <p>The baseline and the sparklines use UCDP records of fighting only. Attacks on civilians do not change them. Except in Mexico and Ecuador, fighting between armed groups without a government is not counted.</p>
        <p>Outlook percentages are speculative weights for the next 72 hours. Each estimate lists its sources and method.</p>
      </details>
      <details className="method"><summary>Conflict data and licenses</summary>
        <p>{monitored.length} monitored conflicts and organized violence series. The catalog groups related UCDP campaigns and selected non-state violence. Coverage is incomplete.</p>
        <p>Compiled from the <External url="https://ucdp.uu.se/downloads/">Uppsala Conflict Data Program</External> GED and UCDP/PRIO Armed Conflict Dataset 26.1, with provisional Candidate events through {dateOf(datasetDate)}. Locations are rounded and event labels inferred from headlines. Sparklines show the final 30 days of the dataset.</p>
        <p>Adapted under <External url="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</External>. Gleditsch et al. (2002), Sundberg &amp; Melander (2013), Hegre et al. (2020), and <External url="https://doi.org/10.1093/jopres/xjag046">Davies, Pettersson &amp; Öberg (2026)</External>.</p>
        <p>Ukraine control data from <External url="https://github.com/zhukovyuri/VIINA">VIINA 2.0</External>, Yuri Zhukov and Natalie Ayers (2023). Tessellations were merged and generalized. <a href="/territory/ukraine.json" download>Download the derived database</a> under <External url="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</External>. Boundaries do not imply recognition of sovereignty.</p>
      </details>
    </>}
    <details className="method"><summary>Map and artwork</summary>
      <p>Imagery adapted from NASA Earth Observatory <External url="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/">Blue Marble</External> and <External url="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">Black Marble</External>.</p>
      <p>Vectors and place names from <External url="https://www.naturalearthdata.com/">Natural Earth</External>. Relief from <External url="https://registry.opendata.aws/terrain-tiles/">Mapzen Terrain Tiles</External>. <a href="/licenses/terrain.md" target="_blank" rel="noreferrer">Terrain provider credits</a>.</p>
      {archive&&<p>Additional town coordinates adapted from <External url="https://www.geonames.org/">GeoNames</External> under <External url="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</External>. <a href="/maps/historical/NOTICE.md" target="_blank" rel="noreferrer">Locator data and licenses</a>.</p>}
      <p>Original LiveWar models using the <External url="https://geowatch.cc/">GeoWatch</External> sprite format. <a href="/licenses/Geowatch-NOTICE.txt" target="_blank" rel="noreferrer">Notices</a> · <a href="/licenses/flag-icons.txt" target="_blank" rel="noreferrer">Flag icons</a> · Inter by Rasmus Andersson.</p>
    </details>
  </>
}
type Gaps={through:string;unresolved:{id:string;label:string;count:number;last:string;reason:string}[]}
function ArchiveCoverage({war}:{war?:Conflict}){
  const rows=useArchiveRows()
  const selection=war?[war]:rows
  return <section>
    <h3>Archive coverage</h3>
    {selection.length?<p>Dates cover each completed campaign. Open an event or dated map in replay for its sources.</p>:<p>No archived wars match this selection.</p>}
    {selection.map(c=><div key={c.id} className="source-row">
      <div>{c.name}<small>{archivePeriod(c)}</small></div>
      <External url={c.source}>Source</External>
    </div>)}
  </section>
}
function Coverage(){
  const c=useStore(s=>s.selected),page=useStore(s=>s.page)
  if(c?.mode==='archive'||!c&&page==='archive')return <ArchiveCoverage war={c??undefined}/>
  return <ReportingCoverage/>
}
function ReportingCoverage(){
  const [gaps,setGaps]=useState<Gaps|null>(null)
  const c=useStore(s=>s.selected),live=useStore(s=>s.selected?s.live[s.selected.id]:undefined)
  useEffect(()=>{const cancel=new AbortController();fetch('/history/coverage.json',{signal:cancel.signal}).then(r=>r.json() as Promise<Gaps>).then(setGaps).catch(()=>{});return ()=>cancel.abort()},[])
  return <>
    {c?.mode==='simulation'?<section>
      <h3>Orion Strait</h3><p>The one-minute replay follows 13 stages from the first road closure to the ceasefire. Choose a stage to inspect the map. The present view refreshes every five minutes and logs new developments only.</p>
      <p>Northport Dispatch, Meridian Radio and Strait Observer are fictional. Simulation events never trigger email alerts.</p>
    </section>:c?.mode==='monitored'?<section>
      <h3>{c.name}</h3>
      <p>{c.parties.join(' · ')}</p>
      <p>{live?.lastCheck?'Last checked '+dateOf(live.lastCheck)+' · '+atUTC(live.lastCheck)+' UTC.':'Awaiting first check.'} {live?.configured?'AI extraction':'Rule-based extraction'}</p>
      {live?.sources?.map(s=><div key={s.id} className="source-row">
        <div><External url={s.url}>{s.name}</External><small>{s.perspective} · {s.id==='acled'?'6 hr':s.fast?'1 min':'5 min'}{s.note?' · '+s.note:''}</small>
          {s.lastPublished&&<small>Latest in feed {dateOf(s.lastPublished,true)} {atUTC(s.lastPublished)} UTC</small>}</div>
        <span className={s.status==='ok'?'ok':''}>{s.status==='ok'?(s.count??0)+(s.count===1?' match':' matches'):s.status}<small>{s.lastCheck?'Checked '+atUTC(s.lastCheck)+' UTC':'No check yet'}</small>
          {s.status!=='ok'&&s.lastSuccess&&<small>Last OK {dateOf(s.lastSuccess,true)} {atUTC(s.lastSuccess)}</small>}</span>
      </div>)}
    </section>:<section><h3>Reporting by conflict</h3><p>Select an active conflict, then open Reports to see the outlets, groups and latest checks for that conflict. The archive uses curated historical sources.</p></section>}
    <CivilianCoverage/>
    <section><h3>Catalog review</h3>
      <p>The catalog screens state-based series with at least 25 recorded deaths in 2026 and a September–November observation. Related conflicts are grouped. A few separately identified non-state series are included. Additional candidate codes, inactive series and unresolved non-state records remain visible below.</p>
      <p>Other records through {dateOf(datasetDate)} · <a href="/history/coverage.json" download>Download list</a></p>
      {gaps?.unresolved.map(v=><div className="source-row" key={v.id}><div>{v.label}<small>{v.id} · {v.count} records</small></div><span>{v.reason}<small>{dateOf(v.last)}</small></span></div>)}
    </section>
  </>
}
function Guide(){
  return <>
    <section><h3>The globe</h3>
    <p>Hover over a marker to see the parties, duration and escalation. Choose a marker or a conflict in the list to fly into its region. Use the layer menu to hide markers, borders or imagery.</p>
    <p>Drag to move the map with your hand. Select the orbit tool to rotate and tilt a regional view. In orbit mode drag down to raise the camera, up to lower it, or hold Shift to pan. Arrow keys follow each drag. Use a wheel or pinch to zoom.</p></section>
    <section><h3>Regional views</h3><p>Select an event on the map or in the panel for dates, location precision and sources. The rings group activity in the same area. Use Recenter map to return to the whole region.</p>
    <p>On a phone, drag the panel grip up for the full list and down for the map.</p></section>
    <section><h3>Replay</h3>
    <p>Use the histogram to scrub from day zero. Its bars show event density. Where a replay includes attacks on civilians, their bars hang below the line. Select the current date to enter a UTC date and time. At 1×, an overview takes three minutes for a war or 12 seconds for a short operation. Switch to real time to follow elapsed seconds.</p>
    <p>On the archive globe, click or drag the date axis, or enter a date. Arrow keys move one day at a time. Select All dates to clear the filter. Choose a war to open its replay.</p>
    <p>In a historical replay, choose Compare maps and switch between the two dates. Stripes identify the change. Play or scrub to resume the full timeline.</p>
    <p>Space plays or pauses. The [ and ] keys jump between events. The copy button shares a link to the current moment. Escape closes an open panel or returns to the globe.</p>
    </section>
  </>
}
export function InfoDialog(){
  const section=useStore(s=>s.section)
  useEffect(()=>{if(section)store().set({playing:false,hovered:null})},[section])
  if(!section)return null
  const alerts=section==='alerts'||section==='unsubscribe'
  return <Dialog title={names[section]} view={section} className={alerts?'email-dialog':''} onClose={()=>store().set({section:null})}
    tabs={!alerts&&<div className="dialog-tabs">{tabs.map(([key,label])=><button aria-pressed={section===key} key={key} onClick={()=>store().set({section:key})}>{label}</button>)}</div>}>
    {section==='guide'?<Guide/>:section==='coverage'?<Coverage/>:section==='sources'?<Methods/>:<AlertForm remove={section==='unsubscribe'}/>}
  </Dialog>
}
