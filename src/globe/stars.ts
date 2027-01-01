import {light} from './theme'

// Sky behind the globe: radial gradient, a faint band, stars and fine grain.
export function stars(canvas:HTMLCanvasElement){
  let seed=812
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  const ratio=Math.min(2,window.devicePixelRatio)
  const w=canvas.clientWidth,h=canvas.clientHeight,day=light()
  if(!w||!h)return
  canvas.width=w*ratio;canvas.height=h*ratio
  const ctx=canvas.getContext('2d')!
  ctx.scale(ratio,ratio)
  const sky=ctx.createRadialGradient(w*.62,h*.48,40,w*.62,h*.48,Math.max(w,h)*.75)
  const stops=day?['#e9ebea','#d6dad8','#b9bfbc']:['#1c2026','#121418','#08090b']
  stops.forEach((color,i)=>sky.addColorStop([0,day?.5:.45,1][i],color))
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-.5)
  const band=ctx.createLinearGradient(0,-h*.35,0,h*.35),tint=day?'120,130,140':'210,220,232'
  band.addColorStop(0,`rgba(${tint},0)`);band.addColorStop(.5,`rgba(${tint},.048)`);band.addColorStop(1,`rgba(${tint},0)`)
  ctx.fillStyle=band;ctx.fillRect(-w,-h*.35,w*2,h*.7);ctx.restore()
  for(let i=0;i<w*h/(day?300:240);i++){
    const x=random()*w,y=random()*h,s=random()**5,alpha=(.12+s*.7)*random()
    ctx.fillStyle=day?`rgba(255,255,255,${Math.min(1,alpha*1.6+.25)})`:`rgba(232,236,240,${alpha})`
    if(day){ctx.shadowColor='rgba(60,70,78,.28)';ctx.shadowBlur=1.6+s*3;ctx.shadowOffsetY=.4}
    ctx.beginPath();ctx.arc(x,y,(day?.45:.25)+s*(day?1.2:.8),0,Math.PI*2);ctx.fill()
  }
  const image=ctx.getImageData(0,0,canvas.width,canvas.height),data=image.data
  for(let i=0;i<data.length;i+=4){const v=(random()-.5)*(day?16:20);data[i]+=v;data[i+1]+=v;data[i+2]+=v}
  ctx.putImageData(image,0,0)
}
