import {dayCount,timeOf,type Band,type Span,type War} from '../../shared/days'
import {clamp} from '../../shared/time'

// One row per year and one column per day of a leap year, so a date keeps its column every year.
const firstYear=1914,cols=366
export const rows=new Date(timeOf(dayCount-1)).getUTCFullYear()-firstYear+1
const monthStart=[0,31,60,91,121,152,182,213,244,274,305,335,366]
const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const monthOf=Array.from({length:cols},(_,c)=>monthStart.findIndex((_,m)=>c<monthStart[m+1]))
const rowOf=new Uint8Array(dayCount),colOf=new Uint16Array(dayCount),dayIn=new Int32Array(rows*cols).fill(-1)
for(let i=0;i<dayCount;i++){
  const d=new Date(timeOf(i)),r=d.getUTCFullYear()-firstYear,c=monthStart[d.getUTCMonth()]+d.getUTCDate()-1
  rowOf[i]=r;colOf[i]=c;dayIn[r*cols+c]=i
}
export const yearLabel=(day:number)=>String(firstYear+rowOf[day])
// The same date in another year. 29 February becomes 28 February.
export function moveYears(day:number,years:number){
  const r=clamp(rowOf[day]+years,0,rows-1),i=dayIn[r*cols+colOf[day]]
  return i<0?dayIn[r*cols+colOf[day]-1]:i
}

export type Grid={small:boolean;width:number;height:number;dpr:number;axis:number;top:number;bottom:number;left:number;right:number;day:number;row:number;line:number;x:number[];x2:number[];y:number[]}
export function gridOf(width:number,room:number,small:boolean,dpr:number):Grid{
  const axis=small?31:36,top=small?14:18,gap=small?1:2
  const day=(width-axis-11*gap)/cols,row=(room-top-1)/rows
  const snap=(n:number)=>Math.round(n*dpr)/dpr
  const x=Array.from({length:cols},(_,c)=>snap(axis+c*day+monthOf[c]*gap))
  const x2=Array.from({length:cols},(_,c)=>snap(axis+(c+1)*day+monthOf[c]*gap))
  const y=Array.from({length:rows+1},(_,r)=>snap(top+r*row))
  return {small,width,height:Math.ceil(y[rows])+1,dpr,axis,top,bottom:y[rows],left:axis,right:x2[cols-1],day,row,line:row*dpr>=5?1/dpr:0,x,x2,y}
}
const tall=(g:Grid,r:number)=>g.y[r+1]-g.y[r]-g.line
export function dayAt(g:Grid,x:number,y:number){
  let r=g.y.findIndex((_,i)=>y<g.y[i+1]),c=g.x2.findIndex(right=>x<right)
  if(r<0)r=y<g.top?0:rows-1
  if(c<0)c=cols-1
  const i=dayIn[r*cols+c]
  return i<0?dayIn[r*cols+c-1]:i
}
// Runs of neighboring days inside one month of one year, as rectangles.
function* boxes(g:Grid,[from,to]:Span){
  for(let i=from;i<=to;){
    const r=rowOf[i],m=monthOf[colOf[i]]
    let e=i
    while(e<to&&rowOf[e+1]===r&&monthOf[colOf[e+1]]===m)e++
    // Close the empty 29 February of a common year.
    const right=colOf[e]===58&&dayIn[r*cols+59]<0?g.x2[59]:g.x2[colOf[e]]
    yield [g.x[colOf[i]],g.y[r],right-g.x[colOf[i]],tall(g,r)] as const
    i=e+1
  }
}

