import {test,expect} from '@playwright/test'

test('choosing blocs marks the parties, keeps the address and stops at two',async({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'Blocs',exact:true}).click()
  const menu=page.locator('.bloc-menu')
  await menu.getByRole('checkbox',{name:/NATO/}).click()
  await menu.getByRole('checkbox',{name:/BRICS/}).click()
  await expect(page).toHaveURL(/blocs=nato,brics/)
  const ukraine=page.locator('.conflict-row',{hasText:'Russia–Ukraine'})
  await expect(ukraine).toContainText('Russia is a party')
  await expect(page.locator('.conflict-row.apart').first()).toBeVisible()
  await menu.getByRole('checkbox',{name:/OPEC/}).click()
  await expect(page).toHaveURL(/blocs=brics,opec/)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await page.reload()
  await expect(page.getByRole('button',{name:'Remove OPEC'})).toBeVisible()
  await page.getByRole('button',{name:'Remove OPEC'}).click()
  await page.getByRole('button',{name:'Remove BRICS'}).click()
  await expect(page).not.toHaveURL(/blocs=/)
  await expect(page.locator('.conflict-row.apart')).toHaveCount(0)
})

test('Archive hides the blocs and Active keeps them, on links and on the way back',async({page})=>{
  await page.goto('/?blocs=nato,eu')
  await expect(page.getByRole('button',{name:'Remove NATO'})).toBeVisible()
  await page.getByRole('link',{name:'Archive',exact:true}).click()
  await expect(page).toHaveURL(/\/archive$/)
  await expect(page.locator('.bloc-bar,.bloc-legend')).toHaveCount(0)
  await page.getByRole('slider',{name:'Archive date'}).press('ArrowLeft')
  await expect(page).toHaveURL(/date=/)
  await expect(page).not.toHaveURL(/blocs=/)
  await page.goBack()
  await expect(page).toHaveURL(/\/\?blocs=nato,eu$/)
  await expect(page.getByRole('button',{name:'Remove EU'})).toBeVisible()
  await page.getByRole('link',{name:'Archive',exact:true}).click()
  await page.getByRole('link',{name:'Active',exact:true}).click()
  await expect(page).toHaveURL(/\/\?blocs=nato,eu$/)
  await expect(page.locator('.bloc-legend')).toContainText('NATO')
})

test('a direct Archive link ignores blocs and its pins stay clickable',async({page})=>{
  await page.setViewportSize({width:761,height:580})
  await page.goto('/archive?date=1944-06-06&blocs=nato,brics')
  await expect(page.locator('.map')).toHaveAttribute('data-idle','yes')
  await expect(page).not.toHaveURL(/blocs=/)
  await expect(page.locator('.bloc-bar,.bloc-legend,.bloc-tip')).toHaveCount(0)
  await page.locator('[data-pin=ww2] button').click()
  await expect(page).toHaveURL(/\/world-war-ii-205$/)
})

for(const size of [{width:761,height:580},{width:1440,height:900}])test(`bloc controls leave every Active pin and the status clickable at ${size.width}×${size.height}`,async({page})=>{
  await page.setViewportSize(size)
  await page.goto('/?blocs=nato,brics')
  await expect(page.locator('.map')).toHaveAttribute('data-idle','yes')
  await expect(page.getByRole('button',{name:'Remove BRICS'})).toBeVisible()
  const covered=await page.locator('.pin-button').evaluateAll(pins=>pins.flatMap(pin=>{
    const r=pin.getBoundingClientRect()
    if(!r.width||r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight)return []
    const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
    return top?.closest('.bloc-bar,.bloc-legend,.bloc-menu')?[pin.getAttribute('aria-label')]:[]
  }))
  expect(covered).toEqual([])
  const status=await page.locator('.status').evaluate(e=>{const r=e.getBoundingClientRect();return !!document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('.status')})
  expect(status).toBe(true)
})

test('the picker shows the sources of the chosen blocs on a phone',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/?blocs=nato')
  await expect(page.locator('.bloc-legend')).toBeHidden()
  await page.getByRole('button',{name:'Blocs',exact:true}).click()
  await expect(page.locator('.bloc-menu .field')).toHaveCSS('height','40px')
  await expect(page.locator('.bloc-sources').getByRole('link',{name:'NATO'})).toBeVisible()
})

