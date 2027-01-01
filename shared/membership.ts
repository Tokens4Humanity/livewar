import {DAY} from './types'
import {blocs,blocById,type Bloc,type Member} from './blocs'
// The daily membership check. Two sources are read for each bloc: the official
// page the bloc already cites, and Wikidata's "member of" statements, used only to
// cross-check it. A change is published when both agree on two checks at least a
// day apart, so a vandalised statement reverted within a day is never published.
// With one source it stays pending and is shown as such, never applied.
export const wikidata:Record<string,string>={
  nato:'Q7184',csto:'Q318693',aukus:'Q108556886',quad:'Q7268405',eu:'Q458',brics:'Q243630',sco:'Q485207',
  g7:'Q1764511',g20:'Q19771',opec:'Q7795',au:'Q7159','arab-league':'Q7172',asean:'Q7768',oas:'Q123759',
  ecowas:'Q193272',aes:'Q122624387'
}
export const wikidataSource=(id:string)=>({name:'Wikidata',url:'https://www.wikidata.org/wiki/'+wikidata[id]})
export type Source={name:string;url:string}
// One "member of" statement: a country with the years it joined and left, where given.
export type Statement={code:string;from?:number;to?:number}
// The countries an official page names, or null when it could not be read.
export type Page={named:string[]}|null
export type Change={bloc:string;code:string;change:'joined'|'left';year:number;status:'published'|'pending';sources:Source[];found:number}
export type Check={bloc:string;checked:number;official:'read'|'unreadable'}
export type BlocUpdates={checks:Check[];changes:Change[]}
export type Finding=Omit<Change,'bloc'|'status'|'found'>
const current=(members:Member[],year:number)=>members.filter(m=>(m.from??0)<=year&&(m.to===undefined||year<m.to)).map(m=>m.code)
// A page counts as a full list only if it names most current members; a page
// that names few of them says nothing about the ones it leaves out.
export const fullList=(page:Page,members:string[])=>!!page&&members.filter(c=>page.named.includes(c)).length>=.8*members.length
// What the two sources say differs from the members on the site. The official
// page alone never adds a member: pages also name partners, observers and hosts.
export function review(bloc:Bloc,members:Member[],statements:Statement[],page:Page,year:number):Finding[]{
  const now=current(members,year),official=[bloc.source],cross=[wikidataSource(bloc.id)]
  const listed=fullList(page,now)
  const by=new Map<string,Statement[]>()
  for(const s of statements)by.set(s.code,[...by.get(s.code)??[],s])
  const findings:Finding[]=[]
  for(const [code,list] of by){
    const inNow=list.some(s=>(s.from??0)<=year&&(s.to===undefined||year<s.to))
    if(inNow&&!now.includes(code)){
      const from=Math.max(...list.filter(s=>s.to===undefined||year<s.to).map(s=>s.from??year))
      findings.push({code,change:'joined',year:from,sources:page?.named.includes(code)?[...official,...cross]:cross})
    }
    const ended=list.every(s=>s.to!==undefined&&s.to<=year)
    if(ended&&now.includes(code)){
      const to=Math.max(...list.map(s=>s.to!))
      findings.push({code,change:'left',year:to,sources:listed&&!page!.named.includes(code)?[...official,...cross]:cross})
    }
  }
  // A full official list without a current member, while Wikidata still lists it.
  if(listed)for(const code of now)if(!page!.named.includes(code)&&!findings.some(f=>f.code===code))
    findings.push({code,change:'left',year,sources:official})
  return findings
}
// When both sources first agreed on a finding, kept while they keep agreeing; it
// is published once they still agree a day later. Published changes stay.
export function settle(f:Finding,before:{status:Change['status'];agreed:number|null}|undefined,now:number){
  if(before?.status==='published')return {status:'published' as const,agreed:before.agreed}
  const agreed=f.sources.length>1?before?.agreed??now:null
  return {status:agreed!==null&&now-agreed>=DAY?'published' as const:'pending' as const,agreed}
}
// Members with the published changes applied, oldest first.
export function applyChanges(members:Member[],changes:Pick<Change,'code'|'change'|'year'|'status'>[]):Member[]{
  const out=members.map(m=>({...m}))
  for(const c of changes.filter(c=>c.status==='published').sort((a,b)=>a.year-b.year)){
    const open=out.find(m=>m.code===c.code&&m.to===undefined)
    if(c.change==='joined'&&!open)out.push({code:c.code,from:c.year})
    if(c.change==='left'&&open)open.to=c.year
  }
  return out
}
// The site applies the published changes to the lists in shared/blocs once they
// arrive, so every view counts the same members. Applying again starts from the
// lists as written, so it never applies a change twice.
const written=new Map(blocs.map(b=>[b.id,{members:b.members,checked:b.checked}]))
export function applyUpdates(updates:BlocUpdates){
  for(const [id,base] of written){
    const bloc=blocById.get(id)!,check=updates.checks.find(c=>c.bloc===id)
    bloc.members=applyChanges(base.members,updates.changes.filter(c=>c.bloc===id))
    bloc.checked=check?new Date(check.checked).toISOString().slice(0,10):base.checked
  }
}
