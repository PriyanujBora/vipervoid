import { evalQuickJsSnippet } from './playground-eval.js';

self.onmessage = async ({ data: code }) => {
  self.postMessage({ text: await evalQuickJsSnippet(code) });
};
