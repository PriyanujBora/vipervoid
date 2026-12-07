import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { installNodeShims } from '../src/node/shims.js';
import { specificDescriptions, toolNotes } from '../src/search-copy.js';
import { aliases as toolAliases } from '../src/search-pages.js';
import { integratedTool } from '../src/integrated-editors.js';

installNodeShims();

const rootDir = path.resolve(import.meta.dirname, '..');

const moduleSpecs = [
  { key: 'data/tables', path: '../src/datatools/tables.js', exportName: 'tabularTools' },
  { key: 'data/structured', path: '../src/datatools/structured.js', exportName: 'structuredTools' },
  { key: 'data/security', path: '../src/datatools/security.js', exportName: 'securityTools' },
  { key: 'data/developer', path: '../src/datatools/developer.js', exportName: 'developerTools' },
  { key: 'data/text', path: '../src/datatools/text.js', exportName: 'textTools' },
  { key: 'data/network-address', path: '../src/datatools/network-address.js', exportName: 'networkTools' },
  { key: 'data/developer-workflows', path: '../src/datatools/developer-workflows.js', exportName: 'workflowTools' },
  { key: 'data/playgrounds', path: '../src/datatools/playgrounds.js', exportName: 'playgroundTools' },
  { key: 'everyday/units', path: '../src/everyday/units.js', exportName: 'units' },
  { key: 'everyday/finance', path: '../src/everyday/finance.js', exportName: 'finance' },
  { key: 'everyday/math', path: '../src/everyday/math.js', exportName: 'math' },
  { key: 'everyday/time', path: '../src/everyday/time.js', exportName: 'time' },
  { key: 'everyday/random-codes', path: '../src/everyday/random-codes.js', exportName: 'codes' },
  { key: 'everyday/design', path: '../src/everyday/design.js', exportName: 'design' },
  { key: 'everyday/social', path: '../src/everyday/social.js', exportName: 'social' },
  { key: 'everyday/documents', path: '../src/everyday/documents.js', exportName: 'documents' },
  { key: 'everyday/pdf-security', path: '../src/everyday/pdf-security.js', exportName: 'pdfSecurity' },
  { key: 'files/files', path: '../src/filetools/files.js', exportName: 'fileTools' },
  { key: 'files/images', path: '../src/filetools/images.js', exportName: 'imageTools' },
  { key: 'files/image-extra', path: '../src/filetools/image-extra.js', exportName: 'imageExtra' },
  { key: 'files/media', path: '../src/filetools/media.js', exportName: 'mediaTools' },
  { key: 'files/pdf', path: '../src/filetools/pdf.js', exportName: 'pdfTools' },
  { key: 'files/pdf-extra', path: '../src/filetools/pdf-extra.js', exportName: 'pdfExtra' }
];

