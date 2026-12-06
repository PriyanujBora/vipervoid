import { parseTable, tabularTools } from './tables.js';
import { structuredTools } from './structured.js';

self.onmessage = async ({ data }) => {
  try {
    if (data.id === 'parse-csv') {
      self.postMessage({ result: parseTable(data.text, data.values.inputDelimiter) });
      return;
    }
    const tool = [...tabularTools, ...structuredTools].find(tool => tool.id === data.id);
    self.postMessage({ result: await tool.run(data) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
