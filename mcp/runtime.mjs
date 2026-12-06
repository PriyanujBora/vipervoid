import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { File } from 'node:buffer';
import { installNodeShims } from '../src/node/shims.js';
import { loadModuleTools } from '../src/tool-loader.js';

installNodeShims();

const rootDir = path.resolve(import.meta.dirname, '..');
const agentCatalogPath = path.join(rootDir, 'src', 'generated', 'agent-catalog.json');

const mimeByExt = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  json: 'application/json',
  csv: 'text/csv',
  tsv: 'text/tab-separated-values',
  txt: 'text/plain',
  md: 'text/markdown',
  html: 'text/html',
  xml: 'application/xml',
  yaml: 'application/yaml',
  yml: 'application/yaml',
  zip: 'application/zip',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4'
};

let catalogCache = null;

export function loadAgentCatalog() {
  if (!catalogCache) {
    const raw = JSON.parse(fs.readFileSync(agentCatalogPath, 'utf8'));
    const byId = new Map(raw.tools.map(t => [t.id, t]));
    catalogCache = { ...raw, byId };
  }
  return catalogCache;
}

export function resolveToolMeta(idOrAlias) {
  const catalog = loadAgentCatalog();
  const key = String(idOrAlias || '').trim();
  const canonical = catalog.aliases?.[key] || key;
  return catalog.byId.get(canonical) || null;
}

export function findTools({ query = '', category = '', ext = '', runtime = '', limit = 10 } = {}) {
  const catalog = loadAgentCatalog();
  const q = String(query || '').toLowerCase().trim();
  const terms = q.split(/[\s,]+/).filter(Boolean);
  const catFilter = String(category || '').toLowerCase().trim();
  const extNorm = String(ext || '').toLowerCase().trim().replace(/^\./, '');
  const cap = Math.min(30, Math.max(1, Number(limit) || 10));

  const scored = [];
  for (const t of catalog.tools) {
    if (catFilter && t.category.toLowerCase() !== catFilter && !t.categories.some(c => c.toLowerCase() === catFilter)) {
      continue;
    }
    if (runtime && t.runtime !== runtime) continue;
    if (extNorm) {
      const accepts = (t.accept || []).map(a => a.toLowerCase());
      const mime = mimeByExt[extNorm] || '';
      const ok = accepts.some(a => a === '*/*' || a === `.${extNorm}` || (mime && (a === mime || a === `${mime.split('/')[0]}/*`)));
      if (!ok) continue;
    }

    let score = terms.length ? 0 : 1;
    if (terms.length) {
      const titleLower = t.title.toLowerCase();
      const descLower = t.description.toLowerCase();
      if (t.id === q) score += 50;
      for (const term of terms) {
        if (t.id === term) score += 18;
        else if (t.id.includes(term)) score += 9;
        if (titleLower.includes(term)) score += 7;
        if (t.keywords.includes(term)) score += 5;
        if (t.category.toLowerCase().includes(term)) score += 4;
        if (descLower.includes(term)) score += 2;
      }
    }
    if (score > 0) scored.push({ t, score });
  }

  scored.sort((a, b) => b.score - a.score || a.t.id.localeCompare(b.t.id));
  const matches = scored.slice(0, cap).map(({ t }) => ({
    id: t.id,
    title: t.title,
    category: t.category,
    runtime: t.runtime,
    inputMode: t.inputMode,
    ...(t.accept ? { accept: t.accept } : {}),
    description: t.description.slice(0, 140)
  }));

  return {
    ok: true,
    totalMatches: scored.length,
    returned: matches.length,
    matches
  };
}

export function describeTools({ ids = [] } = {}) {
  const list = Array.isArray(ids) ? ids : [ids];
  if (!list.length) {
    return {
      ok: false,
      code: 'INVALID_ARGS',
      message: 'Pass at least one tool ID in `ids`.',
      hint: 'Call find_tools first to discover tool IDs.'
    };
  }
  const results = [];
  const missing = [];
  for (const rawId of list.slice(0, 10)) {
    const meta = resolveToolMeta(rawId);
    if (!meta) missing.push(rawId);
    else {
      results.push({
        id: meta.id,
        title: meta.title,
        category: meta.category,
        runtime: meta.runtime,
        description: meta.description,
        inputMode: meta.inputMode,
        ...(meta.accept ? { accept: meta.accept } : {}),
        inputSchema: meta.inputSchema,
        cliExample: meta.cliExample
      });
    }
  }
  return {
    ok: results.length > 0,
    tools: results,
    ...(missing.length ? { unknownIds: missing, hint: 'Verify IDs with find_tools.' } : {})
  };
}