const editorGroups = new Map([
  ...['text-analyzer', 'word-counter', 'character-counter', 'reading-time', 'sentence-counter', 'paragraph-counter', 'line-counter']
    .map(id => [id, { kind: 'data/stat' }]),
  ['csv-studio', { kind: 'data/csv' }],
  ['json-studio', { kind: 'data/json' }],
  ['json-formatter', { kind: 'data/json' }],
  ['json-validator', { kind: 'data/json', tab: 'Validate' }],
  ['json-viewer', { kind: 'data/json', tab: 'Tree' }],
  ['json-schema', { kind: 'data/json', tab: 'Schema' }],
  ['markdown-editor', { kind: 'data/md' }],
  ['markdown-preview', { kind: 'data/md' }],
  ['diff-checker', { kind: 'data/diff' }],
  ['json-diff', { kind: 'data/diff', mode: 'JSON (semantic)' }],
  ['text-diff', { kind: 'data/diff' }],
  ['markdown-diff', { kind: 'data/diff' }],
  ['mock-data-generator', { kind: 'data/mock' }],
  ['mock-json', { kind: 'data/mock' }],
  ['mock-csv', { kind: 'data/mock', format: 'CSV' }],
  ...['batch-images', 'batch-resize', 'batch-crop', 'batch-compress', 'batch-rotate', 'batch-convert', 'image-transform']
    .map(id => [id, { kind: 'files/batch' }]),
  ...['text-to-pdf', 'html-to-pdf', 'markdown-to-pdf'].map(id => [id, { kind: 'files/print' }]),
  ['image-resize', { kind: 'files/resize' }],
  ['image-crop', { kind: 'files/crop' }],
  ['gif-maker', { kind: 'files/gif' }],
  ...['photo-editor', 'screenshot-studio', 'image-compress'].map(id => [id, { kind: 'files/image-studio' }]),
  ...['pdf-studio', 'pdf-editor', 'pdf-organizer', 'pdf-reorder', 'pdf-sign', 'pdf-annotate']
    .map(id => [id, { kind: id === 'pdf-editor' ? 'integrated' : 'files/pdf-studio' }]),
  ['pdf-viewer', { kind: 'files/pdf-view', presentation: false }],
  ['pdf-presentation', { kind: 'files/pdf-view', presentation: true }],
  ['pdf-redact', { kind: 'files/redact' }],
  ['pdf-compare', { kind: 'files/compare' }],
  ['zip-tool', { kind: 'files/zip-browse' }],
  ['zip-browser', { kind: 'files/zip-browse' }],
  ['zip-create', { kind: 'files/zip-create' }],
  ['folder-inspector', { kind: 'files/folder' }],
  ['file-size-analyzer', { kind: 'files/folder' }],
  ...['video-inspector', 'video-frames', 'video-thumbnails', 'video-to-gif', 'video-trim', 'video-crop', 'video-compress', 'video-resize', 'video-rotate', 'video-speed', 'video-converter', 'mute-video', 'audio-trimmer', 'audio-inspector', 'audio-waveform', 'audio-volume', 'audio-fade', 'extract-audio']
    .map(id => [id, { kind: 'files/media' }]),
  ...['screen-recorder', 'webcam-recorder', 'voice-recorder'].map(id => [id, { kind: 'files/recorder' }]),
  ['invoice-generator', { kind: 'integrated' }]
]);

const browserOnlyIds = new Set([
  'screen-recorder', 'webcam-recorder', 'voice-recorder', 'webcam-photo',
  'keyboard-tester', 'browser-info', 'pdf-unlock',
  'audio-trimmer', 'audio-inspector', 'audio-waveform', 'audio-volume', 'audio-fade', 'extract-audio',
  'audio-spectrogram', 'audio-speed', 'audio-tempo', 'audio-pitch', 'reverse-audio',
  'normalize-audio', 'remove-silence', 'stereo-to-mono', 'audio-converter', 'audio-joiner',
  'video-inspector', 'video-frames', 'video-thumbnails', 'video-to-gif', 'video-trim',
  'video-crop', 'video-compress', 'video-resize', 'video-rotate', 'video-speed',
  'video-converter', 'mute-video'
]);

function fieldSchema(field) {
  const schema = {
    type: field.type === 'number' ? 'number' : field.type === 'checkbox' ? 'boolean' : 'string',
    title: field.label || field.key
  };
  if (field.value !== undefined) schema.default = field.value;
  if (Array.isArray(field.options) && field.options.length) {
    schema.enum = field.options.map(opt => (typeof opt === 'object' ? opt.value ?? opt.label : opt));
  }
  if (typeof field.min === 'number') schema.minimum = field.min;
  if (typeof field.max === 'number') schema.maximum = field.max;
  if (field.placeholder) schema.description = `Example: ${field.placeholder}`;
  return schema;
}

function inferInputMode(tool) {
  if (tool.id === 'keyboard-tester' || tool.id === 'browser-info') return 'none';
  if (tool.id === 'screen-recorder' || tool.id === 'webcam-recorder' || tool.id === 'voice-recorder' || tool.id === 'webcam-photo') return 'none';
  if (Array.isArray(tool.accept) && tool.accept.length) {
    if (tool.input === 'both' || tool.filesOptional) return 'both';
    return tool.accept.includes('*/*') || /merge|combine|batch|zip-create|archive|contact-sheet|compare|diff/i.test(tool.id)
      ? 'files'
      : 'file';
  }
  if (tool.input === 'none') return 'none';
  if (tool.input === 'both') return 'both';
  if (tool.input === 'text') return 'text';
  if (tool.fields?.length && !/text|parse|format|convert|encode|decode|hash|minify|lint|validate|count|extract|diff|sort|grep|sql|regex|json|csv|xml|yaml|toml|markdown|html/i.test(tool.id)) {
    return tool.fields.some(f => f.type === 'textarea' || f.type === 'text') ? 'optional-text' : 'none';
  }
  return 'text';
}