test('conflict labels follow the parties in each conflict panel, not its flags',async({page})=>{
  await page.goto('/?blocs=sco,arab-league')
  const row=(name:string)=>page.locator('.conflict-row',{hasText:name})
  await expect(row('Kashmir').locator('.bloc-tag')).toHaveText('India is a party')
  await expect(row('Hezbollah').locator('.bloc-tag')).toHaveCount(0)
  await expect(row('Hezbollah')).toHaveClass(/apart/)
})

test('a bloc card lists members, world shares, changes and linked conflicts',async({page})=>{
  await page.route('**/api/world',r=>r.fulfill({json:{facts:[
    {code:'world',field:'population',value:8e9,year:2025,checked:Date.parse('2026-12-30')},
    ...['br','ru','in','cn','za','eg','et','ir','ae','id'].map(code=>({code,field:'population',value:3.2e8,year:2025,checked:1}))
  ]}}))
  await page.goto('/?blocs=brics')
  await page.getByRole('button',{name:'Blocs',exact:true}).click()
  await page.getByRole('button',{name:'BRICS card',exact:true}).click()
  await expect(page).toHaveURL(/blocs=brics&card=brics$/)
  const card=page.getByRole('region',{name:'BRICS card'})
  await expect(card.getByRole('heading',{name:'BRICS',exact:true})).toBeVisible()
  await expect(card.locator('.bloc-members li')).toHaveCount(10)
  await expect(card.locator('.bloc-weight')).toContainText('40%')
  await expect(card.locator('.bloc-weight')).toContainText('of the world’s population')
  await expect(card.locator('.bloc-changes')).toContainText('Joined: Egypt, Ethiopia, Iran, United Arab Emirates')
  const ukraine=card.locator('.bloc-conflicts a',{hasText:'Russia–Ukraine'})
  await expect(ukraine).toContainText('Russia is a party')
  // The link survives a reload and closes with Escape.
  await page.reload()
  await expect(page.getByRole('region',{name:'BRICS card'})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region',{name:'BRICS card'})).toHaveCount(0)
  await expect(page).toHaveURL(/\?blocs=brics$/)
  // Opening a conflict from the card leaves the card behind.
  await page.goto('/?blocs=brics&card=brics')
  await page.getByRole('region',{name:'BRICS card'}).locator('.bloc-conflicts a',{hasText:'Russia–Ukraine'}).click()
  await expect(page).not.toHaveURL(/card=/)
  await expect(page.locator('.identity h1')).toContainText('Russia')
})
test('the daily check applies published changes and shows pending ones apart',async({page})=>{
  const at=Date.parse('2027-03-02T04:00:00Z'),wikidata={name:'Wikidata',url:'https://www.wikidata.org/wiki/Q243630'}
  await page.route('**/api/blocs',r=>r.fulfill({json:{checks:[{bloc:'brics',checked:at,official:'read'}],changes:[
    {bloc:'brics',code:'sa',change:'joined',year:2027,status:'published',sources:[{name:'Government of India',url:'https://mybharat.gov.in/pages/brics_2026'},wikidata],found:at-86400000},
    {bloc:'brics',code:'by',change:'joined',year:2027,status:'pending',sources:[wikidata],found:at}
  ]}}))
  await page.goto('/?blocs=brics&card=brics')
  const card=page.getByRole('region',{name:'BRICS card'})
  await expect(card.locator('.bloc-members li')).toHaveCount(11)
  await expect(card.locator('.bloc-members')).toContainText('Saudi Arabia')
  await expect(card.locator('.bloc-members')).not.toContainText('Belarus')
  await expect(card.locator('.bloc-changes')).toContainText('Joined: Saudi Arabia')
  await expect(card.locator('.bloc-found li.published')).toContainText('Both sources agree')
  await expect(card.locator('.bloc-found li.pending')).toContainText('Joined in 2027: Belarus')
  await expect(card.locator('.bloc-card-source')).toContainText('checked 2 Mar 2027 against Wikidata by the daily check')
  await expect(page.locator('.bloc-legend')).toContainText('11 countries')
})
