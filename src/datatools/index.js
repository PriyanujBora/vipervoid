import { tabularTools } from './tables.js';
import { structuredTools } from './structured.js';
import { securityTools } from './security.js';
import { developerTools } from './developer.js';
import { textTools } from './text.js';
import { networkTools } from './network-address.js';
import { workflowTools } from './developer-workflows.js';
import { playgroundTools } from './playgrounds.js';
import { lazyMount } from '../lazy-mount.js';

const studio = (editor, ...options) => lazyMount(() => import('./studios.js').then(module => (root, context) => module[editor](root, context, ...options)));

const mounts = {
  ...Object.fromEntries(['text-analyzer','word-counter','character-counter','reading-time','sentence-counter','paragraph-counter','line-counter'].map(id => [id, lazyMount(() => import('./statistics-editor.js').then(module => module.statisticsEditor(id)))])),
  'csv-studio': studio('mountCsvStudio'),
  'json-studio': studio('mountJsonStudio'),
  'json-formatter': studio('mountJsonStudio'),
  'json-validator': studio('mountJsonStudio', 'Validate'),
  'json-viewer': studio('mountJsonStudio', 'Tree'),
  'json-schema': studio('mountJsonStudio', 'Schema'),
  'markdown-editor': studio('mountMarkdownEditor'),
  'markdown-preview': studio('mountMarkdownEditor'),
  'diff-checker': studio('mountDiff'),
  'json-diff': studio('mountDiff', 'JSON (semantic)'),
  'text-diff': studio('mountDiff'),
  'markdown-diff': studio('mountDiff'),
  'mock-data-generator': studio('mountMockData'),
  'mock-json': studio('mountMockData'),
  'mock-csv': studio('mountMockData', 'CSV'),
};
export const tools = [...tabularTools, ...structuredTools, ...securityTools, ...developerTools, ...textTools, ...networkTools, ...workflowTools, ...playgroundTools]
  .map(tool => mounts[tool.id] ? { ...tool, mount: mounts[tool.id] } : tool);
