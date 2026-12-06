import { recipes, samples } from "./samples.js";

export const categoryDescriptions = {
  Images:
    "Resize, crop, compress and convert images. Edit a photo or apply one set of changes to a batch of files.",
  PDF: "Merge, split, reorder and redact PDF pages. Extract text, inspect a document or convert it to another format.",
  Data: "Inspect tables and structured data. Clean CSV files, query JSON and convert between formats while keeping the source on your device.",
  Developer:
    "Format code, compare text, test expressions and inspect structured data in your browser.",
  Text: "Count words, clean lists, change case and transform pasted text. Copy the result or save a new file.",
  Design:
    "Check color contrast, build gradients and shadows, inspect fonts and export design assets.",
  Files:
    "Inspect local files and folders, compare file contents and create or open ZIP archives.",
  Utilities:
    "Convert units, calculate dates, run timers and solve everyday arithmetic.",
  Business:
    "Create invoices and other business documents, calculate loan schedules and check financial figures.",
  Social:
    "Prepare social images, format captions and make graphics sized for their destination.",
  Security:
    "Inspect file hashes, generate passwords and work with encryption locally in your browser.",
  Media:
    "Trim video and audio, extract frames, generate tones and record media with your browser.",
};
const personal = {
  favorites: "Favorites",
  recent: "Recent activity",
  settings: "Settings",
};
const categoryNames = Object.keys(categoryDescriptions);
export const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function routePath(view, key) {
  if (view === "home") return "/";
  if (view === "tool") return "/tools/" + key + "/";
  if (view === "tools")
    return key ? "/categories/" + key.toLowerCase() + "/" : "/tools/";
  if (view === "recipe") return "/recipes/" + key + "/";
  if (view === "agents") return "/agents/";
  return "/" + view + "/";
}
export const aliases = {
  "exif-viewer": "image-metadata",
  "exif-remover": "remove-metadata",
  "image-palette": "color-extractor",
  "gif-maker-media": "gif-maker",
};
export function readRoute(url, named) {
  const params = url.searchParams;
  const path = url.pathname.replace(/\/index\.html$/, "/").replace(/\/$/, "");
  const legacy = !path;
  if (path === "/agents") return { view: "agents" };
  const recipe = legacy
    ? params.get("recipe")
    : path.match(/^\/recipes\/([a-z0-9-]+)$/)?.[1];
  if (Object.hasOwn(recipes, recipe)) {
    const steps = recipes[recipe].steps,
      step = Math.max(0, steps.indexOf(params.get("step")));
    return { view: "tool", recipe, step, id: steps[step] };
  }
  const rawId = legacy
    ? params.get("tool")
    : path.match(/^\/tools\/([a-z0-9-]+)$/)?.[1];
  const id = aliases[rawId] ?? rawId;
  if (named.has(id)) {
    const preset = params.get("preset");
    return {
      view: "tool",
      id,
      aliasFrom: aliases[rawId] ? rawId : undefined,
      preset: samples[id]?.id === preset ? preset : undefined,
    };
  }
  if (legacy && (params.has("recipe") || params.has("tool")))
    return { view: "not-found" };
  const key = legacy
    ? params.get("category")
    : path.match(/^\/categories\/([a-z]+)$/)?.[1];
  const category = categoryNames.find(
    (name) => name.toLowerCase() === key?.toLowerCase(),
  );
  if (
    path === "/tools" ||
    category ||
    (legacy && params.get("view") === "tools")
  )
    return { view: "tools", category: category || "" };
  const view = legacy ? params.get("view") : path.slice(1);
  if (Object.hasOwn(personal, view)) return { view };
  return { view: legacy ? "home" : "not-found" };
}
export function canonicalPath(state) {
  return state.recipe
    ? routePath("recipe", state.recipe)
    : routePath(state.view, state.id || state.category);
}
export function searchPath(state) {
  return !state.recipe && state.view === "tool" && aliases[state.id]
    ? routePath("tool", aliases[state.id])
    : canonicalPath(state);
}
function toolDescription(t) {
  return t.usageNote || t.description || t.shortDescription || "";
}
export function pageInfo(state, named) {
  if (state.recipe) {
    const recipe = recipes[state.recipe];
    return {
      heading: recipe.title,
      title: recipe.title + " | vipervoid",
      description:
        "Run " +
        recipe.steps.map((id) => named.get(id).title).join(" and then ") +
        " locally on your device or via the vipervoid CLI and MCP server.",
      index: true,
    };
  }
  if (state.view === "tool") {
    const t = named.get(state.id);
    return {
      heading: t.title,
      title: t.title + " | vipervoid",
      description: toolDescription(t),
      index: true,
    };
  }
  if (state.view === "tools") {
    const heading = state.category
      ? state.category + " tools"
      : "All local tools";
    return {
      heading,
      title: heading + " | vipervoid",
      description:
        categoryDescriptions[state.category] ||
        "Browse 540+ local tools for PDFs, images, data, text, code, audio and video. Run in your browser, CLI, or local MCP server.",
      index: true,
    };
  }
  if (state.view === "agents") {
    return {
      heading: "Local AI agents with vipervoid (MCP, CLI & Skills)",
      title: "AI agents on vipervoid — local MCP server, CLI & skills | vipervoid",
      description:
        "Give Claude Code, OpenCode, Gemini CLI, Codex, and Cursor local access to 500+ tools in under 1,200 tokens with vipervoid MCP and CLI.",
      index: true,
    };
  }
  if (state.view === "home")
    return {
      heading: "Private local tools for files, code, and agents",
      title: "vipervoid | Private local tools for files, code, and agents",
      description:
        "Drop a file or paste text to run compatible PDF, image, data, and developer tools locally — in your browser, CLI, or MCP server.",
      index: true,
    };
  const heading = personal[state.view] || "Page not found";
  return {
    heading,
    title: heading + " | vipervoid",
    description: heading + " in the vipervoid local workspace.",
    index: false,
  };
}

export function usageNote(idOrTool) {
  return typeof idOrTool === "object" ? idOrTool?.usageNote || "" : "";
}
export function breadcrumbs(state, named) {
  const trail = [["vipervoid", "/"]];
  if (state.view === "home") return trail;
  if (state.view === "tool" && !state.recipe) {
    const tool = named.get(state.id),
      category = tool.categories[0];
    trail.push([category + " tools", routePath("tools", category)]);
  } else if (state.view === "tools" && state.category)
    trail.push(["All local tools", "/tools/"]);
  trail.push([pageInfo(state, named).heading, canonicalPath(state)]);
  return trail;
}
export function structuredData(state, named, origin) {
  if (!origin || !pageInfo(state, named).index) return null;
  if (state.view === "home")
    return {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "vipervoid",
      url: origin + "/",
    };
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs(state, named).map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: origin + path,
    })),
  };
}
