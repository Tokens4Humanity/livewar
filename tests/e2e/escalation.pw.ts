import {test,expect} from '@playwright/test'

test('an archive-only score names its date and does not pass for news',async({page})=>{
  // The API is out of reach, so the page keeps the score it can work out from the bundled archive.
  await page.route('**/api/**',route=>route.abort())
  await page.goto('/israel-gaza-104',{waitUntil:'domcontentloaded'})
  const gauge=page.locator('.gauge')
  await expect(gauge.locator('.gauge-date')).toContainText('UCDP baseline through 30 Nov 2026')
  await gauge.locator('.gauge-header').click()
  const row=(name:string)=>gauge.locator('.signals .row-between',{hasText:name}).locator('b')
  for(const name of ['News velocity','Kinetic activity','Rhetoric intensity'])await expect(row(name)).toHaveText('Unavailable')
  const score=await gauge.locator('[role="meter"]').getAttribute('aria-valuenow')
  await expect(row('UCDP baseline')).toHaveText(score!)
})
for(const width of [1280,390])test('the methods page explains the archive score and links to its test at '+width+' px',async({page})=>{
  await page.setViewportSize({width,height:844})
  await page.goto('/',{waitUntil:'domcontentloaded'})
  await page.locator('[title="How escalation is calculated"]:visible').first().click()
  const box=page.locator('details.method',{hasText:'Escalation and outlook'})
  await box.locator('summary').click()
  await expect(box).toContainText('1,000 a year')
  await expect(box).toContainText('has not been tested')
  await expect(box).toContainText('still have to confirm it')
  await expect(box).toContainText('does not mean people are safe')
  await expect(box.getByRole('link',{name:'Test and results'})).toHaveAttribute('href',/escalation-index-test\.md$/)
  expect(await box.evaluate(n=>n.scrollWidth<=n.clientWidth)).toBe(true)
})
