import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {build,readCsv,span,type Counted} from '../data/days/build'
import {early} from '../data/days/early'
import {names} from '../data/days/names'
import wars from '../data/days/wars.json'
import {archive,byId} from '../shared/catalog'
import {alone,countDays,dayCount,dayOf,daysEnd,daysLink,onDay,readDays,timeOf,wall,warYears,type War} from '../shared/days'
import {eraStart} from '../shared/era'
import {renderPage,sitemap} from '../shared/pages'
import {daysPath,pageInfo,paths} from '../shared/routes'

// Ways this page could mislead or break, checked here or in e2e/days.pw.ts:
// a zero that rests on uncertain dates; a month or a year read as an exact day; a year below the
// bar counted as war; a day lost at either end or on 29 February; a source period dropped or used
// twice; a war without a public source; dates that differ from LiveWar's own replays; one color
// read as the only war; a removed war that cannot come back; a link that loses the choice.
const all=wars as War[]
const text=readFileSync('docs/archive-episodes.csv','utf8')
const inventory=readCsv(text),list=readCsv(readFileSync('docs/archive-1914-1945.csv','utf8'))
const at=(date:string)=>dayOf(Date.parse(date))
const date=(day:number)=>new Date(timeOf(day)).toISOString().slice(0,10)
const dates=(s:Counted['sure'])=>s.map(([a,b])=>date(a)+' '+date(b))
const war=(id:string)=>all.find(w=>w.id===id)!

describe('Dates of a war',()=>{
  it('counts every day from 1 January 1914 to 31 December 2025',()=>{
    // 112 years of 365 days and the 28 leap days from 1916 to 2024.
    expect(dayCount).toBe(112*365+28)
    expect(timeOf(0)).toBe(eraStart)
    expect(timeOf(dayCount-1)).toBe(daysEnd)
    expect(date(at('2000-02-29')+1)).toBe('2000-03-01')
  })
  it('keeps the days in doubt apart when a source gives a month or a year',()=>{
    expect(span('1935-06-01','1935-06-14')).toEqual({sure:[[at('1935-06-01'),at('1935-06-14')]],maybe:[]})
    const months=span('1916-02','1917')
    expect(dates(months.sure)).toEqual(['1916-02-29 1917-01-01'])
    expect(dates(months.maybe)).toEqual(['1916-02-01 1916-02-28','1917-01-02 1917-12-31'])
    const year=span('1923','1923')
    expect(year.sure).toEqual([])
    expect(dates(year.maybe)).toEqual(['1923-01-01 1923-12-31'])
    expect(dates(span('1910-11-20','1914-01-03').sure)).toEqual(['1914-01-01 1914-01-03'])
  })
  it('counts only the calendar years that reach 1,000 battle deaths after 1945',()=>{
    const head='episode_key,location,war_years,source_25th_death_date,start_prec2,source_end_date,end_comparison,older_end_date,older_end_prec\n'
    const read=(row:string)=>build(head+row,[],[{id:'a',name:'A',sides:'B',keys:['1-1950']}])[0]
    const exact=read('1-1950,"One, Two",1950 | 1952 | 1955,1950-03-10,1,1955-06-05,same end,1955-06-05,1')
    expect(dates(exact.sure)).toEqual(['1950-03-10 1950-12-31','1952-01-01 1952-12-31','1955-01-01 1955-06-05'])
    expect(exact.maybe).toEqual([])
    const loose=read('1-1950,One,1950 | 1951,1950-03-31,3,1951-12-31,same end,1951-12-31,5')
    expect(dates(loose.sure)).toEqual(['1950-03-31 1951-01-01'])
    expect(dates(loose.maybe)).toEqual(['1950-03-01 1950-03-30','1951-01-02 1951-12-31'])
    // Two releases disagree on the last day, so only the earlier one is certain.
    const split=read('1-1950,One,1950,1950-03-10,1,1950-12-19,different end,1950-08-23,1')
    expect(dates(split.sure)).toEqual(['1950-03-10 1950-08-23'])
    expect(dates(split.maybe)).toEqual(['1950-08-24 1950-12-19'])
    expect(dates(read('1-1950,One,2024 | 2025,2023-10-18,1,,open at cutoff,,').sure)).toEqual(['2024-01-01 2025-12-31'])
  })
})

