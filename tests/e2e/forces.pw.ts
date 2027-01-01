import {test,expect,type Page} from '@playwright/test'

const checked=Date.parse('2026-12-30T06:00:00Z')
const row=(code:string,field:string,value:number,year=2025)=>({code,field,value,year,checked})
// A small slice of the real series: enough for ties, pins and every measure.
const forces=[
  ...[['us',954e9],['cn',335e9],['ru',190e9],['de',88e9],['in',92e9],['gb',82e9],['sa',80e9],['ua',65e9],['fr',65e9],['jp',55e9],
    ['kr',48e9],['il',46e9],['pl',38e9],['it',36e9],['au',33e9],['ca',30e9],['tr',25e9],['es',24e9],['nl',23e9],['br',21e9],['pk',10e9],['ye',1e9]]
    .map(([code,value])=>row(code as string,'military_usd',value as number,code==='ye'?2014:2025)),
  row('us','military_gdp',3.1),row('cn','military_gdp',1.7),row('in','military_gdp',2.3),
  row('cn','personnel',2.54e6,2020),row('in','personnel',3.01e6,2020),row('us','personnel',1.39e6,2020),row('ru','personnel',1.45e6,2020),
  ...[['ru',4400],['us',3700],['cn',620],['fr',290],['gb',225],['in',190],['pk',170],['il',90],['kp',60]].map(([code,value])=>row(code as string,'warheads',value as number,2026))
]
async function open(page:Page,path:string){
  await page.route('**/api/forces',r=>r.fulfill({json:{forces}}))
  await page.goto(path)
}

test('ranks one measure at a time and keeps the measure in the address',async({page})=>{
  await open(page,'/')
  await page.getByRole('link',{name:'Forces',exact:true}).click()
  await expect(page).toHaveURL(/\/forces$/)
  const rows=page.locator('.force-row')
  await expect(rows.first()).toContainText('United States')
  await expect(rows.first()).toContainText('3.1% GDP')
  await expect(page.locator('.force-row',{hasText:'France'}).locator('.force-rank')).toHaveText('8')
  await expect(page.locator('.force-row',{hasText:'Ukraine'}).locator('.force-rank')).toHaveText('8')
  await expect(rows).toHaveCount(20)
  await expect(page.locator('.force-note')).toContainText(/SIPRI via World Bank\s*, 2025/)
  await page.getByRole('button',{name:'Show all 22'}).click()
  await expect(page.locator('.force-row',{hasText:'Yemen'})).toContainText('2014')
  await page.getByRole('tab',{name:'Warheads'}).click()
  await expect(page).toHaveURL(/measure=warheads/)
  await expect(rows).toHaveCount(9)
  await expect(page.locator('.force-note')).toContainText('FAS estimates')
  await page.getByRole('tab',{name:'Personnel'}).click()
  await expect(rows.first()).toContainText('India')
  await expect(page.locator('.force-note')).toContainText('paramilitary')
  await expect(page.locator('.pin-button')).toHaveCount(0)
  await expect(page.locator('.legend')).toHaveCount(0)
})

test('compares two countries from the ranking and from a shared link',async({page})=>{
  await open(page,'/forces?compare=cn,in&measure=warheads')
  const card=page.locator('.force-compare')
  await expect(card).toContainText('China')
  await expect(card).toContainText('India')
  await expect(card.locator('.force-measure',{hasText:'Nuclear warheads'})).toContainText('620')
  await expect(card.locator('.force-measure',{hasText:'Active personnel'})).toContainText('1st')
  await page.getByRole('tab',{name:'Spending'}).click()
  await page.getByRole('searchbox',{name:'Search country'}).fill('pak')
  await page.locator('.force-row',{hasText:'Pakistan'}).click()
  await page.getByRole('searchbox',{name:'Search country'}).fill('')
  await expect(page).toHaveURL(/compare=in,pk/)
  // Pakistan is outside the top 20, so it stays pinned under the list.
  await expect(page.locator('.force-gap')).toBeVisible()
  await expect(page.locator('.force-row').last()).toContainText('Pakistan')
  await expect(card.locator('.force-measure',{hasText:'Nuclear warheads'})).toContainText('170')
  await page.getByRole('button',{name:'Clear'}).click()
  await expect(page).not.toHaveURL(/compare=/)
  await expect(card).toContainText('Pick up to 2 countries')
})

