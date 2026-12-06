let catalogPromise = null;
const moduleCache = new Map();

const moduleImporters = {
  'data/tables': () => import('./datatools/tables.js').then(m => m.tabularTools),
  'data/structured': () => import('./datatools/structured.js').then(m => m.structuredTools),
  'data/security': () => import('./datatools/security.js').then(m => m.securityTools),
  'data/developer': () => import('./datatools/developer.js').then(m => m.developerTools),
  'data/text': () => import('./datatools/text.js').then(m => m.textTools),
  'data/network-address': () => import('./datatools/network-address.js').then(m => m.networkTools),
  'data/developer-workflows': () => import('./datatools/developer-workflows.js').then(m => m.workflowTools),
  'data/playgrounds': () => import('./datatools/playgrounds.js').then(m => m.playgroundTools),
  'everyday/units': () => import('./everyday/units.js').then(m => m.units),
  'everyday/finance': () => import('./everyday/finance.js').then(m => m.finance),
  'everyday/math': () => import('./everyday/math.js').then(m => m.math),
  'everyday/time': () => import('./everyday/time.js').then(m => m.time),
  'everyday/random-codes': () => import('./everyday/random-codes.js').then(m => m.codes),
  'everyday/design': () => import('./everyday/design.js').then(m => m.design),
  'everyday/social': () => import('./everyday/social.js').then(m => m.social),
  'everyday/documents': () => import('./everyday/documents.js').then(m => m.documents),
  'everyday/pdf-security': () => import('./everyday/pdf-security.js').then(m => m.pdfSecurity),
  'files/files': () => import('./filetools/files.js').then(m => m.fileTools),
  'files/images': () => import('./filetools/images.js').then(m => m.imageTools),
  'files/image-extra': () => import('./filetools/image-extra.js').then(m => m.imageExtra),
  'files/media': () => import('./filetools/media.js').then(m => m.mediaTools),
  'files/pdf': () => import('./filetools/pdf.js').then(m => m.pdfTools),
  'files/pdf-extra': () => import('./filetools/pdf-extra.js').then(m => m.pdfExtra)
};

export function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = import('./generated/tool-index.json').then(mod => {
      const data = mod.default || mod;
      const byId = new Map(data.tools.map(t => [t.id, t]));
      return {
        tools: data.tools,
        byId,
        aliases: data.aliases || {}
      };
    });
  }
  return catalogPromise;
}

export function getBootstrappedTool(id) {
  if (typeof document === 'undefined') return null;
  const el = document.getElementById('vipervoid-bootstrap');
  if (!el) return null;
  try {
    const parsed = JSON.parse(el.textContent || 'null');
    if (parsed && parsed.id === id) return parsed;
  } catch {}
  return null;
}

export function loadModuleTools(moduleKey) {
  if (!moduleImporters[moduleKey]) {
    return Promise.reject(new Error(`Unknown tool module: ${moduleKey}`));
  }
  if (!moduleCache.has(moduleKey)) {
    moduleCache.set(
      moduleKey,
      moduleImporters[moduleKey]().then(list => new Map(list.map(t => [t.id, t])))
    );
  }
  return moduleCache.get(moduleKey);
}

