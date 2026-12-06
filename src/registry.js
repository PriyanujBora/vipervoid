import catalog from "../docs/catalog.json" with { type: "json" };
import { tools as files } from "./filetools/index.js";
import { tools as everyday } from "./everyday/index.js";
import { tools as data } from "./datatools/index.js";
import { integratedTool } from "./integrated-editors.js";

const processors = new Map();
for (const tool of [...data, ...everyday, ...files]) {
  if (processors.has(tool.id)) throw new Error("Duplicate processor registration: " + tool.id);
  processors.set(tool.id, tool);
}

const categoryName = (name) =>
  name === "pdf" ? "PDF" : name[0].toUpperCase() + name.slice(1);

export const tools = catalog.flatMap((entry) => {
  const tool = processors.get(entry.id);
  if (!tool) return [];
  return [{ ...integratedTool(tool), categories: entry.categories.map(categoryName) }];
});
