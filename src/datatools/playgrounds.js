import DOMPurify from 'dompurify';
import { choice, download, field, integer, make, number, present, splitLines } from './shared.js';

function runSnippet(code) {
  if (!code.trim()) return Promise.resolve('');
  if (code.length > 200000) throw new Error('Run snippets under 200,000 characters.');
  if (typeof Worker === 'undefined') {
    return import('./playground-eval.js').then(({ evalQuickJsSnippet }) => evalQuickJsSnippet(code));
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./playground-worker.js', import.meta.url), { type: 'module' });
    const finish = (callback, value) => {
      clearTimeout(timer);
      worker.terminate();
      callback(value);
    };
    const timer = setTimeout(() => finish(reject, new Error('The local JavaScript interpreter timed out.')), 6000);
    worker.onmessage = event => finish(resolve, event.data.text);
    worker.onerror = () => finish(reject, new Error('The local JavaScript interpreter could not run.'));
    worker.postMessage(code);
  });
}

const exampleHtml = '<main class="card"><h1>Hello, vipervoid!</h1><p>Change the HTML or CSS to update the preview.</p></main>';
const exampleCss = 'body { font: 16px system-ui; background: #f4f1fc; padding: 2rem; }\n.card { background: white; padding: 1.5rem; border-radius: 12px; }\nh1 { color: #5e4ba8; }';
const editor = (key, label, value) => field(key, label, value, 'textarea');

function previewHtml(markup, css) {
  const clean = globalThis.__vipervoid_node?.sanitizeHtml ?? ((s, o) => DOMPurify.sanitize(s, o));
  const safe = clean(markup, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form', 'audio', 'video', 'source'],
    FORBID_ATTR: ['href', 'action', 'formaction', 'ping', 'target', 'srcset'],
  });
  const styles = css.replace(/<\/style/gi, '\\3c /style');
  return { safe, styles };
}
const previewFile = ({ safe, styles }) => '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><style>' + styles + '</style>' + safe;