test('a bloc filters the ranking and stays off the Archive',async({page})=>{
  await open(page,'/forces?blocs=nato')
  await expect(page.getByRole('button',{name:'Remove NATO'})).toBeVisible()
  await expect(page.locator('.force-row',{hasText:'China'})).toHaveCount(0)
  await expect(page.locator('.force-row').first()).toContainText('United States')
  await expect(page.locator('.bloc-legend')).toHaveCount(0)
  await page.getByRole('link',{name:'Archive',exact:true}).click()
  await expect(page.locator('.bloc-bar')).toHaveCount(0)
  await page.getByRole('link',{name:'Forces',exact:true}).click()
  await expect(page).toHaveURL(/\/forces\?blocs=nato$/)
})

test('the phone keeps the ranking in the sheet and the comparison on top',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await open(page,'/forces?compare=us,cn')
  await expect(page.locator('.force-compare')).toBeVisible()
  const card=await page.locator('.force-compare').boundingBox()
  const sheet=await page.locator('.rail').boundingBox()
  expect(card!.y+card!.height).toBeLessThanOrEqual(sheet!.y)
})

test('a late country layer picks up a stationary pointer',async({page})=>{
  let release!:()=>void
  const gate=new Promise<void>(resolve=>{release=resolve})
  // The land fill asks for the same file first. The second request is the Forces layer.
  let requests=0,started!:()=>void
  const forcesLayer=new Promise<void>(resolve=>{started=resolve})
  await page.route('**/maps/countries.geojson',async r=>{if(++requests>1){started();await gate}await r.continue()})
  await open(page,'/forces')
  // Idle itself can depend on this response. Move as soon as the layer starts loading.
  await forcesLayer
  await page.mouse.move(660,640)
  release()
  await expect(page.getByRole('tooltip')).toContainText('Brazil')
  await expect(page.getByRole('tooltip')).toContainText('#20')
})

test('a click on the globe adds the country to the comparison',async({page})=>{
  await open(page,'/forces')
  await expect(page.locator('.map')).toHaveAttribute('data-idle','yes',{timeout:22000})
  await expect(page.locator('.force-row').first()).toBeVisible()
  // Brazil sits here in the opening view at 1440×900.
  await page.mouse.move(660,640)
  await expect(page.getByRole('tooltip')).toContainText('Brazil')
  await expect(page.getByRole('tooltip')).toContainText('#20')
  await page.mouse.click(716,692)
  await expect(page).toHaveURL(/compare=br/)
  await expect(page.locator('.force-compare')).toContainText('Brazil')
})

for(const state of ['missing series','empty','HTTP error']){
  test('unknown stockpiles remain unavailable with '+state,async({page})=>{
    const records=state==='missing series'?forces.filter(f=>f.field!=='warheads'):[]
    await page.route('**/api/forces',r=>r.fulfill({status:state==='HTTP error'?503:200,json:{forces:records}}))
    await page.goto('/forces?compare=us,cn&measure=warheads')
    await expect(page.locator('.force-measure.open em')).toHaveText(['Unavailable','Unavailable'])
    if(state==='missing series')await expect(page.locator('.force-compare')).toContainText('US$ 954B')
    if(state==='HTTP error'){
      await page.route('**/api/forces',r=>r.fulfill({json:{forces}}))
      await page.getByRole('button',{name:'Retry',exact:true}).click()
      await expect(page.locator('.force-measure.open b')).toHaveText(['3,700','620'])
    }
  })
}
test('the landscape ranking scrolls within the rail and leaves the footer accessible',async({page})=>{
  await page.setViewportSize({width:844,height:390})
  await open(page,'/forces?compare=us,cn&measure=warheads')
  const note=page.locator('.force-note')
  await expect(page.locator('.force-row')).toHaveCount(9)
  await note.scrollIntoViewIfNeeded()
  await expect(note).toBeInViewport()
  const footer=await page.locator('.rail footer').boundingBox()
  const panel=await page.locator('.forces').boundingBox()
  expect(panel!.y+panel!.height).toBeLessThanOrEqual(footer!.y+1)
  await expect(page.locator('.force-measure.open b').first()).toBeInViewport()
})
