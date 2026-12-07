import { searchPath, pageInfo, structuredData } from "./search-pages.js";

export function updateSearchHead(state, named, origin) {
  const info = pageInfo(state, named);
  const url = origin + searchPath(state);
  function attr(tag, select, name, key, valAttr, value) {
    let el = document.head.querySelector(select);
    if (!value) {
      el?.remove();
      return;
    }
    if (!el) {
      el = document.createElement(tag);
      el.setAttribute(name, key);
      document.head.append(el);
    }
    if (el.getAttribute(valAttr) !== value) el.setAttribute(valAttr, value);
  }
  function meta(name, value, property = false) {
    const key = property ? "property" : "name";
    attr(
      "meta",
      "meta[" + key + '="' + name + '"]',
      key,
      name,
      "content",
      value,
    );
  }
  document.title = info.title;
  meta("description", info.description);
  meta(
    "robots",
    origin && info.index
      ? "index,follow,max-image-preview:large"
      : "noindex,follow",
  );
  meta("og:type", "website", true);
  meta("og:site_name", "vipervoid", true);
  meta("og:title", info.title, true);
  meta("og:description", info.description, true);
  meta("og:url", origin && info.index ? url : "", true);
  meta("og:image", origin ? origin + "/og-card.png" : "", true);
  meta("og:image:alt", origin ? "vipervoid local utility workbench" : "", true);
  meta("twitter:card", origin ? "summary_large_image" : "summary");
  meta("twitter:image", origin ? origin + "/og-card.png" : "");
  attr(
    "link",
    'link[rel="canonical"]',
    "rel",
    "canonical",
    "href",
    origin && info.index ? url : "",
  );
  const data = structuredData(state, named, origin);
  let script = document.querySelector("#search-schema");
  if (!data) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "search-schema";
    document.head.append(script);
  }
  script.textContent = JSON.stringify(data);
}
