export function executeRegex({ input, pattern, flags, replacement, group, operation }) {
  if (!pattern) throw new Error('Enter a regular expression pattern.');
  const regular = new RegExp(pattern, flags);
  if (operation === 'split') return input.split(regular, 10001).join('\n');
  if (operation === 'replace') return input.replace(regular, replacement);
  const global = regular.global ? regular : new RegExp(regular.source, regular.flags + 'g');
  const matches = [];
  for (const match of input.matchAll(global)) {
    if (matches.length >= 10000) throw new Error('There are more than 10,000 matches. Use a smaller input or narrower pattern.');
    const result = { index: match.index, match: match[0], groups: match.slice(1), named: match.groups };
    matches.push(operation === 'extract' ? (Number.isInteger(Number(group)) ? match[Number(group)] : match.groups?.[group]) ?? '' : result);
    if (operation === 'match' && !regular.global) break;
  }
  return operation === 'extract' ? matches.join('\n') : JSON.stringify({ matches: matches.length, results: matches }, null, 2);
}
