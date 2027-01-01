import {test,expect} from '@playwright/test'

const background=(page:import('@playwright/test').Page)=>page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--panel').trim())

test('the theme switches in place, keeps the open conflict and is remembered',async({page},info)=>{
  await page.emulateMedia({colorScheme:'dark'})
  await page.goto('/')
  await page.locator('.conflict-row').first().click()
  await expect(page).not.toHaveURL(/\/$/)
  const address=page.url(),title=await page.locator('.identity h1').first().textContent()
  await expect(page.locator('.map[data-idle=yes]')).toBeVisible({timeout:60000})
  // A reload would lose this marker and draw a new canvas.
  await page.evaluate(()=>{(window as unknown as {kept:boolean}).kept=true})
  const canvas=await page.locator('.maplibregl-canvas').elementHandle()
  const dark=await background(page)
  await info.attach('dark',{body:await page.screenshot(),contentType:'image/png'})

  await page.getByRole('button',{name:'Light theme'}).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  expect(await background(page)).not.toBe(dark)
  expect(page.url()).toBe(address)
  await expect(page.locator('.identity h1').first()).toHaveText(title!)
  expect(await page.evaluate(()=>(window as unknown as {kept?:boolean}).kept)).toBe(true)
  expect(await canvas!.evaluate(c=>c.isConnected)).toBe(true)
  await info.attach('light',{body:await page.screenshot(),contentType:'image/png'})

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  await page.getByRole('button',{name:'Dark theme'}).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-theme','light')
  expect(await background(page)).toBe(dark)
})