function formatAcceptList(accept = []) {
  const cleaned = accept
    .map(rule => rule.replace(/^\./, '').toUpperCase())
    .filter(rule => rule !== '*/*' && rule !== '*');
  return [...new Set(cleaned)].slice(0, 6);
}

function enrichDescription(tool, inputMode, runtime) {
  const base = String(tool.description || '').trim().replace(/\.$/, '');
  if (base.length >= 90) return `${base}.`;

  const parts = [base];
  const formats = formatAcceptList(tool.accept);
  const labels = (tool.fields || [])
    .map(f => String(f.label || f.key || '').trim())
    .filter(Boolean)
    .slice(0, 4);

  if (formats.length) {
    parts.push(`Accepts ${formats.join(', ')} files directly on your device`);
  } else if (inputMode === 'text' || inputMode === 'both') {
    parts.push('Processes text input locally in the browser or Node CLI without uploads');
  } else {
    parts.push(`Runs offline on your device in the ${runtime === 'browser' ? 'browser' : 'browser or vipervoid CLI/MCP'}`);
  }

  if (labels.length) {
    parts.push(`Configurable options include ${labels.join(', ')}`);
  } else if (parts.join('. ').length < 90) {
    parts.push('Produces instant downloadable or copyable output with zero server round-trips');
  }

  let out = `${parts.join('. ').replace(/\.\.+/g, '.')}.`;
  if (out.length < 75) {
    out = `${out.slice(0, -1)} for fast local workflows.`;
  }
  return out;
}

function makeCliExample(tool, inputMode, accept) {
  const firstOpt = (tool.fields || []).find(f => f.value !== undefined && f.value !== '');
  const optFlag = firstOpt ? ` --opt ${firstOpt.key}=${JSON.stringify(String(firstOpt.value))}` : '';
  if (inputMode === 'file' || inputMode === 'files') {
    const ext = (accept?.[0] || '.bin').startsWith('.') ? accept[0] : '.png';
    return `vipervoid run ${tool.id} --file input${ext}${optFlag}`;
  }
  if (inputMode === 'none') {
    return `vipervoid run ${tool.id}${optFlag}`;
  }
  if (inputMode === 'both') {
    return `vipervoid run ${tool.id} --text "Sample input"${optFlag}`;
  }
  return `vipervoid run ${tool.id} --text "Hello vipervoid"${optFlag}`;
}

function buildWorkedExample(tool, inputMode) {
  if (tool.id === 'slug-generator') {
    return { input: 'vipervoid Local Utility Kit 2026!', output: 'vipervoid-local-utility-kit-2026' };
  }
  if (inputMode === 'file' || inputMode === 'files') {
    const fmt = formatAcceptList(tool.accept).slice(0, 3).join('/') || 'supported';
    return {
      input: `Select one or more ${fmt} files locally`,
      output: 'Downloadable transformed file or structured report generated on-device'
    };
  }
  const firstField = tool.fields?.[0];
  return {
    input: firstField?.placeholder ? `${firstField.label}: ${firstField.placeholder}` : 'Run directly with default or custom options',
    output: 'Deterministic local output displayed for copy, download, or JSON inspection'
  };
}