function readLocalFileAsWebFile(filePath) {
  const resolved = path.resolve(String(filePath));
  if (!fs.existsSync(resolved)) {
    const err = new Error(`Input file not found: ${resolved}`);
    err.code = 'FILE_NOT_FOUND';
    throw err;
  }
  const stat = fs.statSync(resolved);
  if (!stat.isFile()) {
    const err = new Error(`Path is not a file: ${resolved}`);
    err.code = 'INVALID_FILE';
    throw err;
  }
  const buf = fs.readFileSync(resolved);
  const ext = path.extname(resolved).slice(1).toLowerCase();
  const type = mimeByExt[ext] || 'application/octet-stream';
  return new File([buf], path.basename(resolved), { type, lastModified: Math.floor(stat.mtimeMs) });
}

function normalizeOptions(meta, rawOptions = {}) {
  const normalized = {};
  const props = meta.inputSchema?.properties?.options?.properties || {};
  for (const [key, prop] of Object.entries(props)) {
    if (prop.default !== undefined) normalized[key] = prop.default;
  }
  const aliases = meta.optionAliases || {};
  for (const [k, rawVal] of Object.entries(rawOptions || {})) {
    const targetKey = props[k] ? k : aliases[k.toLowerCase()];
    if (!targetKey) {
      const validKeys = Object.keys(props);
      const err = new Error(`Unknown option "${k}" for "${meta.id}".`);
      err.code = 'UNKNOWN_OPTION';
      err.hint = validKeys.length
        ? `Valid option keys: ${validKeys.join(', ')}`
        : 'This tool takes no options.';
      throw err;
    }
    const spec = props[targetKey];
    let val = rawVal;
    if (spec.type === 'number' && typeof val !== 'number') {
      const num = Number(val);
      if (Number.isNaN(num)) {
        const err = new Error(`Option "${targetKey}" must be a number (got ${JSON.stringify(rawVal)}).`);
        err.code = 'INVALID_OPTION_TYPE';
        err.hint = `Expected number${spec.minimum !== undefined ? ` >= ${spec.minimum}` : ''}${spec.maximum !== undefined ? ` <= ${spec.maximum}` : ''}.`;
        throw err;
      }
      val = num;
    } else if (spec.type === 'boolean' && typeof val !== 'boolean') {
      if (val === 'true' || val === '1' || val === 1) val = true;
      else if (val === 'false' || val === '0' || val === 0) val = false;
      else {
        const err = new Error(`Option "${targetKey}" must be a boolean.`);
        err.code = 'INVALID_OPTION_TYPE';
        err.hint = 'Use true or false.';
        throw err;
      }
    } else if (spec.type === 'string' && typeof val !== 'string') {
      val = String(val);
    }

    if (spec.enum && !spec.enum.includes(val)) {
      const ciMatch = spec.enum.find(e => String(e).toLowerCase() === String(val).toLowerCase());
      if (ciMatch !== undefined) {
        val = ciMatch;
      } else {
        const err = new Error(`Invalid value "${val}" for option "${targetKey}".`);
        err.code = 'INVALID_OPTION_ENUM';
        err.hint = `Allowed values: ${spec.enum.join(', ')}`;
        throw err;
      }
    }
    normalized[targetKey] = val;
  }
  return normalized;
}

