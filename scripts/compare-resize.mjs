import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const local = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
const results = []
try {
  for (const [name, url] of [['public','https://jellykit.site/tools/image-resize/'],['local',local + '/?tool=image-resize']]) {
    const origin = new URL(url).origin
    const context = await browser.newContext({ serviceWorkers: 'block', viewport:{ width:390, height:844 } })
    await context.addInitScript(() => { delete window.showSaveFilePicker })
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    await context.route('**/*', route => {
      const req = route.request()
      return new URL(req.url()).origin === origin && ['GET','HEAD'].includes(req.method()) ? route.continue() : route.abort()
    })
    await page.goto(url,{waitUntil:'domcontentloaded'})
    const source = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 96
      const g = c.getContext('2d')
      g.fillStyle = '#663355'; g.fillRect(0,0,64,96)
      g.fillStyle = '#bce5a0'; g.fillRect(64,0,64,96)
      return c.toDataURL().split(',')[1]
    })
    await page.locator(name === 'public' ? 'main input[type=file]' : 'body > input[type=file]').first().setInputFiles({name:'split.png',mimeType:'image/png',buffer:Buffer.from(source,'base64')})
    let actions
    if (name === 'public') {
      await page.getByRole('button',{name:'Download',exact:true}).waitFor()
      const half = page.getByRole('button',{name:'50%',exact:true})
      await page.locator('main canvas, main img[src^="blob:"]').first().waitFor({state:'attached'}).catch(() => {})
      const showDetails = !(await half.isVisible())
      if (showDetails) {
        const panel = page.getByRole('button',{name:'Resize',exact:true})
        await panel.click()
      }
      await half.click()
      await page.getByRole('figure',{name:/64 × 48 px/}).waitFor()
      const sheet = page.getByRole('dialog',{name:'Resize'})
      if (await sheet.isVisible()) await sheet.getByRole('button',{name:'Close',exact:true}).click()
      actions = [...(showDetails ? ['Resize','50%','Close'] : ['50%']),'Download']
    } else {
      await page.getByLabel('Size preset',{exact:true}).selectOption('50%')
      await page.getByRole('button',{name:'Export image',exact:true}).click()
      actions = ['Size preset → 50%','Export image','Download']
    }
    const save = name === 'public' ? page.getByRole('button',{name:'Download',exact:true}) : page.locator('#result a[download]')
    const [download] = await Promise.all([page.waitForEvent('download'),save.click()]).catch(async error => {
      console.log(name, (await page.locator('main').first().ariaSnapshot()).slice(0,3600))
      throw error
    })
    const data = await readFile(await download.path())
    const decoded = await page.evaluate(async source => {
      const im = await createImageBitmap(new Blob([Uint8Array.from(source)]))
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height
      const g = c.getContext('2d'); g.drawImage(im,0,0)
      return [c.width,c.height,...g.getImageData(8,8,1,1).data,...g.getImageData(56,8,1,1).data]
    }, [...data])
    results.push({ name, actions, filename:download.suggestedFilename(), decoded })
    if (name === 'local') assert.deepEqual(decoded,[64,48,102,51,85,255,188,229,160,255])
    console.log(name, actions.join(' / '), decoded)
    await context.close()
  }
  await writeFile('.audit/mobile-resize-comparison.json',JSON.stringify(results,null,2))
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)) }