async function main() {
  const catalogRaw = JSON.parse(fs.readFileSync(path.join(rootDir, 'docs', 'catalog.json'), 'utf8'));
  const catalogMap = new Map(catalogRaw.map((entry, idx) => [entry.id, { ...entry, order: idx }]));

  const loadedTools = new Map();
  for (const spec of moduleSpecs) {
    const mod = await import(new URL(spec.path, import.meta.url));
    const list = mod[spec.exportName];
    if (!Array.isArray(list)) {
      throw new Error(`Expected array export "${spec.exportName}" in ${spec.path}`);
    }
    for (const tool of list) {
      if (loadedTools.has(tool.id)) {
        throw new Error(`Duplicate tool ID "${tool.id}" found in ${spec.key} and ${loadedTools.get(tool.id).module}`);
      }
      loadedTools.set(tool.id, { tool, module: spec.key });
    }
  }

  // Verify exact parity with docs/catalog.json
  for (const [id] of catalogMap) {
    if (!loadedTools.has(id)) {
      throw new Error(`Tool "${id}" in docs/catalog.json missing from engine modules`);
    }
  }
  for (const [id] of loadedTools) {
    if (!catalogMap.has(id)) {
      throw new Error(`Engine tool "${id}" missing from docs/catalog.json`);
    }
  }

  const orderedEntries = catalogRaw.map(entry => {
    const { tool, module } = loadedTools.get(entry.id);
    const inputMode = inferInputMode(tool);
    const runtime = browserOnlyIds.has(tool.id) ? 'browser' : 'both';
    const editorMeta = editorGroups.get(tool.id) || (typeof tool.mount === 'function' ? { kind: 'module-mount' } : null);
    const shortDescription = String(tool.description || '').trim();
    const note = toolNotes[entry.id] || '';
    const specific = specificDescriptions[entry.id] || '';
    const richDescription = specific || (note && note.length >= 60 ? note : enrichDescription(tool, inputMode, runtime));
    const fields = (tool.fields || []).map(f => ({
      key: f.key,
      label: f.label,
      type: f.type,
      ...(f.value !== undefined ? { value: f.value } : {}),
      ...(f.options ? { options: f.options } : {}),
      ...(typeof f.min === 'number' ? { min: f.min } : {}),
      ...(typeof f.max === 'number' ? { max: f.max } : {}),
      ...(f.step !== undefined ? { step: f.step } : {}),
      ...(f.placeholder ? { placeholder: f.placeholder } : {})
    }));

    const optionsProperties = {};
    const optionAliases = {};
    for (const f of fields) {
      optionsProperties[f.key] = fieldSchema(f);
      optionAliases[f.key.toLowerCase()] = f.key;
      optionAliases[f.key.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()] = f.key;
      optionAliases[f.key.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()] = f.key;
    }

    const categories = entry.categories?.length ? entry.categories : [tool.category];
    const keywords = [...new Set([
      ...tool.id.split('-'),
      ...tool.title.toLowerCase().split(/[^a-z0-9]+/),
      ...categories.map(c => c.toLowerCase()),
      ...(tool.accept || []).map(a => a.replace(/^\./, '').toLowerCase())
    ].filter(Boolean))];

    const uiTool = integratedTool(tool);
    const indexRecord = {
      id: tool.id,
      title: tool.title,
      category: tool.category,
      categories,
      shortDescription: String(uiTool.description || shortDescription).trim(),
      description: uiTool.workspace ? uiTool.description : richDescription,
      module,
      runtime,
      input: tool.input || null,
      inputMode,
      ...(uiTool.accept?.length ? { accept: uiTool.accept } : {}),
      ...(tool.filesOptional ? { filesOptional: true } : {}),
      ...(uiTool.workspace ? { workspace: uiTool.workspace } : {}),
      ...(!uiTool.workspace && fields.length ? { fields } : {}),
      ...(editorMeta ? { editor: editorMeta } : {}),
      ...(note ? { usageNote: note } : {}),
      example: buildWorkedExample(tool, inputMode),
      cliExample: makeCliExample(tool, inputMode, tool.accept)
    };

    const agentRecord = {
      id: tool.id,
      title: tool.title,
      category: tool.category,
      categories,
      description: richDescription,
      module,
      runtime,
      inputMode,
      ...(tool.accept?.length ? { accept: tool.accept } : {}),
      keywords,
      inputSchema: {
        type: 'object',
        properties: {
          ...(inputMode === 'file' || inputMode === 'files' || inputMode === 'both'
            ? {
                files: {
                  type: 'array',
                  items: { type: 'string' },
                  description: `Local file paths (${formatAcceptList(tool.accept).join(', ') || 'any format'})`
                }
              }
            : {}),
          ...(inputMode === 'text' || inputMode === 'optional-text' || inputMode === 'both'
            ? {
                text: { type: 'string', description: 'Text input string' }
              }
            : {}),
          ...(Object.keys(optionsProperties).length
            ? {
                options: {
                  type: 'object',
                  properties: optionsProperties,
                  additionalProperties: false
                }
              }
            : {})
        }
      },
      optionAliases,
      cliExample: indexRecord.cliExample
    };

    return { indexRecord, agentRecord };
  });

  const shortDescriptions = orderedEntries.filter(e => e.indexRecord.description.length < 60);
  if (shortDescriptions.length > 0) {
    throw new Error(`Found ${shortDescriptions.length} tool descriptions under 60 chars`);
  }

  const genDir = path.join(rootDir, 'src', 'generated');
  fs.mkdirSync(genDir, { recursive: true });
  fs.writeFileSync(
    path.join(genDir, 'tool-index.json'),
    JSON.stringify({
      version: 1,
      brand: 'vipervoid',
      count: orderedEntries.length,
      aliases: toolAliases,
      tools: orderedEntries.map(e => e.indexRecord)
    })
  );

  fs.writeFileSync(
    path.join(genDir, 'agent-catalog.json'),
    JSON.stringify({
      version: 1,
      brand: 'vipervoid',
      count: orderedEntries.length,
      browserOnlyCount: orderedEntries.filter(e => e.agentRecord.runtime === 'browser').length,
      nodeCount: orderedEntries.filter(e => e.agentRecord.runtime === 'both').length,
      aliases: toolAliases,
      tools: orderedEntries.map(e => e.agentRecord)
    }, null, 2)
  );

  // Sync skill well-known bundle + SHA-256 index
  const skillSrc = path.join(rootDir, 'skills', 'vipervoid', 'SKILL.md');
  const skillBuf = fs.readFileSync(skillSrc);
  const skillDigest = `sha256:${crypto.createHash('sha256').update(skillBuf).digest('hex')}`;
  const wellKnownDir = path.join(rootDir, 'public', '.well-known', 'agent-skills', 'vipervoid');
  fs.mkdirSync(wellKnownDir, { recursive: true });
  fs.writeFileSync(path.join(wellKnownDir, 'SKILL.md'), skillBuf);
  fs.writeFileSync(
    path.join(rootDir, 'public', '.well-known', 'agent-skills', 'index.json'),
    JSON.stringify({
      $schema: 'https://agentskills.io/schemas/v0.2.0/discovery.json',
      skills: [
        {
          name: 'vipervoid',
          type: 'skill-md',
          description: 'Run 542 local file, PDF, image, SVG, data, developer, and unit utilities offline via the vipervoid CLI or MCP server.',
          url: '/.well-known/agent-skills/vipervoid/SKILL.md',
          digest: skillDigest
        }
      ]
    }, null, 2) + '\n'
  );

  // Generate public/llms.txt (concise sitemap for agents)
  const categories = [...new Set(orderedEntries.map(e => e.indexRecord.category))];
  const llmsLines = [
    '# vipervoid',
    '',
    '> Local-first utility workbench of 542 tools for files, PDFs, images, SVG, data transforms, cryptography, code formatting, and unit conversions. All execution happens on the user device.',
    '',
    '## Agent Interfaces',
    '',
    '- [Agent Integration & CLI/MCP Guide](/agents/): Install commands, progressive MCP server setup (`stdio` and streamable HTTP), and schema conventions.',
    '- [Agent Skills Discovery](/.well-known/agent-skills/index.json): RFC 8615 / Agent Skills v0.2.0 manifest with SHA-256 digest.',
    '- [Full Tool Catalog](/tools/): Interactive filterable directory of all 542 tools.',
    '',
    '## CLI & MCP Usage',
    '',
    '- Search tools cleanly without loading 542 schemas: `vipervoid find "<query>"` or MCP `find_tools`',
    '- Inspect JSON schema & defaults before executing: `vipervoid info <tool-id>` or MCP `describe_tools`',
    '- Execute locally on device: `vipervoid run <tool-id> --file input.pdf --opt ...` or MCP `run_tool`',
    '',
    '## Categories',
    '',
    ...categories.map(cat => {
      const subset = orderedEntries.filter(e => e.indexRecord.category === cat);
      const featured = subset.slice(0, 5).map(e => `[${e.indexRecord.title}](/tools/${e.indexRecord.id}/)`).join(', ');
      return `- **${cat}** (${subset.length} tools): ${featured}`;
    }),
    ''
  ];
  fs.writeFileSync(path.join(rootDir, 'public', 'llms.txt'), llmsLines.join('\n'));

  console.log(`Built catalog index: ${orderedEntries.length} tools (${orderedEntries.filter(e => e.agentRecord.runtime === 'both').length} Node+Browser, ${orderedEntries.filter(e => e.agentRecord.runtime === 'browser').length} Browser-only), 0 descriptions < 60 chars, skill digest ${skillDigest.slice(0, 20)}...`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