// Colors only tell neighboring bands apart. The world wars share the palest one.
const free='#8ebeff',ground='#0b1420',world={fill:'#efe5d6',ink:'#241a10'}
const tones=[{fill:'#e0a283',ink:'#2b0f0a'},{fill:'#a81f38',ink:'#fff4f2'},{fill:'#d9ab58',ink:'#271603'},{fill:'#d4483f',ink:'#1f0404'}]
export type Tones=Map<string,number>
export function toneBands(bands:Band[],home:Tones=new Map()):Tones{
  const chosen:Tones=new Map(),wanted=(b?:Band)=>b?.war?chosen.get(b.war.id)??home.get(b.war.id):undefined
  bands.forEach((b,i)=>{
    if(!b.war||b.war.world||chosen.has(b.war.id))return
    const near=[wanted(bands[i-1]),wanted(bands[i+1])]
    let tone=wanted(b)
    for(let step=1;tone===undefined||near.includes(tone)&&step<=tones.length;step++)tone=((near[0]??tones.length-1)+step)%tones.length
    chosen.set(b.war.id,tone)
  })
  return chosen
}
const toneOf=(war:War,colors:Tones)=>war.world?world:tones[colors.get(war.id)??0]
export const fillOf=(war:War|null,colors:Tones)=>war?toneOf(war,colors).fill:free

type Ink=CanvasRenderingContext2D
const font=(size:number,weight=650)=>weight+' '+size+'px Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'
// The largest type that fits inside a band, from January or, when clearly larger, up to December.
function label(c:Ink,g:Grid,b:Band&{war:War}){
  const name=b.war.name,least=g.small?8.5:9.5
  let best:{size:number;x:number;wide:number;a:number;z:number}|null=null
  for(const side of [0,1])for(let size=g.small?17:32;size>=least;size-=.5){
    c.font=font(size);c.letterSpacing='-.03em'
    const wide=c.measureText(name).width+size*.76
    if(wide>(g.right-g.left)*.9)continue
    const x=side?g.right-wide:g.left
    const inside=(r:number)=>{
      const from=r===rowOf[b.from]?g.x[colOf[b.from]]:g.left,to=r===rowOf[b.to]?g.x2[colOf[b.to]]:g.right
      return from<=x+.5&&to>=x+wide-.5
    }
    let a=rowOf[b.from],z=rowOf[b.to]
    while(a<=z&&!inside(a))a++
    while(z>=a&&!inside(z))z--
    if(z<a||(z-a+1)*g.row<size*(size<=13?1.04:1.45))continue
    if(!best||size>best.size*1.35)best={size,x,wide,a,z}
    break
  }
  c.letterSpacing='0px'
  return best
}
function drawLabel(c:Ink,g:Grid,b:Band&{war:War},colors:Tones,busy?:ReadonlySet<number>){
  const l=label(c,g,b)
  if(!l)return
  for(let r=l.a;r<=l.z;r++)if(busy?.has(r))return
  const {fill,ink}=toneOf(b.war,colors),middle=(g.y[l.a]+g.y[l.z+1]-g.line)/2,half=l.size*.62
  // Close the gaps between months and years behind the letters, so that no line cuts a word.
  c.fillStyle=fill
  for(let r=l.a;r<=l.z;r++){
    if(g.y[r]>=middle+half||g.y[r+1]<=middle-half)continue
    for(let m=1;m<12;m++){
      const a=g.x2[monthStart[m]-1],z=g.x[monthStart[m]]
      if(z>l.x&&a<l.x+l.wide)c.fillRect(a,g.y[r],z-a,tall(g,r))
    }
    if(r<l.z&&g.y[r+1]<middle+half)c.fillRect(l.x,g.y[r+1]-g.line,l.wide,g.line)
  }
  c.fillStyle=ink;c.font=font(l.size);c.letterSpacing='-.03em';c.textAlign='left';c.textBaseline='alphabetic'
  c.fillText(b.war.name,l.x+l.size*.38,middle+l.size*.364)
  c.letterSpacing='0px'
}
// busy: rows another drawing will cover. A name that would be cut there is left out.
export function drawWall(c:Ink,g:Grid,bands:Band[],colors:Tones,busy?:ReadonlySet<number>){
  c.clearRect(0,0,g.width,g.height)
  for(const b of bands)for(const box of boxes(g,[b.from,b.to])){
    c.fillStyle=ground;c.fillRect(...box)
    c.globalAlpha=b.sure?1:.42;c.fillStyle=fillOf(b.war,colors);c.fillRect(...box);c.globalAlpha=1
  }
  // A hairline between days, once a day is wide enough to carry one.
  if(g.day*g.dpr>=4){
    c.fillStyle='#05080e30'
    for(let i=1;i<cols;i++)if(monthOf[i]===monthOf[i-1])c.fillRect(g.x[i]-1/g.dpr,g.top,1/g.dpr,g.bottom-g.top)
  }
  // The same war can hold two bands in a row when only one of them has certain dates.
  bands.forEach((b,i)=>{
    const {war}=b
    if(!war||bands[i-1]?.war===war)return
    let last=i
    while(bands[last+1]?.war===war)last++
    drawLabel(c,g,{...b,war,to:bands[last].to},colors,busy)
  })
}
// The days of one war over a dimmed wall. It takes the place of the wall below.
export function drawWar(c:Ink,g:Grid,bands:Band[],colors:Tones,war:War){
  const busy=new Set<number>()
  for(const [from,to] of [...war.sure,...war.maybe])for(let r=rowOf[from];r<=rowOf[to];r++)busy.add(r)
  drawWall(c,g,bands,colors,busy)
  c.fillStyle='#05080ebd';c.fillRect(g.left-1,g.top-1,g.right-g.left+2,g.bottom-g.top+1)
  c.fillStyle='#dfe6ef'
  for(const [spans,alpha] of [[war.sure,1],[war.maybe,.45]] as const){
    c.globalAlpha=alpha
    for(const s of spans)for(const box of boxes(g,s))c.fillRect(...box)
  }
  c.globalAlpha=1
}
// The axes sit on the page, so they follow the interface theme. The wall and
// its day marker keep their own colors in both themes.
const ui=(name:string,fallback:string)=>typeof document==='undefined'?fallback:
  getComputedStyle(document.documentElement).getPropertyValue('--'+name).trim()||fallback
