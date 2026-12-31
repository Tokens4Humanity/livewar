// Draws the monthly comparison of docs/escalation-index-test.md.
//   npx tsx scripts/escalation-test.ts --months work/months.json
//   node scripts/escalation-chart.mjs work/months.json work/escalation.png
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
const [from,to]=process.argv.slice(2),{rules,months}=JSON.parse(readFileSync(from,'utf8'))
const ink='#191919',soft='#5c5c5c',grid='#e6e6e6',W=1080,H=1566,left=92,right=36,top=300,tall=440,gap=170
const lines={'Average of log deaths, 0.5':['Six-month average, log of deaths','#257de0'],'Former formula':['Former formula','#f47230'],'Last month':['Deaths of the last month','#00a888']}
const panels=[['Average of log deaths, 0.5','Former formula'],['Average of log deaths, 0.5','Last month']]
const values=name=>months.map(m=>m.values[rules.indexOf(name)])
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
const split=months.findIndex(m=>m.month==='2025-01')
const x=i=>left+(W-left-right)*i/(months.length-1),y=(v,p)=>top+p*(tall+gap)+tall*(1-(v-.55)/.45)
const text=(s,px,py,size,fill=ink,extra='')=>`<text x="${px}" y="${py}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`
const plot=(pair,p)=>{
  const base=y(.55,p)
  return [
    `<rect x="${x(split-.5)}" y="${y(1,p)}" width="${W-right-x(split-.5)}" height="${tall}" fill="#f4f6f9"/>`,
    ...[.6,.7,.8,.9,1].map(v=>`<line x1="${left}" x2="${W-right}" y1="${y(v,p)}" y2="${y(v,p)}" stroke="${grid}" stroke-width="2"/>`+text(v.toFixed(1),left-16,y(v,p)+10,28,soft,'text-anchor="end"')),
    ...['2023','2024','2025','2026'].map(n=>{const i=months.findIndex(m=>m.month===n+'-01');return `<line x1="${x(i)}" x2="${x(i)}" y1="${base}" y2="${base+12}" stroke="${soft}" stroke-width="2"/>`+text(n,x(i)+8,base+34,28,soft)}),
    ...pair.toReversed().map(name=>`<polyline points="${values(name).map((v,i)=>x(i).toFixed(1)+','+y(v,p).toFixed(1)).join(' ')}" fill="none" stroke="${lines[name][1]}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`),
    // Each name sits above the plot beside its color, with the mean of the shaded months.
    ...pair.map((name,i)=>`<line x1="${left+i*535}" x2="${left+i*535+44}" y1="${y(1,p)-46}" y2="${y(1,p)-46}" stroke="${lines[name][1]}" stroke-width="8" stroke-linecap="round"/>`+
      text(lines[name][0],left+i*535+60,y(1,p)-52,28,ink,'font-weight="600"')+text('mean since 2025: '+mean(values(name).slice(split)).toFixed(3),left+i*535+60,y(1,p)-18,27,soft))
  ].join('')
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Inter, Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>`+
  text('How close is each order to the deaths',left-56,66,42,ink,'font-weight="700"')+text('of the next month?',left-56,116,42,ink,'font-weight="700"')+
  text('Rank correlation at each month start. 1 is the same order.',left-56,166,29,soft)+
  panels.map(plot).join('')+
  text('Shaded: 2025 and 2026. The rule was changed after these months were seen,',left-56,H-118,26,soft)+
  text('so this is not a blind test.',left-56,H-82,26,soft)+
  text('Archive part of the index only, 27 to 36 conflicts. Deaths in fighting: UCDP, CC BY 4.0.',left-56,H-44,26,soft)+'</svg>'
await sharp(Buffer.from(svg)).png().toFile(to)
