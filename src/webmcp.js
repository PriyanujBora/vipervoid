let registered = false;

export function initWebMcp({ loadCatalog, loadTool }) {
  if (registered || typeof navigator === 'undefined') return;
  const ctx = navigator.modelContext;
  if (!ctx || typeof ctx.registerTool !== 'function') return;
  registered = true;

  try {
    ctx.registerTool({
      name: 'vipervoid_find_tools',
      description: 'Search vipervoid local tools by keyword, category, or file extension without loading schemas.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Task keywords or tool name' },
          limit: { type: 'number', description: 'Maximum matches (default 8)' }
        },
        required: ['query']
      },
      async execute({ query = '', limit = 8 }) {
        const { tools } = await loadCatalog();
        const terms = String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
        const hits = tools
          .map(t => {
            const hay = `${t.id} ${t.title} ${t.category} ${t.shortDescription || t.description}`.toLowerCase();
            const score = terms.reduce((s, term) => s + (hay.includes(term) ? (t.id.includes(term) ? 3 : 1) : 0), 0);
            return { tool: t, score };
          })
          .filter(x => x.score > 0 || !terms.length)
          .sort((a, b) => b.score - a.score)
          .slice(0, Math.min(25, Math.max(1, Number(limit) || 8)))
          .map(({ tool: t }) => ({
            id: t.id,
            title: t.title,
            category: t.category,
            inputMode: t.inputMode,
            accept: t.accept || [],
            description: t.shortDescription || t.description
          }));
        return { content: [{ type: 'text', text: JSON.stringify({ matches: hits }) }] };
      }
    });

    ctx.registerTool({
      name: 'vipervoid_run_tool',
      description: 'Execute a vipervoid text/data/math/code utility on-device in the current browser session.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Canonical vipervoid tool ID (e.g. slug-generator)' },
          text: { type: 'string', description: 'Text input string for the tool' },
          options: { type: 'object', description: 'Key/value map of tool options' }
        },
        required: ['id']
      },
      async execute({ id, text = '', options = {} }) {
        const tool = await loadTool(id);
        if (!tool || typeof tool.run !== 'function') {
          return {
            content: [{ type: 'text', text: JSON.stringify({ ok: false, code: 'UNKNOWN_TOOL', message: `Tool "${id}" not found.` }) }]
          };
        }
        const values = Object.fromEntries((tool.fields || []).map(f => [f.key, f.value]));
        Object.assign(values, options || {});
        const result = await tool.run({ files: [], text: String(text || ''), values });
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              ok: true,
              id: tool.id,
              text: result?.text ?? null,
              summary: result?.summary ?? null,
              filename: result?.filename ?? null,
              hasBinaryBlob: Boolean(result?.blob)
            })
          }]
        };
      }
    });
  } catch {
    // WebMCP is optional Chrome/Edge progressive enhancement; ignore trial API mismatches.
  }
}