// Everything that follows the chosen day: the axes and the marker.
export function drawDay(c:Ink,g:Grid,day:number,hover:number|null){
  const text=ui('text','#fff')
  c.fillStyle=ui('muted','#a8b7cc');c.font=font(g.small?10:11,500);c.textAlign='left';c.textBaseline='alphabetic'
  monthNames.forEach((name,m)=>c.fillText(g.small?name[0]:name,g.x[monthStart[m]],g.top-(g.small?4:6)))
  c.textAlign='right';c.textBaseline='middle'
  const row=rowOf[day],edge=g.axis-(g.small?5:8),center=(r:number)=>g.y[r]+g.row/2
  // A year steps aside for the chosen one and for the label before it.
  let above=-99
  for(const year of [1914,1920,1930,1940,1950,1960,1970,1980,1990,2000,2010,2020]){
    const y=center(year-firstYear)
    if(Math.abs(year-firstYear-row)*g.row<13||y-above<12)continue
    c.fillText(String(year),edge,y);above=y
  }
  const mark=(i:number)=>{
    // Whole at both edges, with room for its outline.
    const w=Math.max(g.day+2,5),h=g.row+4,y=center(rowOf[i])-g.line/2
    const x=clamp((g.x[colOf[i]]+g.x2[colOf[i]])/2,g.left+w/2,g.width-w/2-2)
    c.fillStyle='#04070c';c.beginPath();c.roundRect(x-w/2-2,y-h/2-2,w+4,h+4,3);c.fill()
    c.fillStyle='#fff';c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,1.5);c.fill()
  }
  if(hover!==null&&hover!==day)mark(hover)
  mark(day)
  c.fillStyle=text;c.font=font(g.small?10:11,640);c.fillText(yearLabel(day),edge,center(row))
  c.fillRect(g.axis-3,g.y[row],2,tall(g,row))
}
