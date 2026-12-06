import { executeRegex } from './regex-operations.js';

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ text: executeRegex(data) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
