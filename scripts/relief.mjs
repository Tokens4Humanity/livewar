// Regional relief mosaics synthesized from public Terrarium elevation samples.
// Terrain attribution and notes are in public/licenses/terrain.md.
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import sharp from 'sharp'
const run=promisify(execFile)
const path='work/geo/dem/'
await mkdir(path,{recursive:true})
await mkdir('public/maps/relief',{recursive:true})
const catalog=JSON.parse(await readFile('data/conflicts/catalog.json'))
const closeups=[
  {id:'korea-yanggu',center:[127.87,38.24],zoom:8.83},
  {id:'korea-taegu',center:[128.69,36.10],zoom:8.60},
  {id:'angola-huambo',center:[15.74,-12.78],zoom:10.58},
  {id:'bosnia-jajce',center:[17.13,44.34],zoom:8.46},
  {id:'ww2-oahu',center:[-157.93,21.41],zoom:8.1},
  {id:'ww2-tokyo',center:[139.8,35.42],zoom:7.25},
  {id:'ww2-normandy',center:[-.774,49.34],zoom:8.42},
  {id:'ww1-somme',center:[2.78,50.02],zoom:8.16},
  {id:'ww1-gallipoli',center:[26.26,40.22],zoom:7.69},
  {id:'ww1-caporetto',center:[13.22,46.13],zoom:7.06}
]
const story=[...closeups,
  {id:'korea',center:[127.6,38.2],zoom:4.94},
  {id:'angola',center:[17.45,-11.05],zoom:4.68},
  {id:'spain',center:[-3.4,40.1],zoom:5.25},
  {id:'bosnia',center:[17.69,44.10],zoom:6.62},
  {id:'ww1',center:[14,47.5],zoom:3.85},{id:'ww2',center:[17,48],zoom:3.72},{id:'vietnam',center:[106.8,16.3],zoom:4.65},...JSON.parse(await readFile('data/conflicts/emerging.json')),{id:'venezuela',center:[-66.99,10.48],zoom:8.06},{id:'strait',center:[9.19,41.32],zoom:8.42},{id:'falklands',center:[-58.81,-51.74],zoom:7.84},{id:'gulf',center:[47.55,29.3],zoom:7.15}]
const cos=Math.cos,rad=Math.PI/180
const clamp=(x,high=1)=>Math.max(0,Math.min(x,high))
const arch=process.argv.includes('--story')
const index='public/maps/relief/index.json'
const meta=arch&&existsSync(index)?JSON.parse(await readFile(index)):{}
for(let c of [...story,...(arch?[]:catalog)]){
  const [lon,lat]=c.center
  const z=Math.ceil(c.zoom+1.05),n=2**z
  const columns=Math.max(8,Math.min(14,Math.ceil(4*2**(z-c.zoom)))),rows=Math.ceil(columns*.89)
  const l=Math.round((lon+180)/360*n-columns/2),top=Math.round((1-Math.asinh(Math.tan(lat*rad))/Math.PI)*n/2-rows/2)
  const width=columns*256,height=rows*256
  const elevation=new Float32Array(width*height)
  const meters=40075016.6856*Math.cos(lat*rad)/(n*256)
  const point=(x,y)=>[(x/n)*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/rad]
  const corners=[point(l,top),point(l+columns,top),point(l+columns,top+rows),point(l,top+rows)]
  const output='public/maps/relief/'+c.id+'.webp'
  meta[c.id]=corners
  if(existsSync(output)&&!process.argv.includes('--refresh'))continue
  let next=0
  async function obtain(){
    while(next<columns*rows){
      let i=next++,x=i%columns,y=Math.floor(i/columns),p=[z,x+l,y+top],f=path+p.join('_')+'.png'
      if(!existsSync(f)){
        const url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+p.join('/')+'.png'
        await run('curl',['--max-time','35','-fsSL','--retry','3',url,'-o',f])
      }
      const raw=await sharp(f).removeAlpha().raw().toBuffer()
      for(let r=0;r<256;r++)for(let q=0;q<256;q++){
        const j=(r*256+q)*3
        elevation[(y*256+r)*width+x*256+q]=raw[j]*256+raw[j+1]+raw[j+2]/256-32768
      }
    }
  }
  await Promise.all(Array.from({length:5},obtain))
  const pixels=Buffer.alloc(width*height*4)
  const sample=(x,y)=>elevation[Math.round(clamp(y,height-1))*width+Math.round(clamp(x,width-1))]
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const j=(y*width+x)*4
    const h=sample(x,y)
    let sun=0
    const shore=h<=0&&(h<0||sample(x+2,y)<=0||sample(x,y-2)<=0)
    for(const [dist,weight] of [[1,.53],[3,.31],[10,.16]]){
      const dx=sample(x+dist,y)-sample(x-dist,y),dy=sample(x,y+dist)-sample(x,y-dist)
      const normal=(dx+dy)/(2*dist*Math.max(33,meters))
      sun+=weight*Math.atan(normal*4.4)
    }
    const grain=(Math.sin(x*579.982+y*1774.105)*47461.877%1)*1.57
    const tone=clamp(sun*41,-0+46)+Math.min(sun*27,0)+Math.log1p(Math.max(0,h))**1.48*1.05+grain
    const sea=Math.max(-.4,1-Math.log(1-Math.min(0,h))/7.8)
    const rgb=shore?[5+sea*2,16+sea*12,32+sea*17]:[29+tone,42+tone*1.04,52+tone*.96]
    for(let k=0;k<3;k++)pixels[j+k]=clamp(Math.round(rgb[k]),246)
    const alpha=clamp(Math.min(x,y,width-x,height-y)/(.125*width))
    pixels[j+3]=Math.round(255*alpha*alpha*(3-2*alpha))
  }
  await sharp(pixels,{raw:{width,height,channels:4}}).webp({quality:89,alphaQuality:80}).toFile(output)
  console.log(c.id,z,width,height,Math.round(meters)+' m/pixel')
}
await writeFile('public/maps/relief/index.json',JSON.stringify(meta))