async function resolveMount(tool, editorMeta, moduleKey) {
  if (!editorMeta) return tool.mount;
  const kind = editorMeta.kind;

  if (kind === 'module-mount') return tool.mount;

  if (kind === 'integrated') {
    return async (root, ctx) => {
      const { integratedTool } = await import('./integrated-editors.js');
      return integratedTool(tool).mount(root, ctx);
    };
  }

  if (kind === 'data/stat') {
    return async (root, ctx) => {
      const { statisticsEditor } = await import('./datatools/statistics-editor.js');
      return statisticsEditor(tool.id)(root, ctx);
    };
  }
  if (kind === 'data/csv') {
    return async (root, ctx) => {
      const { mountCsvStudio } = await import('./datatools/studios.js');
      return mountCsvStudio(root, ctx);
    };
  }
  if (kind === 'data/json') {
    return async (root, ctx) => {
      const { mountJsonStudio } = await import('./datatools/studios.js');
      return mountJsonStudio(root, ctx, editorMeta.tab || 'Raw');
    };
  }
  if (kind === 'data/md') {
    return async (root, ctx) => {
      const { mountMarkdownEditor } = await import('./datatools/studios.js');
      return mountMarkdownEditor(root, ctx);
    };
  }
  if (kind === 'data/diff') {
    return async (root, ctx) => {
      const { mountDiff } = await import('./datatools/studios.js');
      return mountDiff(root, ctx, editorMeta.mode || 'Text / code');
    };
  }
  if (kind === 'data/mock') {
    return async (root, ctx) => {
      const { mountMockData } = await import('./datatools/studios.js');
      return mountMockData(root, ctx, editorMeta.format || 'JSON');
    };
  }

  if (kind === 'files/batch') {
    return async (root, ctx) => {
      const { batchEditor } = await import('./filetools/batch-workspace.js');
      return batchEditor(tool)(root, ctx);
    };
  }
  if (kind === 'files/print') {
    return async (root, ctx) => {
      const { printTool } = await import('./filetools/print-source.js');
      return printTool(tool)(root, ctx);
    };
  }
  if (kind === 'files/resize') {
    return async (root, ctx) => {
      const { resizeEditor } = await import('./filetools/resize-workspace.js');
      return resizeEditor(tool)(root, ctx);
    };
  }
  if (kind === 'files/crop') {
    return async (root, ctx) => {
      const { imageCropWorkspace } = await import('./filetools/image-crop-workspace.js');
      return imageCropWorkspace(tool)(root, ctx);
    };
  }
  if (kind === 'files/gif') {
    return async (root, ctx) => {
      const { gifWorkspace } = await import('./filetools/gif-workspace.js');
      return gifWorkspace(tool)(root, ctx);
    };
  }
  if (kind === 'files/image-studio') {
    return async (root, ctx) => {
      const { imageStudio } = await import('./filetools/studio.js');
      return imageStudio(tool)(root, ctx);
    };
  }
  if (kind === 'files/pdf-studio') {
    return async (root, ctx) => {
      const { pageStudio } = await import('./filetools/studio.js');
      return pageStudio(tool.id)(root, ctx);
    };
  }
  if (kind === 'files/pdf-view') {
    return async (root, ctx) => {
      const { pdfView } = await import('./filetools/studio.js');
      return pdfView(Boolean(editorMeta.presentation))(root, ctx);
    };
  }
  if (kind === 'files/redact') {
    return async (root, ctx) => {
      const { secureRedaction } = await import('./filetools/redaction.js');
      return secureRedaction(tool)(root, ctx);
    };
  }
  if (kind === 'files/compare') {
    return async (root, ctx) => {
      const { comparisonWorkspace } = await import('./filetools/pdf-comparison.js');
      return comparisonWorkspace()(root, ctx);
    };
  }
  if (kind === 'files/zip-browse') {
    return async (root, ctx) => {
      const { archiveBrowser } = await import('./filetools/archive.js');
      return archiveBrowser()(root, ctx);
    };
  }
  if (kind === 'files/zip-create') {
    return async (root, ctx) => {
      const { archiveCreator } = await import('./filetools/archive.js');
      return archiveCreator()(root, ctx);
    };
  }
  if (kind === 'files/folder') {
    return async (root, ctx) => {
      const { folderWorkspace } = await import('./filetools/folder.js');
      return folderWorkspace(tool.id)(root, ctx);
    };
  }
  if (kind === 'files/media') {
    return async (root, ctx) => {
      const [{ mediaWorkspace }, modMap] = await Promise.all([
        import('./filetools/media-workspace.js'),
        loadModuleTools(moduleKey)
      ]);
      return mediaWorkspace(tool, [...modMap.values()])(root, ctx);
    };
  }
  if (kind === 'files/recorder') {
    return async (root, ctx) => {
      const { recordingWorkspace } = await import('./filetools/recorder-workspace.js');
      return recordingWorkspace(tool.id)(root, ctx);
    };
  }

  return tool.mount;
}

export async function loadTool(idOrMeta) {
  let meta = typeof idOrMeta === 'string' ? getBootstrappedTool(idOrMeta) : idOrMeta;
  if (!meta) {
    const catalog = await loadCatalog();
    const resolvedId = catalog.aliases[idOrMeta] || idOrMeta;
    meta = catalog.byId.get(resolvedId);
  }
  if (!meta) return null;

  const modMap = await loadModuleTools(meta.module);
  const live = modMap.get(meta.id);
  if (!live) return null;

  const mount = await resolveMount(live, meta.editor, meta.module);
  return {
    ...meta,
    ...live,
    ...(meta.workspace ? { workspace: true, accept: meta.accept, fields: [] } : {}),
    description: meta.description || live.description,
    shortDescription: meta.shortDescription || live.description,
    ...(mount ? { mount } : {})
  };
}
