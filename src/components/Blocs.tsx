import {useEffect,useRef,useState} from 'react'
import {ChevronDown,Search,X} from 'lucide-react'
import {blocs,blocById,membersOf,membersIn,foundedIn,partyTo,type Bloc,type BlocGroup} from '../../shared/blocs'
import {monitored} from '../../shared/catalog'
import {dateOf} from '../../shared/time'
import {blocColors} from '../globe/layers/blocs'
import {store,useStore,useBlocYear} from '../app/store'
import {External,Tick} from './Shared'

const groups:BlocGroup[]=['Military and defence','Political and economic','Regional']
export const countryName=(code:string)=>new Intl.DisplayNames(['en'],{type:'region'}).of(code.toUpperCase())??code
export function Blocs({legend=true}:{legend?:boolean}){
  const chosen=useStore(s=>s.blocs),onActive=useStore(s=>s.page==='active'&&!s.selected)
  const [open,setOpen]=useState(false),[query,setQuery]=useState('')
  const year=useBlocYear()
  const at=(b:Bloc)=>year===null?{dated:membersOf(b),undated:[] as string[]}:membersIn(b,year)
  const tally=(b:Bloc)=>{
    if(year!==null&&year<foundedIn(b))return 'not yet founded'
    const {dated,undated}=at(b)
    return undated.length?dated.length+' + '+undated.length+' undated':String(dated.length)
  }
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const close=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false)}
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)}
    window.addEventListener('pointerdown',close);window.addEventListener('keydown',key)
    return ()=>{window.removeEventListener('pointerdown',close);window.removeEventListener('keydown',key)}
  },[])
  const q=query.trim().toLowerCase()
  const matches=blocs.filter(b=>!q||[b.name,b.full,...membersOf(b).map(countryName)].join(' ').toLowerCase().includes(q))
  const picked=chosen.map(id=>blocById.get(id)!)
  const both=picked.length===2?at(picked[0]).dated.filter(code=>at(picked[1]).dated.includes(code)):[]
  return <>
    <div className="bloc-bar" ref={ref}>
      <button className="bloc-button glass" aria-expanded={open} onClick={()=>setOpen(!open)}>Blocs<ChevronDown size={14}/></button>
      {picked.map((b,i)=><button key={b.id} className="bloc-chip glass" aria-label={'Remove '+b.name} onClick={()=>store().toggleBloc(b.id)}><i style={{background:blocColors[i]}}/>{b.name}{year!==null&&<small>{tally(b)}</small>}<X size={13}/></button>)}
      {open&&<div className="bloc-menu glass">
        <label className="field"><Search size={15}/><input type="search" autoFocus value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search bloc or country" aria-label="Search blocs"/></label>
        <div className="bloc-list">
          {groups.map(group=>{
            const rows=matches.filter(b=>b.group===group)
            return rows.length>0&&<section key={group}><h3>{group}</h3>{rows.map(b=><button key={b.id} role="checkbox" aria-checked={chosen.includes(b.id)} onClick={()=>store().toggleBloc(b.id)}>
              <Tick on={chosen.includes(b.id)}/><b>{b.name}</b><span>{b.full}</span><small>{tally(b)}</small>
            </button>)}</section>
          })}
          {!matches.length&&<p>No matching bloc</p>}
        </div>
        <p className="bloc-note">Compare up to 2 blocs. {year===null?'Membership checked '+dateOf(Date.parse(blocs[0].checked))+'.':'Members in '+year+', on today’s borders.'}</p>
        {picked.length>0&&<div className="bloc-sources">{picked.map(b=><p key={b.id}><b>{b.name}</b> source: <External url={b.source.url}>{b.source.name}</External>{onActive&&<button className="link" onClick={()=>{store().openCard(b.id);setOpen(false)}}>{b.name} card</button>}</p>)}</div>}
      </div>}
    </div>
    {legend&&picked.length>0&&<section className="bloc-legend glass" aria-label="Chosen blocs">
      {picked.map((b,i)=>{
        const conflicts=monitored.filter(c=>partyTo(c.parties,[b]).length).length
        return <div key={b.id}>
          <p><i style={{background:blocColors[i]}}/>{onActive?<button className="bloc-open" aria-label={'Open the '+b.name+' card'} onClick={()=>store().openCard(b.id)}>{b.name}</button>:<b>{b.name}</b>}<span>{year===null?membersOf(b).length+' countries · '+conflicts+' '+(conflicts===1?'conflict':'conflicts')
            :year<foundedIn(b)?'Founded in '+foundedIn(b):at(b).dated.length+' countries in '+year}</span></p>
          {at(b).undated.length>0&&<small>{at(b).undated.length} more listed with no joining year, outlined with dashes.</small>}
          <small>Source: <External url={b.source.url}>{b.source.name}</External>{b.note&&' · '+b.note}</small>
        </div>
      })}
      {picked.length===2&&<p><i className="both" style={{background:'repeating-linear-gradient(45deg,'+blocColors[0]+' 0 3px,'+blocColors[1]+' 3px 6px)'}}/><b>In both</b><span>{both.length?both.length+' countries':'no country'}</span></p>}
    </section>}
  </>
}