async function persistBlob(blob, preferredName, requestedOutPath) {
  const buf = Buffer.from(await blob.arrayBuffer());
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const safeName = path.basename(preferredName || 'output.bin').replace(/[<>:"/\\|?*]+/g, '_');

  let outFile;
  if (requestedOutPath) {
    const resolved = path.resolve(String(requestedOutPath));
    const looksLikeDir = fs.existsSync(resolved) && fs.statSync(resolved).isDirectory();
    outFile = looksLikeDir ? path.join(resolved, safeName) : resolved;
  } else {
    const tempRoot = path.join(os.tmpdir(), 'vipervoid-outputs');
    fs.mkdirSync(tempRoot, { recursive: true });
    outFile = path.join(tempRoot, `${sha256.slice(0, 10)}-${safeName}`);
  }

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, buf);

  return {
    outputPath: outFile,
    filename: path.basename(outFile),
    mime: blob.type || mimeByExt[path.extname(outFile).slice(1).toLowerCase()] || 'application/octet-stream',
    bytes: buf.length,
    sha256
  };
}

export async function runTool({ id, files = [], file = null, text = '', options = {}, outputPath = '' } = {}, extraFileObjects = []) {
  const meta = resolveToolMeta(id);
  if (!meta) {
    return {
      ok: false,
      code: 'UNKNOWN_TOOL',
      message: `Tool "${id}" does not exist.`,
      hint: 'Call find_tools with keywords to find a matching vipervoid tool ID.'
    };
  }

  if (meta.runtime === 'browser') {
    return {
      ok: false,
      code: 'BROWSER_ONLY_TOOL',
      id: meta.id,
      message: `Tool "${meta.id}" requires browser hardware, audio/video decoding, or interactive DOM APIs (${meta.runtime}).`,
      hint: `Open /tools/${meta.id}/ in the vipervoid browser app to use this tool interactively.`,
      expectedSchema: meta.inputSchema
    };
  }

  try {
    const values = normalizeOptions(meta, options);
    const filePaths = [...(file ? [file] : []), ...(Array.isArray(files) ? files : [])].filter(Boolean);
    const webFiles = [...extraFileObjects, ...filePaths.map(readLocalFileAsWebFile)];

    const modMap = await loadModuleTools(meta.module);
    const live = modMap.get(meta.id);
    if (!live || typeof live.run !== 'function') {
      return {
        ok: false,
        code: 'NO_RUNNER',
        id: meta.id,
        message: `Tool "${meta.id}" is interactive-only and has no headless runner.`,
        hint: `Open /tools/${meta.id}/ in the browser app.`
      };
    }

    const res = await live.run({
      files: webFiles,
      text: String(text ?? ''),
      values
    });

    if (!res || res.error) {
      return {
        ok: false,
        code: 'EXECUTION_REJECTED',
        id: meta.id,
        message: res?.error || 'Tool returned no output.',
        hint: 'Check `expectedSchema` and verify inputs/options.',
        expectedSchema: meta.inputSchema
      };
    }

    const artifacts = [];
    if (res.blob) {
      artifacts.push(await persistBlob(res.blob, res.filename || `${meta.id}.bin`, outputPath));
    }
    if (Array.isArray(res.downloads)) {
      for (const item of res.downloads) {
        if (item?.blob) {
          artifacts.push(await persistBlob(item.blob, item.name || item.filename || 'output.bin', artifacts.length === 0 ? outputPath : ''));
        }
      }
    }

    return {
      ok: true,
      id: meta.id,
      ...(res.text !== undefined && res.text !== '' ? { text: res.text } : {}),
      ...(res.summary ? { summary: res.summary } : {}),
      ...(res.filename && !artifacts.length ? { filename: res.filename } : {}),
      ...(artifacts.length ? { files: artifacts } : {}),
      ...(res.rows ? { rows: res.rows } : {}),
      ...(res.headers ? { headers: res.headers } : {})
    };
  } catch (err) {
    return {
      ok: false,
      code: typeof err.code === 'string' ? err.code : 'EXECUTION_ERROR',
      id: meta.id,
      message: err.message || String(err),
      hint: err.hint || 'Check your input file paths, text format, or options against expectedSchema.',
      expectedSchema: meta.inputSchema
    };
  }
}

export async function runPipeline({ steps = [], outputPath = '' } = {}) {
  if (!Array.isArray(steps) || !steps.length) {
    return {
      ok: false,
      code: 'INVALID_PIPELINE',
      message: 'Provide a non-empty `steps` array.',
      hint: 'Each step needs { id, text?, files?, options? }.'
    };
  }
  if (steps.length > 15) {
    return {
      ok: false,
      code: 'PIPELINE_TOO_LONG',
      message: 'Pipelines are capped at 15 steps.',
      hint: 'Split very large workflows into smaller pipelines.'
    };
  }

  let carryText = '';
  let carryFiles = [];
  const stepResults = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i] || {};
    const isLast = i === steps.length - 1;
    const stepFiles = Array.isArray(step.files) && step.files.length ? step.files : carryFiles;
    const stepText = step.text !== undefined ? step.text : carryText;
    const result = await runTool({
      id: step.id,
      files: stepFiles,
      text: stepText,
      options: step.options || step.opt || {},
      outputPath: isLast ? (step.outputPath || outputPath) : ''
    });

    if (!result.ok) {
      return {
        ok: false,
        code: 'PIPELINE_STEP_FAILED',
        failedStepIndex: i,
        failedTool: step.id,
        error: result,
        completedSteps: stepResults
      };
    }

    stepResults.push({
      step: i,
      id: result.id,
      ...(result.summary ? { summary: result.summary } : {}),
      ...(result.files ? { files: result.files } : {}),
      ...(isLast && result.text !== undefined ? { text: result.text } : {})
    });

    carryText = result.text !== undefined ? result.text : carryText;
    carryFiles = result.files?.length ? result.files.map(f => f.outputPath) : carryFiles;
  }

  const last = stepResults[stepResults.length - 1];
  return {
    ok: true,
    stepsCompleted: stepResults.length,
    final: last,
    trace: stepResults.map(({ step, id, summary, files }) => ({ step, id, summary, files }))
  };
}