describe('Records behind the wall',()=>{
  it('is up to date with the register, the names and the inventory',()=>{
    expect(build(text)).toEqual(all)
  })
  it('uses each UCDP period once and gives it a name',()=>{
    const used=[...names.flatMap(n=>n.keys),...early.flatMap(w=>w.keys??[])]
    expect(used.slice().sort()).toEqual(inventory.map(r=>r.episode_key).sort())
    const ids=all.map(w=>w.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(all.map(w=>w.name)).size).toBe(ids.length)
    for(const w of all){
      expect(w.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(w.sure.length+w.maybe.length,w.id).toBeGreaterThan(0)
      expect(w.sources.length,w.id).toBeGreaterThan(0)
      for(const [,url] of w.sources)expect(url).toMatch(/^https?:\/\//)
      expect(w.sides,w.id).toContain(' · ')
    }
  })
  it('dates the early wars from public sources and ties each one to the 1914-1945 list',()=>{
    const known=new Map(list.map(r=>[r.source_key,r])),used=early.flatMap(w=>w.list)
    expect(new Set(used).size).toBe(used.length)
    for(const w of early){
      expect(w.list.length,w.id).toBeGreaterThan(0)
      for(const k of w.list)expect(known.has(k),k).toBe(true)
      for(const [when,url] of [w.from,w.to]){
        expect(when).toMatch(/^\d{4}(-\d\d){0,2}$/)
        expect(url).toMatch(/^https?:\/\//)
        // Their terms do not allow the day dates to be passed on.
        expect(url).not.toContain('correlatesofwar')
      }
      const years=w.list.flatMap(k=>known.get(k)!.years_in_source.split(' | ').map(Number))
      expect(Number(w.from[0].slice(0,4)),w.id).toBeLessThanOrEqual(Math.max(...years))
      expect(Number(w.to[0].slice(0,4)),w.id).toBeGreaterThanOrEqual(Math.min(...years))
    }
  })
  it('keeps the clock of every replay it links to',()=>{
    for(const id of ['ww1','ww2','korea','vietnam','gulf','bosnia']){
      const c=byId.get(id)!,w=all.find(w=>w.page?.[0]===id)!
      expect(dates(w.sure),id).toEqual([c.start.slice(0,10)+' '+c.end!.slice(0,10)])
      expect(w.name).toBe(c.name)
    }
    // Spain keeps the surrender of 31 March here. The replay runs to Franco's notice of 1 April.
    const spain=war('spanish-civil-war')
    expect(spain.page?.[0]).toBe('spain')
    expect(dates(spain.sure)).toEqual(['1936-07-17 1939-03-31'])
    // Angola's replay runs to April 2002. The last year above the bar is 2001.
    expect(dates(war('angolan-civil-war').sure)).toEqual(['1975-11-11 1990-12-31','1992-01-01 1994-12-31','1998-05-02 2001-12-31'])
    // The Falklands War stayed below 1,000 battle deaths, so the archive has it and this page does not.
    expect(archive.some(c=>c.id==='falklands')).toBe(true)
    expect(all.some(w=>w.page?.[0]==='falklands')).toBe(false)
  })
})

describe('Every day since 1914',()=>{
  it('has a war on all 40,908 days without using a single date in doubt',()=>{
    const covered=new Uint8Array(dayCount)
    for(const w of all)for(const [a,b] of w.sure)covered.fill(1,a,b+1)
    expect(covered.indexOf(0)).toBe(-1)
    expect(countDays(wall(all))).toEqual({empty:0,doubt:0})
  })
  it('leaves only the Chinese Civil War from 15 June to 2 October 1935',()=>{
    // The Chaco War stops on 14 June and Italy invades Ethiopia on 3 October. In between there are
    // 16 days of June, 31 of July, 31 of August, 30 of September and 2 of October.
    expect(onDay(all,at('1935-07-01')).map(x=>x.war.name)).toEqual(['Chinese Civil War'])
    expect(alone(all,at('1935-07-01'))).toEqual([at('1935-06-15'),at('1935-10-02')])
    const out=new Set(['chinese-civil-war'])
    expect(countDays(wall(all,out)).empty).toBe(110)
    expect(alone(all,at('1935-07-01'),out)).toEqual([at('1935-06-15'),at('1935-10-02')])
    expect(onDay(all,at('1935-06-14')).map(x=>x.war.name)).toContain('Chaco War')
    expect(onDay(all,at('1935-10-03')).map(x=>x.war.name)).toContain('Second Italo-Ethiopian War')
    // The larger 1914-1945 list, which has only years here, names no fourth war for 1935.
    expect(list.filter(r=>r.years_in_source.includes('1935')).map(r=>r.source_key).sort())
      .toEqual(['inter-state-124','inter-state-127','intra-state-710'])
  })
  it('opens a gap for no other single war',()=>{
    const gaps=all.map(w=>[w.id,countDays(wall(all,new Set([w.id]))).empty] as const).filter(([,n])=>n)
    expect(gaps).toEqual([['chinese-civil-war',110]])
  })
  it('leaves only uncertain days without two other wars',()=>{
    // April has 30 days and May has 30 until the 30th. 21 July to 31 December is 11+31+30+31+30+31.
    const doubt=all.map(w=>[w.id,countDays(wall(all,new Set([w.id]))).doubt] as const).filter(([,n])=>n)
    expect(doubt).toEqual([['sino-japanese-war',60],['mau-mau-uprising',164]])
  })
})

describe('The war each day shows',()=>{
  const toy=(id:string,sure:[number,number][],maybe:[number,number][]=[],world=false)=>({id,name:id,sides:'',sources:[],sure,maybe,...(world?{world}:{})}) as War
  const last=dayCount-1
  const read=(ws:War[],out?:Set<string>)=>wall(ws,out).map(b=>[b.war?.id??null,b.from,b.to,b.sure])
  it('keeps a war until it ends, then takes the one with the most days ahead',()=>{
    const ws=[toy('a',[[0,10]]),toy('b',[[5,20]]),toy('c',[[8,15]]),toy('d',[[21,last]])]
    expect(read(ws)).toEqual([['a',0,10,true],['b',11,20,true],['d',21,last,true]])
  })
  it('gives a world war all its own days',()=>{
    const ws=[toy('a',[[0,last]]),toy('w',[[100,200]],[],true)]
    expect(read(ws)).toEqual([['a',0,99,true],['w',100,200,true],['a',201,last,true]])
  })
  it('uses a date in doubt only when nothing certain is left, and marks an empty day',()=>{
    const ws=[toy('a',[[0,10]],[[11,14]]),toy('b',[[13,20]]),toy('c',[[30,last]])]
    expect(read(ws)).toEqual([['a',0,10,true],['a',11,12,false],['b',13,20,true],[null,21,29,true],['c',30,last,true]])
    expect(countDays(wall(ws))).toEqual({empty:9,doubt:2})
    expect(read(ws,new Set(['b'])).slice(1,3)).toEqual([['a',11,14,false],[null,15,29,true]])
  })
  it('lists every war of a day, the certain ones first',()=>{
    const ws=[toy('a',[],[[0,5]]),toy('b',[[3,9]])]
    expect(onDay(ws,4).map(x=>[x.war.id,x.sure])).toEqual([['b',true],['a',false]])
    expect(onDay(ws,10)).toEqual([])
  })
})

describe('Years shown beside a war',()=>{
  it('writes each stretch that counts, and the stretch around one day',()=>{
    expect(warYears(war('burma-communist-insurgency'))).toBe('1948-1953, 1968-1980, 1982, 1986, 1988')
    expect(warYears(war('chinese-civil-war'))).toBe('1927-1936, 1946-1949')
    expect(warYears(war('chinese-civil-war'),at('1935-07-01'))).toBe('1927-1936')
    expect(warYears(war('six-day-war'))).toBe('1967')
    // It began before the wall does.
    expect(warYears(war('mexican-revolution'))).toBe('1910-1920')
  })
})

describe('Address of the page',()=>{
  it('carries the day and the wars left out, and drops what it does not know',()=>{
    const day=at('1988-01-01'),out=new Set(['vietnam-war','chinese-civil-war'])
    const link=daysLink(day,out)
    expect(link).toBe('/archive/days?date=1988-01-01&without=chinese-civil-war,vietnam-war')
    expect(readDays(link.split('?')[1],all)).toEqual({day,out})
    expect(readDays('date=2026-01-01&without=nothing,vietnam-war',all)).toEqual({day:at('1935-07-01'),out:new Set(['vietnam-war'])})
    expect(readDays('',all)).toEqual({day:at('1935-07-01'),out:new Set()})
  })
  it('has its own title, address and sitemap entry, and reads without JavaScript',()=>{
    expect(paths.filter(p=>p===daysPath)).toHaveLength(1)
    expect(sitemap.split('<loc>https://livewar.org/archive/days</loc>')).toHaveLength(2)
    const titles=paths.map(p=>pageInfo(p).title),texts=paths.map(p=>pageInfo(p).desc)
    expect(new Set(titles).size).toBe(titles.length)
    expect(new Set(texts).size).toBe(texts.length)
    const html=renderPage('<title>x</title><div id="root"></div>',daysPath)
    expect(html).toContain('<link rel="canonical" href="https://livewar.org/archive/days">')
    expect(html).toContain('0 of 40,908 days without a war on record')
    expect(html).toContain('1 January 1914 to 31 December 2025')
    for(const w of all)expect(html,w.id).toContain(w.name.replaceAll("'",'&#39;'))
    expect(html).toContain('href="/world-war-i-204"')
    expect(html).toContain('creativecommons.org/licenses/by/4.0')
  })
})
