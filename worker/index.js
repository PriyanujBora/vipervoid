const ALIASES = {
  'exif-viewer': 'image-metadata',
  'exif-remover': 'remove-metadata',
  'image-palette': 'color-extractor',
  'gif-maker-media': 'gif-maker',
};

const RECIPES = new Set(['clean-list', 'inspect-clean-link', 'tidy-json']);

const CATEGORIES = new Set([
  'images',
  'pdf',
  'data',
  'developer',
  'text',
  'design',
  'files',
  'utilities',
  'business',
  'social',
  'security',
  'media',
]);

const VIEWS = new Set(['favorites', 'recent', 'settings', 'agents']);

function permanentRedirect(url, pathname, search = '') {
  return new Response(null, {
    status: 308,
    headers: {
      Location: pathname + search,
    },
  });
}

export default {
  async fetch(request, env) {
    const method = request.method;
    if (method !== 'GET' && method !== 'HEAD') {
      return env.ASSETS.fetch(request);
    }

    const url = new URL(request.url);
    if (url.hostname === 'www.vipervoid.com') {
      return permanentRedirect(url, `https://vipervoid.com${url.pathname}`, url.search);
    }
    const aliasMatch = url.pathname.match(/^\/tools\/([a-z0-9-]+)\/?$/);
    if (aliasMatch && Object.hasOwn(ALIASES, aliasMatch[1])) {
      return permanentRedirect(url, `/tools/${ALIASES[aliasMatch[1]]}/`, url.search);
    }

    if (url.pathname === '/') {
      const params = url.searchParams;
      const recipe = params.get('recipe');
      if (recipe && RECIPES.has(recipe)) {
        const step = params.get('step');
        const next = new URLSearchParams();
        if (step) next.set('step', step);
        const search = next.toString() ? `?${next.toString()}` : '';
        return permanentRedirect(url, `/recipes/${recipe}/`, search);
      }

      const rawTool = params.get('tool');
      if (rawTool && /^[a-z0-9-]+$/.test(rawTool)) {
        const canonical = Object.hasOwn(ALIASES, rawTool) ? ALIASES[rawTool] : rawTool;
        const preset = params.get('preset');
        const next = new URLSearchParams();
        if (preset) next.set('preset', preset);
        const search = next.toString() ? `?${next.toString()}` : '';
        return permanentRedirect(url, `/tools/${canonical}/`, search);
      }

      const rawCat = params.get('category');
      if (rawCat) {
        const cat = rawCat.toLowerCase();
        if (CATEGORIES.has(cat)) {
          return permanentRedirect(url, `/categories/${cat}/`);
        }
      }

      const view = params.get('view');
      if (view === 'tools') {
        const cat = params.get('category')?.toLowerCase();
        if (cat && CATEGORIES.has(cat)) {
          return permanentRedirect(url, `/categories/${cat}/`);
        }
        return permanentRedirect(url, '/tools/');
      }
      if (view && VIEWS.has(view)) {
        return permanentRedirect(url, `/${view}/`);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
