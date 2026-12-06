const DEFAULT_MAX_TOKENS = 6000;
const CHARS_PER_TOKEN = 4;

function trimString(str, maxChars) {
  if (str.length <= maxChars) return str;
  const omitted = str.length - maxChars;
  return `${str.slice(0, maxChars)}\n... [truncated ${omitted} chars; save to a file or narrow query for full output]`;
}

function shrinkValue(value, budgetChars, depth = 0) {
  if (value === null || value === undefined || typeof value === 'number' || typeof value === 'boolean') {
    return { value, truncated: false };
  }
  if (typeof value === 'string') {
    const cap = Math.max(256, budgetChars);
    if (value.length <= cap) return { value, truncated: false };
    return { value: trimString(value, cap), truncated: true };
  }
  if (Array.isArray(value)) {
    const out = [];
    let truncated = false;
    let remaining = budgetChars;
    const itemCap = Math.max(120, Math.floor(budgetChars / Math.max(1, Math.min(value.length, 25))));
    for (let i = 0; i < value.length; i++) {
      if (remaining < 120 && out.length > 0) {
        truncated = true;
        out.push({ _truncated: true, omittedItems: value.length - i, totalItems: value.length });
        break;
      }
      const res = shrinkValue(value[i], Math.min(itemCap, remaining), depth + 1);
      if (res.truncated) truncated = true;
      out.push(res.value);
      remaining -= JSON.stringify(res.value).length + 2;
    }
    return { value: out, truncated };
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value);
    const out = {};
    let truncated = false;
    let remaining = budgetChars;
    const perKeyCap = Math.max(200, Math.floor(budgetChars / Math.max(1, entries.length)));
    for (const [k, v] of entries) {
      if (remaining < 100 && Object.keys(out).length > 0) {
        out._truncatedKeys = true;
        truncated = true;
        break;
      }
      const res = shrinkValue(v, Math.min(perKeyCap, remaining), depth + 1);
      if (res.truncated) truncated = true;
      out[k] = res.value;
      remaining -= JSON.stringify(res.value).length + k.length + 6;
    }
    return { value: out, truncated };
  }
  return { value: String(value), truncated: false };
}

export function truncateJsonPayload(payload, maxTokens = DEFAULT_MAX_TOKENS) {
  const maxChars = Math.max(1024, Math.floor(maxTokens * CHARS_PER_TOKEN));
  const raw = JSON.stringify(payload);
  if (raw.length <= maxChars) {
    return { data: payload, text: raw, truncated: false, approxTokens: Math.ceil(raw.length / CHARS_PER_TOKEN) };
  }

  let budget = Math.floor(maxChars * 0.85);
  let shrunk = shrinkValue(payload, budget);
  let serialized = JSON.stringify(shrunk.value);

  if (serialized.length > maxChars) {
    budget = Math.floor(maxChars * 0.45);
    shrunk = shrinkValue(payload, budget);
    serialized = JSON.stringify(shrunk.value);
  }

  return {
    data: shrunk.value,
    text: serialized,
    truncated: true,
    approxTokens: Math.ceil(serialized.length / CHARS_PER_TOKEN)
  };
}
