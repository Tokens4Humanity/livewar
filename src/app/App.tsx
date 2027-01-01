import {formPaths,pageInfo,route} from '../../shared/routes'
import {archivePath} from '../../shared/era'
import {useLive} from './live'
import {useTheater} from '../simulation/hooks'
import {useEffect,type CSSProperties} from 'react'
import {Globe} from '../globe/Globe'
import {Controls} from '../components/Controls'
import {Timeline} from '../components/Timeline'
import {Era} from '../components/Era'
import {MapContext} from '../components/MapContext'
import {InfoDialog} from '../components/InfoDialog'
import {Sidebar} from '../components/Catalog'
import {Blocs} from '../components/Blocs'
import {ForcesCompare} from '../components/Forces'
import '../styles/forces.css'
import {EmbedFrame} from '../components/Embed'
import '../styles/blocs.css'
import {store,useStore,openRoute,resizePanel,forcesPath} from './store'
export function App(){
  useTheater()
  useLive()
  const collapsed=useStore(s=>s.collapsed),chosen=useStore(s=>s.selected),replay=useStore(s=>s.replay)
  const inClip=useStore(s=>!!s.clip)
  const page=useStore(s=>s.page),section=useStore(s=>s.section),blocs=useStore(s=>s.blocs),card=useStore(s=>s.card)
  const measure=useStore(s=>s.measure),compare=useStore(s=>s.compare)
  const archiveDate=useStore(s=>s.archiveDate)
  const eraHeight=useStore(s=>s.page==='archive'&&!s.selected?s.eraHeight:0),embed=useStore(s=>s.embed)
  // Membership changes published by the daily check apply to every view.
  useEffect(()=>store().loadBlocUpdates(),[])
  // The chosen blocs live in the address, so a comparison can be shared.
  useEffect(()=>{
    const url=new URL(location.href)
    if(!chosen&&page==='forces')return
    if(blocs.length&&!chosen&&(page==='active'||page==='archive'&&archiveDate!==null))url.searchParams.set('blocs',blocs.join(','))
    else url.searchParams.delete('blocs')
    // A card belongs to Active and to a bloc still on the map.
    const open=card&&!chosen&&page==='active'&&blocs.includes(card)?card:null
    if(card&&!open)store().set({card:null})
    if(open)url.searchParams.set('card',open)
    else url.searchParams.delete('card')
    if(url.href!==location.href)history.replaceState(null,'',url.pathname+url.search.replace(/%2C/g,',')+url.hash)
  },[blocs,chosen,page,card,archiveDate])
  // The open measure and the compared countries also live in the address.
  useEffect(()=>{
    if(chosen||page!=='forces')return
    store().loadForces()
    const path=forcesPath()
    if(location.pathname+location.search!==path)history.replaceState(null,'',path)
  },[blocs,chosen,page,measure,compare])
  useEffect(()=>{
    const update=()=>{
      let path=chosen?route(chosen):page==='archive'?'/archive':page==='forces'?'/forces':'/'
      if(formPaths.includes(location.pathname)){
        if(store().section)path=location.pathname
        else history.replaceState(null,'',path==='/archive'?archivePath(store().archiveDate):path)
      }
      const {title,address,desc,image}=pageInfo(path)
      document.title=title
      document.querySelector('link[rel="canonical"]')?.setAttribute('href',address)
      const meta=(key:string,value:string)=>document.querySelector('meta[name="'+key+'"],meta[property="'+key+'"]')?.setAttribute('content',value)
      meta('robots',formPaths.includes(path)?'noindex,nofollow':'index,follow,max-image-preview:large')
      meta('description',desc);meta('og:url',address)
      for(const prefix of ['og:','twitter:']){
        meta(prefix+'title',title);meta(prefix+'description',desc);meta(prefix+'image',image)
      }
      const schema=document.querySelector('script[type="application/ld+json"]')
      if(schema&&JSON.parse(schema.textContent||'{}').url!==address)schema.remove()
    }
    const timer=setTimeout(update,0)
    return ()=>clearTimeout(timer)
  },[chosen,page,section])
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||e.defaultPrevented||e.target instanceof HTMLInputElement||
        e.target instanceof Element&&e.target.closest('.era-popup,.era-axis')||document.querySelector('dialog[open],.layers,.filter-menu,.pick-popup,.bloc-menu'))return
      const s=store()
      if(s.section)s.set({section:null})
      else if(s.clip)s.endClip()
      else if(s.focus)s.set({focus:null})
      else if(s.embed)return
      else if(s.expanded)resizePanel(false)
      else if(s.comparison)s.compareMaps(null)
      else if(s.card)s.openCard(null)
      else if(s.collapsed)s.set({collapsed:false})
      else if(s.selected)s.select(null)
    }
    window.addEventListener('popstate',openRoute);window.addEventListener('keydown',escape,true)
    return ()=>{window.removeEventListener('popstate',openRoute);window.removeEventListener('keydown',escape,true)}
  },[])
  if(embed)return <main className="app embed collapsed selected"><Globe/>{chosen&&<><MapContext c={chosen}/><EmbedFrame c={chosen}/><InfoDialog/></>}</main>
  return <main className={'app'+(collapsed?' collapsed':'')+(chosen?' selected':'')+(replay?' replay':'')+(inClip?' in-clip':'')+(!chosen&&page==='archive'?' browsing-archive':'')+(!chosen&&page==='forces'?' browsing-forces':'')}
    style={eraHeight?{'--era-height':eraHeight+'px'} as CSSProperties:undefined}>
    <Globe/><Controls/><Sidebar/>
    {!chosen&&(page!=='archive'||archiveDate!==null)&&<Blocs legend={page!=='forces'}/>}
    {!chosen&&page==='forces'&&<ForcesCompare/>}
    {chosen&&<><MapContext c={chosen}/><Timeline key={chosen.id} c={chosen}/></>}
    {!chosen&&page==='archive'&&<Era/>}
    <InfoDialog/>
  </main>
}