function keyboard(container) {
  const prompt = document.createElement('button');
  prompt.type = 'button';
  prompt.className = 'studio-button studio-primary';
  prompt.textContent = 'Focus here and press a key';
  const info = document.createElement('pre');
  info.className = 'studio-output';
  info.setAttribute('aria-live', 'polite');
  const handle = event => {
    if (['Tab', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    info.textContent = JSON.stringify({
      key: event.key, code: event.code, location: event.location, repeat: event.repeat, composing: event.isComposing,
      modifiers: { shift: event.shiftKey, ctrl: event.ctrlKey, alt: event.altKey, meta: event.metaKey, capsLock: event.getModifierState('CapsLock') },
    }, null, 2);
  };
  prompt.addEventListener('keydown', handle);
  container.append(prompt, info);
  return () => prompt.removeEventListener('keydown', handle);
}

function codeImage(input, values) {
  if (!input.trim()) throw new Error('Enter code to render.');
  const lines = splitLines(input);
  if (lines.length > 250) throw new Error('Render at most 250 lines at once.');
  const width = integer(values.width, 360, 2400);
  const size = integer(values.size, 10, 36);
  const lineHeight = Math.ceil(size * 1.55);
  const margin = 34;
  const color = values.theme === 'Light'
    ? { bg: '#e4dfef', panel: '#fff', text: '#1d2030', number: '#6f6e82', strings: '#247a46', keyword: '#65389d', comment: '#606d79', literal: '#8f4806' }
    : { bg: '#201a34', panel: '#171920', text: '#ecedf5', number: '#a2a3b8', strings: '#86df9d', keyword: '#cfacf3', comment: '#adb9c2', literal: '#ffc07e' };
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = size + 'px ui-monospace, Consolas, monospace';
  ctx.font = font;
  const gutter = Math.max(42, ctx.measureText(String(lines.length)).width + 22);
  const tokenPattern = /(\/\/.*|#.*|<!--.*?-->|(["'])(?:\\.|(?!\2).)*\2|\b(?:function|return|const|let|var|class|extends|import|export|async|await|if|else|new|try|catch|throw|def|for|from|in|while)\b|\b(?:true|false|null|undefined|\d+(?:\.\d+)?)\b)/g;
  const display = [];
  for (let i = 0; i < lines.length; i++) {
    const content = lines[i].replaceAll('\t', '    ');
    const tokens = [];
    let offset = 0;
    for (const match of content.matchAll(tokenPattern)) {
      if (offset < match.index) tokens.push([content.slice(offset, match.index), color.text]);
      const token = match[0];
      tokens.push([token, /^['"]/.test(token) ? color.strings : /^(?:\/\/|#|<!--)/.test(token) ? color.comment : /^(?:\d|true|false|null|undefined)/.test(token) ? color.literal : color.keyword]);
      offset = match.index + token.length;
    }
    if (offset < content.length) tokens.push([content.slice(offset), color.text]);
    const available = width - margin * 4 - gutter;
    let row = [], used = 0, first = true;
    function flush() {
      display.push({ row, index: first ? i + 1 : '' });
      row = [];
      used = 0;
      first = false;
    }
    for (const [token, ink] of tokens) {
      for (const char of token) {
        const pixels = ctx.measureText(char).width;
        if (used + pixels > available && row.length) flush();
        const last = row.at(-1);
        if (last && last.ink === ink) last.text += char;
        else row.push({ text: char, ink });
        used += pixels;
      }
    }
    flush();
  }
  const height = display.length * lineHeight + 145;
  if (height > 12000 || width * height > 16000000) throw new Error('Reduce the number of lines or use a wider panel and smaller font.');
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = color.bg;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = color.panel;
  ctx.beginPath();
  ctx.roundRect(margin, margin, width - 2 * margin, height - 2 * margin, 16);
  ctx.fill();
  ['#f16b73', '#eeb950', '#58b985'].forEach((dot, i) => {
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(margin + 27 + i * 18, margin + 24, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = color.number;
  ctx.font = '13px system-ui';
  ctx.fillText(values.caption.slice(0, 80), margin + 92, margin + 29, width - margin * 3 - 92);
  ctx.font = font;
  for (let i = 0; i < display.length; i++) {
    const { row, index } = display[i];
    const y = margin + 62 + i * lineHeight;
    ctx.fillStyle = color.number;
    ctx.fillText(String(index), margin * 2, y);
    let x = margin * 2 + gutter;
    row.forEach(({ text, ink }) => {
      ctx.fillStyle = ink;
      ctx.fillText(text, x, y);
      x += ctx.measureText(text).width;
    });
  }
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve({ blob, filename: 'code.png' }) : reject(new Error('The browser could not encode the screenshot.')), 'image/png'));
}

const playground = (id, title, description, runner, fields, accept) => make('Developer', id, title, description, runner, fields, accept);
export const playgroundTools = [
  {
    id: 'keyboard-tester', title: 'Keyboard Inspector', category: 'Developer', description: 'Inspect key, code, position, repetition and modifier state.',
    mount: keyboard,
  },
  playground('javascript-playground', 'JavaScript Playground', 'Run a local JavaScript snippet and capture its console output or return value.', runSnippet, [], ['.js', '.txt']),
  playground('css-playground', 'CSS Playground', 'Preview CSS against editable HTML in a private browser preview.', (css, values) => {
    const preview = previewHtml(values.markup, css || exampleCss);
    return { ...download(previewFile(preview), 'preview.html', 'text/html'), html: preview.safe, css: preview.styles };
  }, [editor('markup', 'Preview HTML', exampleHtml)], ['.css', '.txt']),
  playground('html-playground', 'HTML / CSS / JS Playground', 'Preview HTML and CSS and run separate JavaScript snippets with local console output.', async (input, values) => {
    const preview = previewHtml(input || exampleHtml, values.css);
    const logs = await runSnippet(values.script);
    const file = download(previewFile(preview), 'preview.html', 'text/html');
    return { ...file, text: logs || file.text, html: preview.safe, css: preview.styles };
  }, [editor('css', 'CSS', exampleCss), editor('script', 'JavaScript console snippet', '')], ['.html', '.htm', '.txt']),
  playground('code-to-image', 'Code to Image', 'Render code as a syntax-colored PNG with a customizable frame.', codeImage, [
    choice('theme', 'Color theme', ['Dark', 'Light']), number('width', 'Image width', 1000, 360, 2400), number('size', 'Font size', 16, 10, 36), field('caption', 'Filename or caption', 'snippet.js'),
  ], ['.js', '.ts', '.py', '.css', '.txt', '.html', '.json', '.sql', '.sh', '.ps1']),
];
