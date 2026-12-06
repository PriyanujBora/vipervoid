import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = process.env.IMAGE_SMOKE_REPORT ?? resolve(root, '.audit/image-output-smoke.json');
const vite = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
await vite.listen();
const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
let browser;
try {
  const executablePath = process.env.BROWSER_EXECUTABLE;
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block' });
  const external = [], errors = [];
  await context.route('**/*', route => {
    const target = new URL(route.request().url());
    if (target.origin === origin || ['blob:', 'data:'].includes(target.protocol)) return route.continue();
    external.push(target.href);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);
  const checks = await page.evaluate(async () => {
    const { tools } = await import('/src/registry.js');
    const byId = new Map(tools.map(tool => [tool.id, tool]));
    const cases = [];
    const add = (id, evidence, verify) => cases.push({ id, evidence, verify });
    const assert = (truth, message) => { if (!truth) throw new Error(message); };
    const equal = (actual, expected) => assert(JSON.stringify(actual) === JSON.stringify(expected), 'Expected ' + JSON.stringify(expected) + ', received ' + JSON.stringify(actual));
    const within = (actual, expected, tolerance = 0) => assert(actual.every((value, index) => Math.abs(value - expected[index]) <= tolerance),
      'Pixel ' + actual.join(',') + ' differs from ' + expected.join(',') + ' by more than ' + tolerance);
    const data = async blob => new Uint8Array(await blob.arrayBuffer());
    const file = (name, blob, type = blob.type) => new File([blob], name, { type, lastModified: 1672531200000 });
    const ascii = (array, start, length) => String.fromCharCode(...array.slice(start, start + length));
    function makeCanvas(width, height, paint) {
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      paint?.(canvas.getContext('2d'), width, height);
      return canvas;
    }
    const toBlob = (canvas, mime = 'image/png') => new Promise(resolve => canvas.toBlob(resolve, mime, 1));
    const png = async (name, w, h, paint) => file(name + '.png', await toBlob(makeCanvas(w, h, paint)));
    const fill = color => (ctx, w, h) => { ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); };
    const rgba = (r, g, b, a = 255) => [r, g, b, a];
    const solid = await png('color', 32, 24, fill('rgb(200, 90, 40)'));
    const white = await png('white', 32, 24, fill('#fff'));
    const gray = await png('gray', 32, 24, fill('#404040'));
    const magenta = await png('magenta', 24, 16, fill('#be1872'));
    const green = await png('green', 24, 16, fill('#31b568'));
    const edge = await png('black-white', 32, 24, (ctx, w, h) => {
      fill('#000')(ctx, w, h);
      ctx.fillStyle = '#fff'; ctx.fillRect(w / 2, 0, w / 2, h);
    });
    const checkered = await png('checker', 16, 16, ctx => {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#fff' : '#000';
        ctx.fillRect(x, y, 1, 1);
      }
    });
    const impulse = await png('impulse', 16, 16, (ctx, w, h) => {
      fill('#404040')(ctx, w, h);
      ctx.fillStyle = '#505050'; ctx.fillRect(8, 8, 1, 1);
    });
    const emboss = await png('emboss', 32, 24, (ctx, w, h) => {
      fill('#282828')(ctx, w, h);
      ctx.fillStyle = '#505050'; ctx.fillRect(w / 2, 0, w / 2, h);
    });
    const keySource = (target, name) => png(name, 32, 24, (ctx, w, h) => {
      fill(target)(ctx, w, h);
      ctx.fillStyle = '#7c2040'; ctx.fillRect(8, 8, 12, 10);
    });
    const ink = await keySource('#fff', 'white-background');
    const chroma = await keySource('#00ff00', 'green-background');
    async function run(id, files = [solid], values = {}, text = '') {
      const entry = byId.get(id);
      assert(typeof entry?.run === 'function', 'Route has no registered engine.');
      let timer;
      try {
        return await Promise.race([
          entry.run({ files, values, text }),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Fixture took over 12 seconds.')), 12000); }),
        ]);
      } finally { clearTimeout(timer); }
    }
    async function inspect(blob, width, height) {
      const bitmap = await createImageBitmap(blob);
      try {
        equal([bitmap.width, bitmap.height], [width, height]);
        const surface = makeCanvas(width, height, ctx => ctx.drawImage(bitmap, 0, 0));
        const buffer = surface.getContext('2d').getImageData(0, 0, width, height).data;
        return (x, y) => [...buffer.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
      } finally { bitmap.close(); }
    }
    async function magic(blob, format) {
      equal(blob.type, 'image/' + format);
      const header = await data(blob.slice(0, 16));
      if (format === 'png') equal([...header.slice(0, 8)], [137,80,78,71,13,10,26,10]);
      if (format === 'jpeg') equal([...header.slice(0, 3)], [255,216,255]);
      if (format === 'webp') equal([ascii(header, 0, 4), ascii(header, 8, 4)], ['RIFF','WEBP']);
      if (format === 'gif') assert(/^GIF8[79]a$/.test(ascii(header, 0, 6)), 'Missing GIF header.');
    }
    function pixel(id, expected, values = {}, source = solid, tolerance = 0) {
      add(id, 'Decode output and compare a known interior RGB/alpha pixel', async () => {
        const result = await run(id, [source], { ...values, format: 'png' });
        await magic(result.blob, 'png');
        const sampled = await inspect(result.blob, 32, 24);
        within(sampled(12, 11), expected, tolerance);
      });
    }
    pixel('grayscale-image', rgba(110,110,110), { amount: 100 }, solid, 1);
    pixel('sepia-filter', rgba(155,138,107), { amount: 100 }, solid, 2);
    pixel('invert-image', rgba(55,165,215), { amount: 100 }, solid, 1);
    pixel('hue-shift', rgba(20,130,180), { amount: 180 }, solid, 2);
    pixel('image-filters', rgba(105,105,105), { preset: 'Noir' }, solid, 2);
    pixel('image-effects', rgba(0,0,0), { effect: 'Threshold', strength: 50 });
    pixel('posterize-image', rgba(204,85,34), { strength: 100 });
    pixel('threshold-image', rgba(255,255,255), { strength: 30 });
    pixel('gamma-correction', rgba(198,86,38), { strength: 27 }, solid, 3);
    pixel('solarize-image', rgba(55,90,40), { strength: 50 });
    pixel('colorize-image', rgba(110,0,0), { tint: '#ff0000', strength: 100 }, solid, 1);
    pixel('duotone-generator', rgba(110,110,110), { low: '#000000', high: '#ffffff' }, solid, 1);
    add('film-grain', 'Fixed random draw independently predicts additive channel noise', async () => {
      const original = Math.random;
      let result;
      try { Math.random = () => .75; result = await run('film-grain', [gray], { strength: 100, format: 'png' }); }
      finally { Math.random = original; }
      equal((await inspect(result.blob, 32, 24))(12, 11), rgba(104,104,104));
    });
    add('emboss-image', 'Uniform areas have neutral bias and the rising edge has known contrast', async () => {
      const image = await inspect((await run('emboss-image', [emboss])).blob, 32, 24);
      sameGray(image(4, 10), 128);
      sameGray(image(15, 10), 248);
    });
    const sameGray = (pixel, value) => equal(pixel, rgba(value,value,value));
    add('edge-detection', 'Convolution of a single pixel impulse with the eight-neighbor Laplacian', async () => {
      const image = await inspect((await run('edge-detection', [impulse])).blob, 16, 16);
      sameGray(image(8, 8), 128);
      sameGray(image(1, 1), 0);
    });
    add('sharpen-image', 'Convolution of a single pixel impulse with the sharpening kernel', async () => {
      const image = await inspect((await run('sharpen-image', [impulse])).blob, 16, 16);
      sameGray(image(8, 8), 144);
      sameGray(image(0, 0), 64);
    });
    add('blur-image', 'Blur smooths a binary edge without reversing interior tones', async () => {
      const image = await inspect((await run('blur-image', [edge], { amount: 2 })).blob, 32, 24);
      assert(image(14, 12)[0] > 10 && image(17, 12)[0] < 245 && image(14, 12)[0] < image(17, 12)[0], 'The known edge was not softened.');
      sameGray(image(7, 12), 0);
      sameGray(image(24, 12), 255);
    });
    add('vignette-effect', 'Full-strength vignette darkens corners while preserving the center', async () => {
      const image = await inspect((await run('vignette-effect', [white], { strength: 100 })).blob, 32, 24);
      sameGray(image(16, 12), 255);
      assert(image(0, 0)[0] < 20, 'Corner remains too bright.');
    });
    add('halftone-generator', 'Black and white areas map to known dot and paper colors', async () => {
      const image = await inspect((await run('halftone-generator', [edge], { step: 8, ink: '#000000', paper: '#ffffff' })).blob, 32, 24);
      sameGray(image(4, 4), 0); sameGray(image(28, 4), 255);
    });
    add('photo-to-sketch', 'Black and white test regions become independently checked grayscale tones', async () => {
      const image = await inspect((await run('photo-to-sketch', [edge], { radius: 2 })).blob, 32, 24);
      sameGray(image(6, 12), 0); sameGray(image(25, 12), 255);
    });
    add('image-color-blindness', 'A red swatch converts to the expected achromatopsia luminance', async () => {
      const red = await png('red', 32, 24, fill('#f00'));
      sameGray((await inspect((await run('image-color-blindness', [red], { simulation: 'Achromatopsia' })).blob, 32, 24))(5, 5), 76);
    });
    add('color-blindness-simulator', 'Original and transformed swatches agree with published output text', async () => {
      const result = await run('color-blindness-simulator', [], { palette: '#ff0000, #ffffff', simulation: 'Achromatopsia' });
      equal(result.text, '#ff0000 → #4c4c4c\n#ffffff → #ffffff');
      const image = await inspect(result.blob, 300, 160);
      equal(image(30, 40), rgba(255, 0, 0));
      sameGray(image(30, 120), 76);
    });
    add('image-redact', 'Every source pixel intersecting the selected fractional rectangle is covered', async () => {
      const image = await inspect((await run('image-redact', [solid], { rect: '4.75,3.75,3.5,3.5', mode: 'Black out' })).blob, 32, 24);
      sameGray(image(4, 3), 0);
      sameGray(image(8, 7), 0);
      equal(image(9, 7), rgba(200,90,40));
      equal(image(3, 3), rgba(200,90,40));
    });
    add('image-pixelate', 'Pixels in the selected block share one sampled tone while an external pixel is untouched', async () => {
      const image = await inspect((await run('image-pixelate', [checkered], { rect: '4,4,8,8', block: 4 })).blob, 16, 16);
      equal(image(4,4), image(5,4));
      assert(image(4,4)[0] > 50 && image(4,4)[0] < 205, 'The mixed block was not sampled.');
      sameGray(image(0,0), 0); sameGray(image(1,0), 255);
    });
    add('pixel-art-maker', 'A full-image block reduction removes an alternating-pixel pattern', async () => {
      const image = await inspect((await run('pixel-art-maker', [checkered], { block: 4 })).blob, 16, 16);
      equal(image(0,0), image(1,0));
      assert(image(0,0)[0] > 50 && image(0,0)[0] < 205, 'The full-image block was not sampled.');
    });
    for (const id of ['remove-background','remove-white-background','signature-extractor','green-screen-remover']) {
      add(id, 'Decode alpha and verify separated background and foreground pixels', async () => {
        const image = await inspect((await run(id, [id === 'green-screen-remover' ? chroma : ink], { tolerance: 10 })).blob, 32, 24);
        equal(image(0,0)[3], 0);
        if (id === 'signature-extractor') within(image(12,10), rgba(0,0,0,203), 3);
        else equal(image(12,10), rgba(124,32,64));
      });
    }

    const colorFixture = makeCanvas(24, 16, fill('rgb(220,30,80)'));
    const sourceJpeg = file('fixture.jpg', await toBlob(colorFixture, 'image/jpeg'));
    const sourceWebp = file('fixture.webp', await toBlob(colorFixture, 'image/webp'));
    const sourcePng = file('fixture.png', await toBlob(colorFixture));
    // Pillow generated this solid 16 × 12 RGB (220,30,80) AVIF at quality 90, 4:4:4.
    const avif = 'AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUEAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAJwAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAEAAAAAwAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBIAAAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAL21kYXQSAAoIOAz+2kBDQaQyGRICQ0qAQQQfIAAAdYVch+KGGjxs+ETCmnA=';
    const avifSource = file('fixture.avif', Uint8Array.from(atob(avif), char => char.charCodeAt(0)), 'image/avif');
    function bitmapFixture() {
      const width = 8, height = 6;
      const header = new ArrayBuffer(54 + width * height * 3);
      const view = new DataView(header);
      view.setUint16(0, 0x4d42, true);
      view.setUint32(2, header.byteLength, true);
      view.setUint32(10, 54, true);
      view.setUint32(14, 40, true);
      view.setUint32(18, width, true); view.setUint32(22, height, true);
      view.setUint16(26, 1, true); view.setUint16(28, 24, true);
      const pixels = new Uint8Array(header, 54);
      for (let i = 0; i < pixels.length; i += 3) pixels.set([80,30,220], i);
      return file('fixture.bmp', header, 'image/bmp');
    }
    const conversions = [
      ['jpg-to-webp', sourceJpeg, 'webp', 24, 16], ['webp-to-jpg', sourceWebp, 'jpeg', 24, 16],
      ['avif-to-jpg', avifSource, 'jpeg', 16, 12], ['avif-to-png', avifSource, 'png', 16, 12],
      ['bmp-to-png', bitmapFixture(), 'png', 8, 6],
    ];
    for (const [id, input, format, width, height] of conversions) {
      add(id, 'Validate file magic, recomputed dimensions and decoded color', async () => {
        const result = await run(id, [input], { quality: 100 });
        await magic(result.blob, format);
        within((await inspect(result.blob, width, height))(3, 3), rgba(220,30,80), format === 'png' && id === 'bmp-to-png' ? 0 : 7);
      });
    }
    for (const [id, format] of [['image-compress','png'], ['image-optimizer','webp']]) {
      add(id, 'Resize during compression and validate independent decoded color and container', async () => {
        const result = await run(id, [sourcePng], { width: 12, format, quality: 95 });
        await magic(result.blob, format);
        within((await inspect(result.blob, 12, 8))(4, 4), rgba(220,30,80), 5);
      });
    }
    const gifInput = () => run('gif-maker', [magenta, green], { width: 24, delays: [120, 240] });
    add('gif-maker', 'Browser-native decoder confirms two animation frames, durations, dimensions and colors', async () => {
      const result = await gifInput();
      await magic(result.blob, 'gif');
      assert(typeof ImageDecoder !== 'undefined', 'ImageDecoder is required for independent animation verification.');
      const reader = new ImageDecoder({ data: await result.blob.arrayBuffer(), type: 'image/gif' });
      try {
        await reader.tracks.ready;
        equal(reader.tracks.selectedTrack.frameCount, 2);
        for (const [frameIndex, color, duration] of [[0,rgba(190,24,114),120000],[1,rgba(49,181,104),240000]]) {
          const { image } = await reader.decode({ frameIndex });
          try {
            equal([image.displayWidth,image.displayHeight,image.duration], [24,16,duration]);
            const canvas = makeCanvas(24,16, ctx => ctx.drawImage(image,0,0));
            within([...canvas.getContext('2d').getImageData(10,7,1,1).data], color, 6);
          } finally { image.close(); }
        }
      } finally { reader.close(); }
    });
    add('gif-to-png', 'PNG byte signature and first frame color match the known GIF frame', async () => {
      const animation = await gifInput();
      const result = await run('gif-to-png', [file('fixture.gif', animation.blob)]);
      await magic(result.blob, 'png');
      within((await inspect(result.blob, 24, 16))(10, 7), rgba(190,24,114), 6);
    });
    async function zipEntries(blob) {
      const array = await data(blob), view = new DataView(array.buffer), entries = new Map();
      let offset = 0;
      while (offset + 30 <= array.length && view.getUint32(offset, true) === 0x04034b50) {
        const method = view.getUint16(offset + 8, true), size = view.getUint32(offset + 18, true);
        const n = view.getUint16(offset + 26, true), extra = view.getUint16(offset + 28, true);
        const name = new TextDecoder().decode(array.slice(offset + 30, offset + 30 + n));
        const start = offset + 30 + n + extra;
        const packed = new Blob([array.slice(start, start + size)]);
        assert(method === 0 || method === 8, 'Unexpected ZIP compression method.');
        const bytes = method === 0 ? await packed.arrayBuffer() : await new Response(packed.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
        entries.set(name, bytes);
        offset = start + size;
      }
      assert(entries.size > 0, 'ZIP lacks local file entries.');
      return entries;
    }
    add('gif-frames', 'Extracted archive contains the correct duration report and per-frame PNG pixels', async () => {
      const animation = await gifInput();
      const result = await run('gif-frames', [file('fixture.gif', animation.blob)]);
      const entries = await zipEntries(result.blob);
      equal(result.text, 'Frame 1: 120 ms\nFrame 2: 240 ms');
      equal([...entries.keys()], ['frame-1.png','frame-2.png']);
      for (const [index, color] of [[1,rgba(190,24,114)],[2,rgba(49,181,104)]]) {
        within((await inspect(new Blob([entries.get('frame-' + index + '.png')], { type: 'image/png' }), 24,16))(10,7), color, 6);
      }
    });
    const archiveShapes = [
      ['batch-convert', { format: 'jpeg', quality: 100 }, 'jpg', 'jpeg', 24, 16],
      ['batch-compress', { format: 'png', width: 12 }, 'png', 'png', 12, 8],
      ['batch-images', { format: 'webp', width: 12, quality: 100 }, 'webp', 'webp', 12, 8],
      ['batch-rotate', { format: 'png', angle: 90 }, 'png', 'png', 16, 24],
      ['batch-crop', { format: 'png', ratio: '1:1' }, 'png', 'png', 16, 16],
    ];
    for (const [id, options, extension, format, width, height] of archiveShapes) {
      add(id, 'Validate both archive entries, decoded dimensions and source colors', async () => {
        const result = await run(id, [magenta,green], options);
        const entries = await zipEntries(result.blob);
        equal([...entries.keys()], ['magenta.' + extension,'green.' + extension]);
        for (const [name, color] of [['magenta',rgba(190,24,114)],['green',rgba(49,181,104)]]) {
          const blob = new Blob([entries.get(name + '.' + extension)], { type: 'image/' + format });
          await magic(blob, format);
          within((await inspect(blob,width,height))(4,4), color, format === 'png' ? 0 : 6);
        }
      });
    }
    const composeCases = [
      ['image-combine', { layout: 'horizontal' }, 51,16,[29,5]],
      ['screenshot-stitch-horizontal', {}, 51,16,[29,5]],
      ['screenshot-stitch-vertical', {}, 24,35,[5,22]],
      ['contact-sheet', { columns: 2, cell: 40 }, 83,64,[48,18]],
    ];
    for (const [id, options, width, height, point] of composeCases) {
      add(id, 'Verify composite dimensions, order and gap with solid source colors', async () => {
        const result = await run(id, [magenta,green], { ...options, format: 'png', gap: 3, background: '#ffffff' });
        const image = await inspect(result.blob, width,height);
        equal(image(5, 10), rgba(190,24,114));
        equal(image(...point), rgba(49,181,104));
      });
    }
    add('sprite-sheet-generator', 'Check CSS/JSON coordinates and match source pixels at specified sprite offsets', async () => {
      const result = await run('sprite-sheet-generator', [magenta,green], { layout: 'horizontal', gap: 3 });
      const entries = await zipEntries(result.blob);
      const decoder = new TextDecoder();
      const layout = JSON.parse(decoder.decode(entries.get('sprites.json')));
      equal(layout.map(item => [item.name,item.x,item.y,item.width,item.height]), [['magenta.png',0,0,24,16],['green.png',27,0,24,16]]);
      assert(/-27px -0px/.test(decoder.decode(entries.get('sprites.css'))), 'Sprite CSS lacks the second offset.');
      const image = await inspect(new Blob([entries.get('sprites.png')],{type:'image/png'}),51,16);
      equal(image(1,1),rgba(190,24,114));
      equal(image(25,1)[3],0);
      equal(image(29,1),rgba(49,181,104));
    });
    for (const id of ['image-border','browser-mockup','macos-window-frame','windows-window-frame']) {
      add(id, 'Check padding, title-bar height and exact source/background pixels', async () => {
        const top = id === 'image-border' ? 0 : 28;
        const result = await run(id,[solid],{padding: 8, shadow: 0, background: '#ffff00', title: 'Fixture', format: 'png'});
        const image = await inspect(result.blob,48,40 + top);
        equal(image(1,1),rgba(255,255,0));
        equal(image(20,18 + top),rgba(200,90,40));
        if (top) assert(image(10,12)[0] !== 255 && image(10,12)[0] !== 200, 'Missing frame chrome.');
      });
    }
    for (const [id, height] of [['phone-mockup',432],['laptop-mockup',296]]) {
      add(id, 'Check rendered device dimensions and verify the supplied screen content', async () => {
        const result = await run(id,[solid],{width:400, background:'#ffff00'});
        const image = await inspect(result.blob,400,height);
        equal(image(0,0),rgba(255,255,0));
        equal(image(200,Math.floor(height / 2)),rgba(200,90,40));
      });
    }
    const labeled = await png('labeled', 160, 80, fill('#000'));
    for (const id of ['meme-generator','image-watermark','add-text-to-image']) {
      add(id, 'Raster text changes intended interior pixels and leaves an untouched corner', async () => {
        const result = await run(id,[labeled],{ caption: 'TEST', top: 'TOP', position: 'Center', textSize: 18, ink:'#ffffff', format:'png' });
        const image = await inspect(result.blob,160,80);
        sameGray(image(1,1),0);
        let peak = 0;
        for (let y=30;y<52;y++) for (let x=42;x<118;x++) peak = Math.max(peak,image(x,y)[0]);
        assert(peak > 75, 'No letters were rasterized within the central text area.');
      });
    }
    add('add-caption', 'Caption extends the image by the expected bar height and paints the selected background', async () => {
      const image = await inspect((await run('add-caption',[labeled],{caption:'Caption',background:'#33bb44'})).blob,160,130);
      sameGray(image(2,2),0); equal(image(2,105),rgba(51,187,68));
    });
    for (const id of ['color-extractor']) add(id, 'Read the CSS/text colors and verify swatch pixels against the fixture', async () => {
      const result = await run(id,[solid],{count:1});
      assert(/#c85a28/i.test(result.text), 'Palette text does not report the known solid color.');
      equal((await inspect(result.blob,128,100))(5,5), rgba(200,90,40));
    });

    const encoder = new TextEncoder();
    function annotatePng(source, annotation) {
      const content = encoder.encode('tEXtComment\u0000' + annotation);
      let crc = -1;
      for (const byte of content) {
        crc ^= byte;
        for (let index=0;index<8;index++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }
      const head = new Uint8Array(4), tail = new Uint8Array(4);
      new DataView(head.buffer).setUint32(0,content.length-4);
      new DataView(tail.buffer).setUint32(0,~crc);
      return new Blob([source.slice(0,33),head,content,tail,source.slice(33)],{type:'image/png'});
    }
    const tagged = file('tagged.png',annotatePng(solid,'FIXTURE-METADATA-TOKEN'));
    for (const id of ['remove-metadata']) add(id,'Strip an injected valid PNG text chunk without changing any original image bytes',async()=>{
      const result = await run(id,[tagged]);
      await magic(result.blob,'png');
      equal([...await data(result.blob)],[...await data(solid)]);
    });

    function examineIco(array, sizes) {
      const bytes = new Uint8Array(array), view = new DataView(array);
      equal([view.getUint16(0,true),view.getUint16(2,true),view.getUint16(4,true)],[0,1,sizes.length]);
      for (const [index,size] of sizes.entries()) {
        const entry = 6 + index * 16, length = view.getUint32(entry+8,true), offset = view.getUint32(entry+12,true);
        equal([bytes[entry] || 256,bytes[entry+1] || 256],[size,size]);
        assert(offset + length <= bytes.length,'ICO entry exceeds file length.');
        equal([...bytes.slice(offset,offset+8)],[137,80,78,71,13,10,26,10]);
      }
    }
    add('image-to-ico','Parse native ICO directory and independently verify each embedded PNG signature',async()=>{
      examineIco(await (await run('image-to-ico')).blob.arrayBuffer(),[16,32,48,64,128,256]);
    });
    for (const id of ['favicon-generator','text-favicon','app-icon-generator']) add(id,'Validate manifest references, ICO sizes and representative decoded icon',async()=>{
      const result = await run(id,id==='text-favicon'?[]:[solid],id==='text-favicon'?{label:'J',background:'#4455bb'}:{});
      const entries = await zipEntries(result.blob);
      const manifest = JSON.parse(new TextDecoder().decode(entries.get('manifest.webmanifest')));
      const isApp = id==='app-icon-generator';
      const sizes = isApp ? [48,72,96,144,180,192,256] : [16,32,48,180,192];
      examineIco(entries.get('favicon.ico'),sizes);
      equal(manifest.icons.map(icon=>icon.sizes),isApp?['192x192','256x256','512x512','1024x1024']:['192x192','512x512']);
      for(const icon of manifest.icons) assert(entries.has(icon.src),'Manifest references missing '+icon.src);
      const image = await inspect(new Blob([entries.get('icon-192.png')],{type:'image/png'}),192,192);
      if(id==='text-favicon') equal(image(0,0),rgba(68,85,187));
      else {equal(image(96,96),rgba(200,90,40));equal(image(0,0)[3],0);}
    });
    const palette = { one:'#000000', two:'#ffffff', width:80, height:60 };
    add('pattern-generator','Known checkerboard colors repeat at the chosen tile period',async()=>{
      const image = await inspect((await run('pattern-generator',[],{...palette,pattern:'Checkerboard',gap:20})).blob,80,60);
      sameGray(image(2,2),0); sameGray(image(12,2),255); sameGray(image(22,2),0);
    });
    add('css-pattern-generator','Generated pattern is valid CSS and sets the expected background-size',async()=>{
      const result = await run('css-pattern-generator',[],{...palette,pattern:'Dots',gap:20});
      const element = document.createElement('div');
      element.style.cssText = result.text;
      equal(element.style.backgroundSize,'20px 20px');
      assert(element.style.backgroundImage.startsWith('radial-gradient'),'Expected radial-gradient dots.');
    });
    add('background-generator','A defined black-to-white gradient increases monotonically over interior points',async()=>{
      const image = await inspect((await run('background-generator',[],{...palette,mode:'Linear'})).blob,80,60);
      const [a,b,c]=[image(4,4),image(40,30),image(74,54)];
      assert(a[0]<30&&b[0]>100&&b[0]<155&&c[0]>225,'Linear gradient endpoints or midpoint are wrong.');
    });
    add('mesh-gradient-generator','Independent red and blue control colors dominate their respective radial centers',async()=>{
      const image = await inspect((await run('mesh-gradient-generator',[],{...palette,three:'#ff0000',four:'#0000ff'})).blob,80,60);
      const red=image(19,39),blue=image(61,13);
      assert(red[0]>red[2]+95&&blue[2]>blue[0]+95,'Mesh control colors were not applied.');
    });
    add('noise-texture-generator','Fixed random draw computes exact uniform gray plus requested noise amplitude',async()=>{
      const previous=Math.random;
      let result;
      try{Math.random=()=>.75;result=await run('noise-texture-generator',[],{width:80,height:60,amount:40});}
      finally{Math.random=previous;}
      sameGray((await inspect(result.blob,80,60))(10,10),152);
    });

    const results = [];
    for (const { id, evidence, verify } of cases) {
      if (results.some(row => row.id === id)) throw new Error('Duplicate image fixture ' + id);
      try { await verify(); results.push({ id, status:'passed', evidence }); }
      catch(error) { results.push({ id, status:'failed', evidence, message:error.message }); }
    }
    return results;
  });
  const failed = checks.filter(row => row.status === 'failed');
  await mkdir(resolve(root, '.audit'), { recursive: true });
  await writeFile(output, JSON.stringify({ checks, external, errors }, null, 2) + '\n');
  for (const row of failed) console.error(row.id + ': ' + row.message);
  console.log(checks.length - failed.length + '/' + checks.length + ' image route IDs verified.');
  console.log('Confirmed IDs: ' + checks.filter(row => row.status === 'passed').map(row => row.id).join(' '));
  assert.deepEqual(external, [], 'Unexpected outbound requests');
  assert.deepEqual(errors, [], 'Uncaught browser errors');
  assert.equal(failed.length, 0);
} finally {
  await browser?.close();
  await vite.close();
}
