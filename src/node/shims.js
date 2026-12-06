import { createCanvas as napCreateCanvas, loadImage as napLoadImage, Image as NapImage, DOMMatrix as NapDOMMatrix, ImageData as NapImageData, Path2D as NapPath2D } from '@napi-rs/canvas';
import { parseHTML, DOMParser as LinkedomParser } from 'linkedom';
import createDOMPurify from 'dompurify';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

let installed = false;

export function installNodeShims() {
  if (installed) return globalThis.__vipervoid_node;
  installed = true;

  const { window: domWindow, document: domDocument, Node: LinkedomNode, Element: LinkedomElement } = parseHTML('<!doctype html><html><body></body></html>');
  class NodeXMLSerializer {
    serializeToString(node) {
      return node?.toString?.() ?? '';
    }
  }
  class NodeDOMParser extends LinkedomParser {
    parseFromString(source, mimeType) {
      if (mimeType === 'text/html') {
        const html = /<body\b/i.test(source) ? source : `<!doctype html><html><body>${source}</body></html>`;
        return parseHTML(html).document;
      }
      const type = mimeType === 'image/svg+xml' ? 'application/xml' : mimeType;
      const doc = super.parseFromString(source, type);
      const fixSvgDoc = (targetDoc, fallbackNs) => {
        if (!targetDoc?.documentElement) return targetDoc;
        const rootNs = targetDoc.documentElement.getAttribute?.('xmlns') || fallbackNs;
        const applyNs = (el, ns) => {
          if (!el || el.nodeType !== 1) return;
          const ownNs = el.getAttribute?.('xmlns') || ns;
          if (ownNs) {
            try { Object.defineProperty(el, 'namespaceURI', { configurable: true, get: () => ownNs }); } catch {}
          }
          for (const child of el.children || []) applyNs(child, ownNs);
        };
        if (rootNs) applyNs(targetDoc.documentElement, rootNs);
        const origClone = targetDoc.cloneNode?.bind(targetDoc);
        if (origClone) {
          targetDoc.cloneNode = deep => fixSvgDoc(origClone(deep), rootNs);
        }
        return targetDoc;
      };
      if (mimeType === 'image/svg+xml') fixSvgDoc(doc, '');
      return doc;
    }
  }
  const purifier = createDOMPurify(domWindow);
  const blobRegistry = new Map();
  let blobCounter = 0;

  function patchCanvas(c) {
    if (!c.toBlob) {
      c.toBlob = (callback, type = 'image/png', quality = 0.85) => {
        const fmt = (type.split('/')[1] || 'png').replace('jpg', 'jpeg');
        const q = Number.isFinite(quality) ? Math.round((quality <= 1 ? quality * 100 : quality)) : 85;
        Promise.resolve().then(() => fmt === 'png' ? c.encode('png') : c.encode(fmt, Math.max(1, Math.min(100, q))))
          .then(buf => callback(new Blob([buf], { type: `image/${fmt}` })))
          .catch(() => callback(null));
      };
    }
    return c;
  }

  function createCanvas(width, height) {
    return patchCanvas(napCreateCanvas(Math.max(1, Math.round(width || 1)), Math.max(1, Math.round(height || 1))));
  }

  async function resolveBuffer(input) {
    if (input && typeof input.encode === 'function') {
      return Buffer.from(await input.encode('png'));
    }
    if (typeof input === 'string') {
      if (input.startsWith('blob:node/') && blobRegistry.has(input)) {
        return Buffer.from(await blobRegistry.get(input).arrayBuffer());
      }
      if (input.startsWith('data:')) {
        const comma = input.indexOf(',');
        const meta = input.slice(0, comma);
        const body = input.slice(comma + 1);
        return meta.includes(';base64') ? Buffer.from(body, 'base64') : Buffer.from(decodeURIComponent(body), 'utf8');
      }
      throw new Error('Unsupported image source URL in Node runtime.');
    }
    if (input instanceof Uint8Array || Buffer.isBuffer(input)) return Buffer.from(input);
    if (input && typeof input.arrayBuffer === 'function') return Buffer.from(await input.arrayBuffer());
    throw new Error('Unsupported image input.');
  }

  async function loadImage(input) {
    const buf = await resolveBuffer(input);
    const img = await napLoadImage(buf);
    if (!img.naturalWidth) img.naturalWidth = img.width;
    if (!img.naturalHeight) img.naturalHeight = img.height;
    if (typeof img.close !== 'function') img.close = () => {};
    return img;
  }

  async function encodeCanvas(surface, format = 'png', quality = 0.85) {
    const fmt = format === 'jpg' ? 'jpeg' : format;
    const q = Number.isFinite(quality) ? Math.round(quality <= 1 ? quality * 100 : quality) : 85;
    const buf = fmt === 'png' ? await surface.encode('png') : await surface.encode(fmt, Math.max(1, Math.min(100, q)));
    return new Blob([buf], { type: `image/${fmt}` });
  }

  class NodeImage extends NapImage {
    #resolveDecode = null;
    #rejectDecode = null;
    #ready = null;
    set src(value) {
      this.#ready = resolveBuffer(value)
        .then(buf => {
          super.src = buf;
          if (!this.naturalWidth) this.naturalWidth = this.width;
          if (!this.naturalHeight) this.naturalHeight = this.height;
        });
    }
    decode() {
      return this.#ready ?? Promise.resolve();
    }
    close() {}
  }

  // Wrap linkedom document.createElement so 'canvas' returns @napi-rs/canvas
  const origCreateElement = domDocument.createElement.bind(domDocument);
  domDocument.createElement = (tagName, options) => {
    if (String(tagName).toLowerCase() === 'canvas') return createCanvas(300, 150);
    return origCreateElement(tagName, options);
  };
  if (!domDocument.fonts) domDocument.fonts = { ready: Promise.resolve() };
  if (!domWindow.requestAnimationFrame) domWindow.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 0);
  if (!domWindow.cancelAnimationFrame) domWindow.cancelAnimationFrame = id => clearTimeout(id);
  if (!globalThis.requestAnimationFrame) globalThis.requestAnimationFrame = domWindow.requestAnimationFrame;
  if (!globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame = domWindow.cancelAnimationFrame;
  if (!globalThis.window) globalThis.window = domWindow;
  if (!globalThis.document) globalThis.document = domDocument;
  if (!globalThis.DOMParser) globalThis.DOMParser = NodeDOMParser;
  if (!globalThis.XMLSerializer) globalThis.XMLSerializer = NodeXMLSerializer;
  if (!globalThis.Node) globalThis.Node = LinkedomNode;
  if (!globalThis.Element) globalThis.Element = LinkedomElement;
  if (!globalThis.Image) globalThis.Image = NodeImage;
  if (!globalThis.DOMMatrix) globalThis.DOMMatrix = NapDOMMatrix;
  if (!globalThis.ImageData) globalThis.ImageData = NapImageData;
  if (!globalThis.Path2D) globalThis.Path2D = NapPath2D;
  if (!globalThis.createImageBitmap) globalThis.createImageBitmap = async (source) => loadImage(source);

  if (typeof URL.createObjectURL !== 'function' || !URL.createObjectURL.toString().includes('blobRegistry')) {
    const nativeCreate = URL.createObjectURL?.bind(URL);
    const nativeRevoke = URL.revokeObjectURL?.bind(URL);
    URL.createObjectURL = (blob) => {
      const id = `blob:node/${++blobCounter}`;
      blobRegistry.set(id, blob);
      return id;
    };
    URL.revokeObjectURL = (url) => {
      if (typeof url === 'string' && blobRegistry.has(url)) blobRegistry.delete(url);
      else nativeRevoke?.(url);
    };
  }

  const require = createRequire(import.meta.url);
  let pdfjsPromise;
  async function readPdf(data, password, run) {
    pdfjsPromise ??= (async () => {
      const pdfPkgDir = path.dirname(require.resolve('pdfjs-dist/package.json'));
      const mod = await import(pathToFileURL(path.join(pdfPkgDir, 'legacy/build/pdf.mjs')).href);
      mod.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(pdfPkgDir, 'legacy/build/pdf.worker.mjs')).href;
      return mod;
    })();
    const pdfjs = await pdfjsPromise;
    const pdfPkgDir = path.dirname(require.resolve('pdfjs-dist/package.json'));
    const toFsDir = sub => path.join(pdfPkgDir, sub).replaceAll('\\', '/') + '/';
    const task = pdfjs.getDocument({
      data,
      password,
      isEvalSupported: false,
      standardFontDataUrl: toFsDir('standard_fonts'),
      cMapUrl: toFsDir('cmaps'),
      cMapPacked: true,
    });
    try {
      return await run(await task.promise);
    } finally {
      await task.destroy();
    }
  }

  globalThis.__vipervoid_node_active = true;
  globalThis.__vipervoid_node = {
    createCanvas,
    loadImage,
    encodeCanvas,
    readPdf,
    sanitizeHtml: (html, opts) => purifier.sanitize(html, opts),
  };
  return globalThis.__vipervoid_node;
}
