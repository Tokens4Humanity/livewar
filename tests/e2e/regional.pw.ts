import {expect,test} from '@playwright/test'

const route='/iran-israel-usa-106'
test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.routeWebSocket('**/api/stream',socket=>socket.onMessage(msg=>{if(msg==='ping')socket.send('pong')}))
  page.on('pageerror',err=>{throw err})
})

function feed(reopening:boolean){
  const now=Date.now(),conflictId='iran-war'
  const strike={id:'city',conflictId,title:'Airstrikes on Tehran',actor:'Attribution pending',
    timestamp:now-600000,place:'Tehran',coordinates:[51.5,35.75],precision:'minute',confidence:.82,precisionKm:25,
    source:'City desk',source_urls:['https://example.org/city'],event_type:'airstrike',unit_type:'strike',status:'reported'}
  const general={...strike,title:'Explosions heard in Tehran',id:'other',timestamp:now-20000,source:'Wire',
    source_urls:['https://example.org/wire'],event_type:'clash',unit_type:null}
  const country={...strike,title:'US struck Iran in missile, aerial and drone attack',id:'region',source:'National desk',
    event_type:'drone',unit_type:'drone',
    timestamp:now-5000,source_urls:['https://example.org/region'],place:undefined,coordinates:null,confidence:null,precisionKm:null}
  const closure={id:'notice',conflictId,published:now-60000,fetched:now-55000,title:'Iran closes its airspace',
    source:'Aviation desk',perspective:'International',role:'press',url:'https://example.org/closed'}
  const opened={...closure,id:'reopening',title:'Iran reopens its airspace',url:'https://example.org/open',published:now-5000,fetched:now-4000}
  const bulletin={title:'Airspace of Iran',number:'CZIB-2026-04-R3',country:'Iran',issued:now-86400000,
    until:now+86400000,url:'https://www.easa.europa.eu/en/domains/air-operations/czibs/czib-2026-04-r3'}
  return {seq:now,events:reopening?[country]:[strike,general,country],articles:reopening?[opened,closure]:[closure],
    aviation:{checked:now,notices:[bulletin]}}
}

test('regional symbol links to its own evidence alongside a city strike and airspace news',async({page})=>{
  await page.route('**/api/conflicts/iran-war',r=>r.fulfill({json:feed(false)}))
  await page.setViewportSize({width:1440,height:910})
  const model=page.waitForResponse('**/models/drone.glb')
  await page.goto(route,{waitUntil:'domcontentloaded'})
  await model
  const map=page.locator('.map')
  await expect(map).toHaveAttribute('data-regional','drone')
  await expect(page.locator('.region-report')).toHaveCount(0)
  const card=page.locator('.event-focus')
  await expect(page.locator('.map')).toHaveAttribute('data-strike','true')
  await expect(async()=>{
    await page.mouse.click(940,437)
    await expect(card).toContainText('drone attack',{timeout:600})
  }).toPass({timeout:8000})
  await expect(card).toContainText('city unspecified')
  await card.locator('.focus-actions summary').click()
  await expect(card.locator('a[href="https://example.org/region"]')).toBeVisible()
  await page.getByRole('button',{name:'Close event',exact:true}).click()
  await page.locator('.aviation summary').click()
  await expect(page.locator('.aviation a[href="https://example.org/closed"]')).toBeVisible()
  await expect(page.locator('.aviation a[href*="easa.europa.eu"]')).toBeVisible()
  await page.getByRole('button',{name:'Map layers',exact:true}).click()
  const units=page.getByRole('switch',{name:'3D units'})
  await units.click()
  await expect(map).toHaveAttribute('data-regional','')
  await units.click()
  await expect(map).toHaveAttribute('data-regional','drone')
  await expect(page.locator('.map-warning,.gpu-error')).toHaveCount(0)
})

test.describe('phone',()=>{
  test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  test('a regional report has no impact ring and the latest airspace change wins',async({page})=>{
    await page.route('**/api/conflicts/iran-war',r=>r.fulfill({json:feed(true)}))
    const model=page.waitForResponse('**/models/drone.glb')
    await page.goto(route,{waitUntil:'domcontentloaded'})
    await model
    await expect(page.locator('.map')).toHaveAttribute('data-regional','drone')
    await expect(page.locator('.region-report')).toHaveCount(0)
    await expect(async()=>{
      await page.touchscreen.tap(196,237)
      await expect(page.locator('.event-focus')).toContainText('drone attack',{timeout:600})
    }).toPass({timeout:8000})
    await expect(page.locator('.event-focus')).toContainText('city unspecified')
    await expect(page.locator('.map')).toHaveAttribute('data-strike','false')
    await page.getByRole('button',{name:'Close event',exact:true}).tap()
    await page.getByRole('button',{name:'Reports',exact:true}).first().tap()
    await expect(page.locator('.aviation summary')).toContainText('Reopening reported')
    await page.locator('.aviation summary').tap()
    await expect(page.locator('.aviation a[href="https://example.org/open"]')).toBeVisible()
    await expect(page.locator('.aviation a[href="https://example.org/closed"]')).toHaveCount(0)
  })
})

test('an airstrike without a reported drone adds no aircraft, route or pill',async({page})=>{
  const data=feed(true)
  Object.assign(data.events[0],{title:'US and Israel launch airstrikes on Iran',event_type:'airstrike',unit_type:'strike'})
  await page.route('**/api/conflicts/iran-war',r=>r.fulfill({json:data}))
  const models:string[]=[]
  page.on('request',req=>{if(/models\/(airforce|drone)\.glb/.test(req.url()))models.push(req.url())})
  await page.goto(route,{waitUntil:'domcontentloaded'})
  await expect(page.locator('.event-row').first()).toContainText('airstrikes on Iran')
  await expect(page.locator('.map')).toHaveAttribute('data-idle','yes')
  await expect(page.locator('.map')).toHaveAttribute('data-regional','')
  await expect(page.locator('.region-report')).toHaveCount(0)
  expect(models).toEqual([])
})
