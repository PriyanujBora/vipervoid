import { textAnalysis } from "./text-statistics.js";
self.onmessage = ({ data }) => {
  try {
    self.postMessage({
      version: data.version,
      report: JSON.parse(textAnalysis(data.text, data.options).text),
    });
  } catch (e) {
    self.postMessage({ version: data.version, error: e.message });
  }
};
