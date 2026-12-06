import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import { offlineBrowser } from './offline-fixture-browser.mjs'
import { recordOutcomes } from './outcome-evidence.mjs'

const ids = ['batch-resize','batch-convert','batch-compress','batch-images','batch-rotate','batch-crop','image-transform']
await offlineBrowser(async ({ page, go }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  for (const id of ids) {
    await go(id)
    const root = page.locator('#custom-editor')
    const buffers = await page.evaluate(async () => {
      const canvas = document.createElement('canvas')
      canvas.width = 12; canvas.height = 8
      const ctx = canvas.getContext('2d')
      const files = []
      for (const color of ['#ff0000','#00ff00','#0000ff']) {
        ctx.fillStyle = color; ctx.fillRect(0,0,12,8)
        const file = await new Promise(resolve => canvas.toBlob(resolve))
        files.push(Array.from(new Uint8Array(await file.arrayBuffer())))
      }
      return files
    })
    const files = buffers.map((bytes,i) => ({ name: ['red','green','blue'][i] + '.png', mimeType: 'image/png', buffer: Buffer.from(bytes) }))
    const choose = async list => {
      const [picker] = await Promise.all([page.waitForEvent('filechooser'),root.getByRole('button',{name:'Add images'}).click()])
      await picker.setFiles(list)
    }
    await choose(files.slice(0,2))
    await root.getByRole('button', {name:'Earlier green.png'}).click()
    await root.getByLabel('Filename suffix').fill('-proof')
    await choose(files.slice(2))
    await root.getByRole('button', {name:'Remove blue.png'}).click()
    assert.equal(await root.getByLabel('Filename suffix').inputValue(),'-proof')
    await root.getByLabel('Output format', {exact:true}).selectOption('same')
    await root.getByLabel('Resize mode').selectOption('percent')
    await root.getByLabel('Scale (%)').fill('50')
    await root.getByRole('button',{name:'Export ZIP (2)'}).click()
    const link = page.locator('#result a[download]')
    const [download] = await Promise.all([page.waitForEvent('download'),link.click()])
    const entries = unzipSync(new Uint8Array(await readFile(await download.path())))
    assert.deepEqual(Object.keys(entries), ['green-proof.png','red-proof.png'])
    for (const [i, data] of Object.values(entries).entries()) {
      const result = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([Uint8Array.from(bytes)]))
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.drawImage(bitmap,0,0)
        return [bitmap.width,bitmap.height,...ctx.getImageData(2,2,1,1).data]
      }, Array.from(data))
      const dims = id === 'batch-rotate' ? [4,6] : id === 'batch-crop' ? [4,4] : [6,4]
      assert.deepEqual(result,[...dims,...(i ? [255,0,0,255] : [0,255,0,255])], id)
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + ' overflows the phone viewport')
    console.log(id, 'ZIP entry order, names, dimensions, colors and 320px layout passed')
  }
})
await recordOutcomes('batch-output-smoke',ids)

