import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';
import { tools } from '../src/registry.js';

const equal = (actual, expected, description) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${description}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`);
  }
};
const check = (value, description) => { if (!value) throw new Error(description); };
const bytes = async blob => new Uint8Array(await blob.arrayBuffer());
const file = (name, contents, type) => new File([contents], name, { type, lastModified: 1704067200000 });
const written = (result, type) => {
  check(result.blob instanceof Blob && result.blob.size > 0, 'Result has no file bytes.');
  equal(result.blob.type.split(';')[0], type, 'Export MIME type');
  check(/\.[a-z\d]+$/i.test(result.filename), 'Export has no filename extension.');
  return result.blob;
};
const readText = (result, pattern) => check(pattern.test(result.text ?? ''), `Output did not match ${pattern}: ${result.text}`);
const fail = pattern => ({ reject: pattern });

function newCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

const red = [220, 32, 43, 255];
const green = [32, 171, 50, 255];
const blue = [37, 54, 213, 255];
const gold = [230, 197, 29, 255];
const black = [0, 0, 0, 255];

async function makeImage(name, type, change = false) {
  const canvas = newCanvas(48, 32);
  const ctx = canvas.getContext('2d');
  for (const [x, y, color] of [[0, 0, red], [24, 0, green], [0, 16, blue], [24, 16, gold]]) {
    ctx.fillStyle = `rgb(${color.slice(0, 3).join(',')})`;
    ctx.fillRect(x, y, 24, 16);
  }
  if (change) {
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, 1, 1);
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 1));
  check(blob?.type === type, `Browser could not generate a ${type} fixture.`);
  return file(name, blob, type);
}

async function imageDetails(blob, width, height, samples = []) {
  const bitmap = await createImageBitmap(blob);
  try {
    equal([bitmap.width, bitmap.height], [width, height], 'Reopened image dimensions');
    if (!samples.length) return;
    const ctx = newCanvas(width, height).getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    for (const [x, y, expected, tolerance = 0] of samples) {
      const actual = Array.from(ctx.getImageData(x, y, 1, 1).data);
      check(actual.every((value, i) => Math.abs(value - expected[i]) <= tolerance), `Pixel ${x},${y} expected ${expected}, found ${actual}.`);
    }
  } finally {
    bitmap.close();
  }
}

const imageResult = (type, width, height, samples) => result => imageDetails(written(result, type), width, height, samples);
const png = (width, height, samples) => imageResult('image/png', width, height, samples);
const zipContents = async result => unzipSync(await bytes(written(result, 'application/zip')));
const pdfDoc = result => written(result, 'application/pdf').arrayBuffer().then(buffer => PDFDocument.load(buffer, { updateMetadata: false }));
const pdfPages = expected => async result => {
  const doc = await pdfDoc(result);
  equal(doc.getPages().map(page => [page.getWidth(), page.getHeight()]), expected, 'Reopened PDF page sizes and order');
};

async function makePdf(name, width, height, title, caption) {
  const generated = await PDFDocument.create();
  generated.setTitle(title);
  generated.setAuthor('Fixture author');
  generated.setCreationDate(new Date('2024-01-01T00:00:00Z'));
  generated.setModificationDate(new Date('2024-01-01T00:00:00Z'));
  const font = await generated.embedFont(StandardFonts.Helvetica);
  const page = generated.addPage([width, height]);
  page.drawRectangle({ x: 0, y: 0, width: 24, height: 24, color: rgb(0, 0, 1) });
  page.drawText(caption, { x: 36, y: height - 60, size: 12, font });
  return file(name, await generated.save(), 'application/pdf');
}

function makeWav() {
  const rate = 48000;
  const frames = rate / 2;
  const view = new DataView(new ArrayBuffer(44 + frames * 4));
  const stringAt = (offset, value) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
  stringAt(0, 'RIFF'); view.setUint32(4, view.byteLength - 8, true);
  stringAt(8, 'WAVEfmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 4, true);
  view.setUint16(32, 4, true); view.setUint16(34, 16, true);
  stringAt(36, 'data'); view.setUint32(40, frames * 4, true);
  for (let i = 0; i < frames; i++) {
    const value = i < frames / 2 ? 8192 : -8192;
    view.setInt16(44 + i * 4, value, true);
    view.setInt16(46 + i * 4, 4096, true);
  }
  return file('stepped-stereo.wav', view.buffer, 'audio/wav');
}

function wavResult({ channels = 2, rate = 48000, frames = 24000, depth = 16, samples = [] } = {}) {
  return async result => {
    const wav = written(result, 'audio/wav');
    const view = new DataView(await wav.arrayBuffer());
    const ascii = (offset, length) => new TextDecoder().decode(new Uint8Array(view.buffer, offset, length));
    equal([ascii(0, 4), ascii(8, 4), ascii(12, 4), ascii(36, 4)], ['RIFF', 'WAVE', 'fmt ', 'data'], 'WAV container signatures');
    equal(view.getUint32(4, true), view.byteLength - 8, 'RIFF payload size');
    equal([view.getUint16(20, true), view.getUint16(22, true), view.getUint32(24, true), view.getUint16(34, true)], [1, channels, rate, depth], 'PCM format, channels, sample rate and bit depth');
    const alignment = channels * depth / 8;
    equal([view.getUint16(32, true), view.getUint32(40, true), view.byteLength], [alignment, frames * alignment, 44 + frames * alignment], 'WAV frame count and payload size');
    for (const [frame, channel, expected] of samples) {
      const actual = view.getInt16(44 + frame * alignment + channel * 2, true);
      check(Math.abs(actual - expected) <= 3, `PCM frame ${frame}, channel ${channel}: expected ${expected}, received ${actual}.`);
    }
  };
}

async function createChecks() {
  const [image, changed, jpeg, webp, first, second] = await Promise.all([
    makeImage('tiles.png', 'image/png'), makeImage('changed.png', 'image/png', true),
    makeImage('tiles.jpeg', 'image/jpeg'), makeImage('tiles.webp', 'image/webp'),
    makePdf('first.pdf', 200, 160, 'Known title', 'Four sample words here'),
    makePdf('second.pdf', 260, 140, 'Second title', 'Another short line'),
  ]);
  const multi = await PDFDocument.create();
  for (const entry of [first, second]) {
    const [page] = await multi.copyPages(await PDFDocument.load(await entry.arrayBuffer()), [0]);
    multi.addPage(page);
  }
  const twoPages = file('two-pages.pdf', await multi.save(), 'application/pdf');
  const wav = makeWav();
  const note = file('note.txt', 'alpha\nbeta\n', 'text/plain');
  const next = file('second.txt', 'gamma', 'text/plain');
  const zip = file('small.zip', zipSync({ 'note.txt': strToU8('alpha\nbeta\n'), 'nested/second.txt': strToU8('gamma') }), 'application/zip');
  const svg = file('square.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="32"><rect width="48" height="32" fill="#dc202b"/></svg>', 'image/svg+xml');
  const images = [image, changed];
  return {
    images: [
      ['image-dimensions', [image], {}, result => readText(result, /48 × 32 px · 3:2/)],
      ['image-metadata', [image], {}, result => {
        const info = JSON.parse(result.text);
        equal([info.width, info.height, info.type], [48, 32, 'image/png'], 'Metadata dimensions and type');
      }],
      ['image-viewer', [image], {}, png(48, 32, [[4, 5, red], [38, 25, gold]])],
      ['image-resize', [image], { width: 24 }, png(24, 16, [[2, 2, red], [20, 12, gold]])],
      ['image-crop', [image], { rect: '24,0,24,16' }, png(24, 16, [[4, 5, green], [15, 11, green]])],
      ['image-crop', [image], { rect: '24,0,30,16' }, fail(/selection must fit/i)],
      ['image-rotate', [image], { angle: 90 }, png(32, 48, [[3, 7, blue], [23, 7, red]])],
      ['image-flip', [image], { flip: 'Horizontal' }, png(48, 32, [[4, 5, green], [35, 5, red]])],
      ['image-transform', [image], { angle: 90, flip: 'None', ratio: 'Original', format: 'png' }, async result => {
        const entries = await zipContents(result);
        equal(Object.keys(entries).length, 1, 'Image Transform ZIP entry count');
        await imageDetails(new Blob([Object.values(entries)[0]], { type: 'image/png' }), 32, 48, [[3, 7, blue]]);
      }],
      ['image-compare', images, {}, async result => {
        readText(result, /1 differing pixels/);
        await png(48, 32, [[0, 0, red], [1, 0, black]])(result);
      }],
      ['image-redact', [image], { mode: 'Black out', rect: '0,0,8,8' }, png(48, 32, [[4, 5, black], [12, 5, red]])],
      ['rounded-corners', [image], { radius: 9 }, png(48, 32, [[0, 0, [0, 0, 0, 0]], [12, 5, red]])],
      ['circle-crop', [image], {}, png(32, 32, [[0, 0, [0, 0, 0, 0]], [10, 12, red]])],
      ['image-split', [image], { rows: 2, columns: 2 }, async result => {
        const entries = await zipContents(result);
        equal(Object.keys(entries).sort(), ['tile-1-1.png', 'tile-1-2.png', 'tile-2-1.png', 'tile-2-2.png'], 'Tile names');
        await imageDetails(new Blob([entries['tile-2-1.png']], { type: 'image/png' }), 24, 16, [[5, 5, blue]]);
      }],
      ['batch-resize', images, { width: 24, format: 'png' }, async result => {
        const entries = await zipContents(result);
        equal(Object.keys(entries).length, images.length, 'Batch archive entry count');
        for (const data of Object.values(entries)) await imageDetails(new Blob([data], { type: 'image/png' }), 24, 16, [[4, 4, red]]);
      }],
      ['image-convert', [image], { format: 'jpeg', quality: 100 }, imageResult('image/jpeg', 48, 32, [[6, 6, red, 8]])],
      ['png-to-jpg', [image], { quality: 100 }, imageResult('image/jpeg', 48, 32, [[6, 6, red, 8]])],
      ['png-to-webp', [image], { quality: 100 }, imageResult('image/webp', 48, 32, [[6, 6, red, 10]])],
      ['jpg-to-png', [jpeg], {}, png(48, 32, [[6, 6, red, 8]])],
      ['webp-to-png', [webp], {}, png(48, 32, [[6, 6, red, 10]])],
      ['svg-to-png', [svg], {}, png(48, 32, [[6, 6, red]])],
    ],
    pdf: [
      ['pdf-page-counter', [first], {}, result => readText(result, /^1 pages/)],
      ['pdf-page-dimensions', [first], {}, result => readText(result, /200\.00 × 160\.00 pt · landscape · 0°/)],
      ['pdf-structure', [first], {}, result => {
        const info = JSON.parse(result.text);
        equal([info.pages, info.Title, info.Author], [1, 'Known title', 'Fixture author'], 'PDF.js page count and metadata');
      }],
      ['pdf-inspector', [first], { title: 'Changed title', author: 'New author' }, async result => {
        const doc = await pdfDoc(result);
        equal([doc.getTitle(), doc.getAuthor(), doc.getPageCount()], ['Changed title', 'New author', 1], 'Edited PDF metadata');
      }],
      ['pdf-remove-metadata', [first], {}, async result => {
        const doc = await pdfDoc(result);
        equal([doc.getTitle(), doc.getAuthor(), doc.getPageCount()], [undefined, undefined, 1], 'Removed PDF metadata and preserved page');
      }],
      ['pdf-viewer', [first], {}, pdfPages([[200, 160]])],
      ['pdf-rotate', [first], { angle: '90', pages: '1' }, async result => {
        const doc = await pdfDoc(result);
        equal([doc.getPageCount(), doc.getPage(0).getRotation().angle], [1, 90], 'Reopened page rotation');
      }],
      ['pdf-duplicate', [first], { pages: '1' }, pdfPages([[200, 160], [200, 160]])],
      ['pdf-extract', [twoPages], { pages: '2' }, pdfPages([[260, 140]])],
      ['pdf-delete-pages', [twoPages], { pages: '1' }, pdfPages([[260, 140]])],
      ['pdf-delete-pages', [first], { pages: '1' }, fail(/keep at least one page/i)],
      ['pdf-reverse', [twoPages], {}, pdfPages([[260, 140], [200, 160]])],
      ['pdf-extract-odd-even', [twoPages], { side: 'Even' }, pdfPages([[260, 140]])],
      ['pdf-merge', [second, first], {}, pdfPages([[260, 140], [200, 160]])],
      ['pdf-interleave', [first, second], {}, pdfPages([[200, 160], [260, 140]])],
      ['pdf-split', [twoPages], { mode: 'Every page' }, async result => {
        const entries = await zipContents(result);
        equal(Object.keys(entries).sort(), ['part-1.pdf', 'part-2.pdf'], 'Split PDF filenames');
        const sizes = await Promise.all(Object.values(entries).map(async data => (await PDFDocument.load(data)).getPages().map(page => page.getSize())));
        equal(sizes, [[{ width: 200, height: 160 }], [{ width: 260, height: 140 }]], 'Split PDF page sizes');
      }],
      ['pdf-crop', [first], { left: 10, top: 20, right: 10, bottom: 5 }, async result => {
        const page = (await pdfDoc(result)).getPage(0);
        equal(page.getCropBox(), { x: 10, y: 5, width: 180, height: 135 }, 'Reopened manual crop box');
      }],
      ['pdf-margins', [first], { margin: 10 }, async result => {
        const page = (await pdfDoc(result)).getPage(0);
        equal(page.getCropBox(), { x: -10, y: -10, width: 220, height: 180 }, 'Reopened enlarged crop box');
      }],
      ['pdf-resize', [first], { paper: 'Letter' }, pdfPages([[612, 792]])],
      ['images-to-pdf', [image], { paper: 'Fit image', margin: 3 }, pdfPages([[54, 38]])],
      ['pdf-to-png', [first], { dpi: 72 }, png(200, 160, [[10, 147, [0, 0, 255, 255]]])],
      ['pdf-to-text', [first], {}, result => readText(result, /Four sample words here/)],
      ['pdf-word-counter', [first], {}, result => readText(result, /^4 words · 22 characters/)],
    ],
    archives: [
      ['zip-create', [note, next], { name: 'two-notes' }, async result => {
        equal(result.filename, 'two-notes.zip', 'ZIP filename');
        const entries = await zipContents(result);
        equal(Object.fromEntries(Object.entries(entries).map(([name, data]) => [name, strFromU8(data)])), { 'note.txt': 'alpha\nbeta\n', 'second.txt': 'gamma' }, 'Reopened ZIP entry bytes');
      }],
      ['zip-browser', [zip], {}, result => {
        readText(result, /note\.txt/);
        readText(result, /nested\/second\.txt/);
      }],
      ['zip-tool', [zip], { entries: 'nested/second.txt' }, async result => {
        equal(result.filename, 'second.txt', 'Extracted leaf filename');
        equal(await written(result, 'text/plain').text(), 'gamma', 'Selective extraction result');
      }],
      ['zip-tool', [zip], {}, async result => {
        const entries = await zipContents(result);
        equal(Object.fromEntries(Object.entries(entries).map(([name, data]) => [name, strFromU8(data)])), { 'note.txt': 'alpha\nbeta\n', 'nested/second.txt': 'gamma' }, 'All extracted path names and bytes');
      }],
      ['file-compare', [note, file('changed.txt', 'alphx\nbeta\n', 'text/plain')], {}, result => readText(result, /byte 4 \(zero-based\)[\s\S]*0x61[\s\S]*0x78/)],
      ['file-type-detector', [file('looks-like.pdf', zip, 'application/pdf')], {}, result => readText(result, /looks-like\.pdf: (ZIP|ZIP archive)/i)],
      ['duplicate-files', [note, next, file('copy.txt', note, 'text/plain')], {}, result => equal(result.text, 'note.txt\ncopy.txt', 'Duplicate content group')],
      ['hex-viewer', [file('signature.dat', Uint8Array.of(0x11, 0x22, 0x33, 0x44), 'application/octet-stream')], { find: '2233' }, result => readText(result, /Match at byte 1/)],
    ],
    wav: [
      ['audio-inspector', [wav], {}, async result => {
        readText(result, /Duration: 0\.500 seconds[\s\S]*Channels: 2[\s\S]*Source sample rate: 48000 Hz/);
        await png(1100, 300)(result);
      }],
      ['audio-waveform', [wav], { background: '#121828' }, png(1100, 300, [[1099, 0, [18, 24, 40, 255]]])],
      ['audio-trimmer', [wav], { start: .25, end: .5 }, wavResult({ frames: 12000, samples: [[100, 0, -8192], [100, 1, 4096]] })],
      ['audio-trimmer', [wav], { start: .4, end: .2 }, fail(/increasing time range/i)],
      ['audio-fade', [wav], { fadeIn: .1, fadeOut: .1 }, wavResult({ samples: [[0, 0, 0], [4800, 0, 8192], [23999, 1, 0]] })],
      ['audio-volume', [wav], { gain: 6.0206 }, wavResult({ samples: [[100, 0, 16384], [100, 1, 8192]] })],
      ['audio-converter', [wav], { sampleRate: 24000, depth: '24' }, wavResult({ rate: 24000, depth: 24, frames: 12000 })],
      ['reverse-audio', [wav], {}, wavResult({ samples: [[100, 0, -8192], [23900, 0, 8192], [100, 1, 4096]] })],
      ['normalize-audio', [wav], { target: -6.0206 }, wavResult({ samples: [[100, 0, 16384], [13000, 0, -16384], [100, 1, 8192]] })],
      ['audio-speed', [wav], { speed: 2 }, wavResult({ frames: 12000, samples: [[100, 0, 8192], [9000, 0, -8192]] })],
      ['stereo-to-mono', [wav], { mode: 'Mix to mono' }, wavResult({ channels: 1, samples: [[100, 0, 6144], [13000, 0, -2048]] })],
      ['audio-joiner', [wav, wav], { gap: .1, overlap: 0, sampleRate: 48000 }, wavResult({ frames: 52800, samples: [[100, 0, 8192], [24500, 0, 0], [29000, 0, 8192]] })],
    ],
  };
}

export async function runFileFixtures() {
  const cases = await createChecks();
  const registered = new Map(tools.map(tool => [tool.id, tool]));
  const results = [];
  for (const [family, checks] of Object.entries(cases)) {
    for (const [id, files, values, assertion] of checks) {
      const row = { family, id, expected: assertion.reject ? 'reject' : 'result' };
      let timer;
      try {
        const tool = registered.get(id);
        check(typeof tool?.run === 'function', 'Catalog processor missing.');
        let outcome, failure;
        try {
          outcome = await Promise.race([
            tool.run({ files, text: '', values }),
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Processor timed out.')), 10000); }),
          ]);
        } catch (error) {
          failure = error;
        }
        if (assertion.reject) check(failure && assertion.reject.test(failure.message), `Expected ${assertion.reject}, received ${failure?.message ?? 'a successful result'}.`);
        else {
          if (failure) throw failure;
          await assertion(outcome);
        }
        results.push({ ...row, status: 'passed' });
      } catch (error) {
        results.push({ ...row, status: 'failed', reason: error.message });
      } finally {
        clearTimeout(timer);
      }
    }
  }
  return { registered: [...registered.keys()], results };
}
