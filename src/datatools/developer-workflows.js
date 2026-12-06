import { base64Bytes, choice, download, field, hex, integer, make, number, present, splitLines, utf8 } from './shared.js';

const tool = (id, title, description, run, fields = [], input = 'both', accept = ['.txt']) => ({
  ...make('Developer', id, title, description, run, fields, input === 'both' ? accept : []), input,
});
const textarea = (key, label, value = '') => field(key, label, value, 'textarea');
const httpMethod = choice('method', 'HTTP method', ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']);
const requestHeaders = textarea('headers', 'Request headers, one Name: value per line');
const requestBody = textarea('body', 'Request body');
const requestFields = [httpMethod, requestHeaders, requestBody];

function requestUrl(value) {
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Use a complete HTTP(S) URL without embedded credentials.');
  return url.href;
}
function validateHeader(name, value) {
  if (!/^[!#$%&'*+.^_\u0060|~0-9A-Za-z-]+$/.test(name) || /[\r\n\0]/.test(value)) throw new Error('Invalid HTTP header: ' + name);
  return [name, value];
}
function headersOf(lines) {
  return splitLines(lines).filter(line => line.trim()).map(line => {
    const first = line.indexOf(':');
    if (first <= 0) throw new Error('Write headers as Name: value.');
    return validateHeader(line.slice(0, first).trim(), line.slice(first + 1).trim());
  });
}
function makeRequest(url, values) {
  return { url: requestUrl(url), method: values.method, headers: headersOf(values.headers), body: values.body };
}

const quote = text => "'" + text.replaceAll("'", "'\"'\"'") + "'";
const js = value => JSON.stringify(value, null, 2);
function requestCode(request, target) {
  const { url, method, headers, body } = request;
  const entries = [];
  if (target === 'cURL') {
    entries.push('curl', '--request', quote(method), '--url', quote(url));
    for (const [name, value] of headers) entries.push('--header', quote(name + ': ' + value));
    if (body) entries.push('--data-raw', quote(body));
    return entries.join(' ');
  }
  if (target === 'HTTPie') {
    entries.push('http', '--ignore-stdin', method, quote(url));
    for (const [name, value] of headers) entries.push(quote(name + ':' + value));
    if (body) entries.push('--raw', quote(body));
    return entries.join(' ');
  }
  if (target === 'fetch()') {
    if (body && ['GET', 'HEAD'].includes(method)) throw new Error('Fetch forbids a body on GET and HEAD requests.');
    const options = { method, ...(headers.length ? { headers } : {}), ...(body ? { body } : {}) };
    return 'const response = await fetch(' + js(url) + ', ' + js(options) + ');\nconsole.log(await response.text());';
  }
  if (target === 'Axios') {
    return String.raw`import axios from 'axios';` + '\n\nconst response = await axios(' + js({
      url, method, ...(headers.length ? { headers: Object.fromEntries(headers) } : {}), ...(body ? { data: body } : {}),
    }) + ');\nconsole.log(response.data);';
  }
  if (target === 'Python') {
    return 'import requests\n\nresponse = requests.request(' + js(method) + ', ' + js(url) +
      (headers.length ? ', headers=' + js(Object.fromEntries(headers)) : '') + (body ? ', data=' + js(body) + '.encode("utf-8")' : '') + ')\nprint(response.text)';
  }
  if (target === 'Go') {
    const goHeaders = headers.map(([key, value]) => '  req.Header.Add(' + js(key) + ', ' + js(value) + ')').join('\n');
    const imports = body ? '\n  "strings"' : '';
    // JSON escapes U+2028/U+2029 as literal characters, which Go allows in quoted UTF-8 strings.
    return 'package main\n\nimport (\n  "fmt"\n  "io"\n  "net/http"' + imports + '\n)\n\nfunc main() {\n' +
      '  req, err := http.NewRequest(' + js(method) + ', ' + js(url) + ', ' + (body ? 'strings.NewReader(' + js(body) + ')' : 'nil') + ')\n' +
      '  if err != nil { panic(err) }\n' + (goHeaders ? goHeaders + '\n' : '') +
      '  res, err := http.DefaultClient.Do(req)\n  if err != nil { panic(err) }\n  defer res.Body.Close()\n' +
      '  data, err := io.ReadAll(res.Body)\n  if err != nil { panic(err) }\n  fmt.Println(string(data))\n}\n';
  }
  if (target === 'PHP') {
    const php = value => "'" + value.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'";
    const phpHeaders = headers.map(([key, value]) => php(key + ': ' + value)).join(', ');
    return '<?php\n$ch = curl_init(' + php(url) + ');\ncurl_setopt_array($ch, [\n' +
      '    CURLOPT_RETURNTRANSFER => true,\n    CURLOPT_CUSTOMREQUEST => ' + php(method) + ',\n' +
      (headers.length ? '    CURLOPT_HTTPHEADER => [' + phpHeaders + '],\n' : '') +
      (body ? '    CURLOPT_POSTFIELDS => ' + php(body) + ',\n' : '') + ']);\n$response = curl_exec($ch);\nif ($response === false) { throw new RuntimeException(curl_error($ch)); }\necho $response;\n';
  }
  throw new Error('Unknown code target.');
}

function shellWords(text) {
  const words = [];
  let current = '', active = false, mark = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '\\' && mark !== "'") {
      const later = text[++i];
      if (later === undefined) throw new Error('The command ends with an incomplete escape.');
      if (later === '\r' && text[i + 1] === '\n') i++;
      else if (later !== '\n') {
        active = true;
        current += mark === '"' && !['"', '\\', '$', '\u0060'].includes(later) ? '\\' + later : later;
      }
    } else if (mark) {
      if (char === mark) mark = '';
      else current += char;
    } else if (char === "'" || char === '"') {
      active = true;
      mark = char;
    } else if (/\s/.test(char)) {
      if (active) { words.push(current); current = ''; active = false; }
    } else {
      active = true;
      current += char;
    }
  }
  if (mark) throw new Error('The command contains an unterminated quote.');
  if (active) words.push(current);
  return words;
}

function parseCurl(input) {
  const args = shellWords(input.trim());
  if (!['curl', 'curl.exe'].includes(args.shift())) throw new Error('Start with a cURL command.');
  let url, method, body = '', dataMode = false;
  const headers = [];
  for (let i = 0; i < args.length; i++) {
    const argument = args[i];
    let [key, attached] = argument.startsWith('--') ? [argument.split('=')[0], argument.includes('=') ? argument.slice(argument.indexOf('=') + 1) : undefined] : [argument, undefined];
    if (/^-[XHdu].+/.test(key)) { attached = key.slice(2); key = key.slice(0, 2); }
    const next = () => {
      const value = attached ?? args[++i];
      if (value === undefined) throw new Error(key + ' requires a value.');
      return value;
    };
    if (['-X', '--request'].includes(key)) method = next().toUpperCase();
    else if (['-H', '--header'].includes(key)) headers.push(...headersOf(next()));
    else if (['-d', '--data', '--data-raw', '--data-binary', '--json'].includes(key)) {
      const part = next();
      if (part.startsWith('@') && key !== '--data-raw') throw new Error('Inline the request body before converting file-based cURL options.');
      if (key === '--json' && !headers.some(([header]) => header.toLowerCase() === 'content-type')) headers.push(['Content-Type', 'application/json'], ['Accept', 'application/json']);
      body += (body ? '&' : '') + part;
      dataMode = true;
    } else if (['-I', '--head'].includes(key)) method = 'HEAD';
    else if (key === '--url') url = next();
    else if (['-u', '--user'].includes(key)) {
      const raw = next();
      const bytes = utf8(raw.includes(':') ? raw : raw + ':');
      headers.push(['Authorization', 'Basic ' + btoa(String.fromCharCode(...bytes))]);
    } else if (['-s', '--silent', '-S', '--show-error', '-i', '--include', '--compressed'].includes(key)) continue;
    else if (!argument.startsWith('-') && !url) url = argument;
    else throw new Error('This converter does not support cURL option ' + key + '.');
  }
  if (!url) throw new Error('The cURL command must include a URL.');
  method ??= dataMode ? 'POST' : 'GET';
  if (!/^[A-Z]+$/.test(method)) throw new Error('The HTTP method is invalid.');
  return { url: requestUrl(url), method, headers, body };
}

function mockHttp(input, v) {
  const request = makeRequest(input, v);
  if (v.operation === 'Request') return download(js(request), 'request.json', 'application/json');
  if (!v.mock.trim()) throw new Error('Paste a mock HTTP response with a status line, optional headers and a blank line before the body.');
  const source = v.mock.replace(/\r\n/g, '\n');
  const cut = source.indexOf('\n\n');
  const [status, ...headers] = (cut < 0 ? source : source.slice(0, cut)).split('\n');
  const line = /^HTTP\/\d(?:\.\d)?\s+([1-5]\d{2})(?:\s+(.*))?$/.exec(status);
  if (!line) throw new Error('Start the mock response with a status line such as HTTP/1.1 200 OK.');
  const body = cut < 0 ? '' : source.slice(cut + 2);
  const responseHeaders = headersOf(headers.join('\n'));
  const contentType = responseHeaders.find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? '';
  let parsed = body;
  if (/\b(?:json|\+json)\b/i.test(contentType)) {
    try { parsed = JSON.parse(body); } catch {}
  }
  return download(js({ request, response: { status: Number(line[1]), reason: line[2] ?? '', headers: responseHeaders, bytes: utf8(body).length, body: parsed } }), 'mock-http.json', 'application/json');
}

const branchTypes = ['feature', 'fix', 'chore', 'docs', 'refactor', 'test', 'release'];
const commitTypes = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];
const gitExamples = {
  'git status': 'Show tracked and untracked changes.',
  'git diff': 'Show unstaged modifications.',
  'git diff --cached': 'Show changes staged for the next commit.',
  'git switch -c new-branch': 'Create and switch to a new branch.',
  'git add -p': 'Review and stage changes one hunk at a time.',
  'git restore --staged <path>': 'Unstage changes and retain edits in the worktree.',
  'git commit -m "message"': 'Create a commit from staged changes.',
  'git log --oneline --graph --all': 'Inspect the commit graph and branch history.',
  'git fetch': 'Update remote tracking refs.',
  'git pull --ff-only': 'Update the branch when a fast-forward is possible.',
  'git push -u origin <branch>': 'Publish a branch and configure its upstream.',
  'git revert <commit>': 'Commit a reversal of an existing change.',
  'git stash push -u': 'Temporarily store tracked and untracked work.',
  'git stash pop': 'Restore the latest stashed edits.',
  'git bisect start': 'Begin finding the commit that introduced a behavior.',
};
const ignore = {
  Node: ['node_modules/', 'coverage/', 'dist/', '*.log', '.env', '.env.*', '!.env.example'],
  'Next.js': ['.next/', 'out/', '.vercel/', 'next-env.d.ts', '*.tsbuildinfo'],
  Python: ['__pycache__/', '*.py[cod]', '.pytest_cache/', '.venv/', 'venv/', '*.egg-info/', 'build/', 'dist/'],
  Go: ['*.exe', '*.test', '*.out', 'coverage.out', 'vendor/'],
  Rust: ['target/', '*.rs.bk'],
  Java: ['*.class', '*.jar', 'target/', '.gradle/', 'build/'],
  VisualStudio: ['.vs/', '[Bb]in/', '[Oo]bj/', '*.user', '*.suo'],
  VSCode: ['.vscode/*', '!.vscode/extensions.json', '!.vscode/settings.json'],
  JetBrains: ['.idea/', '*.iml'],
  macOS: ['.DS_Store', '.AppleDouble', '._*'],
  Windows: ['Thumbs.db', 'Desktop.ini', '$RECYCLE.BIN/'],
  Linux: ['*~', '.fuse_hidden*', '.directory', '.Trash-*'],
};

function githubUrl(input) {
  const raw = input.trim();
  const ssh = /^git@github\.com:([\w-]+)\/([\w.-]+?)(?:\.git)?$/.exec(raw);
  const url = new URL(ssh ? 'https://github.com/' + ssh[1] + '/' + ssh[2] : raw);
  if (url.hostname !== 'github.com' || url.protocol !== 'https:') throw new Error('Enter a GitHub repository URL or Git SSH address.');
  const [owner, repoName, action, ref, ...tail] = url.pathname.split('/').filter(Boolean);
  const repo = repoName?.replace(/\.git$/, '');
  if (!owner || !repo) throw new Error('The URL must contain an owner and repository.');
  const base = 'https://github.com/' + owner + '/' + repo;
  const fileMode = action === 'blob' || action === 'tree';
  return present({ owner, repo, kind: action ?? 'repository', ref: fileMode ? ref ?? null : null, path: fileMode ? tail.join('/') : null,
    repository: base, httpsClone: base + '.git', sshClone: 'git@github.com:' + owner + '/' + repo + '.git',
    raw: action === 'blob' && ref && tail.length ? 'https://raw.githubusercontent.com/' + [owner, repo, ref, ...tail].join('/') : null,
    archive: ref && fileMode ? base + '/archive/' + ref + '.zip' : null });
}

function parseSemver(input, semver) {
  const version = semver.parse(input.trim());
  if (!version) throw new Error('Enter a valid semantic version such as 1.2.3 or 1.2.3-beta.1.');
  return { version: version.version, major: version.major, minor: version.minor, patch: version.patch, prerelease: version.prerelease, build: version.build };
}

async function calculator(input, values) {
  const { default: semver } = await import('semver');
  const version = parseSemver(input, semver);
  const increments = ['major', 'minor', 'patch', 'premajor', 'preminor', 'prepatch', 'prerelease'];
  const comparison = values.compare.trim();
  if (comparison && !semver.valid(comparison)) throw new Error('The comparison version is invalid.');
  if (values.range && !semver.validRange(values.range)) throw new Error('The npm version range is invalid.');
  return present({ ...version, compare: comparison ? semver.compare(version.version, comparison) : null,
    satisfies: values.range ? semver.satisfies(version.version, values.range) : null,
    next: Object.fromEntries(increments.map(type => [type, semver.inc(version.version, type, values.prerelease || undefined)])) });
}

async function cron(input, v) {
  const text = input.trim();
  if (!text) throw new Error('Enter a cron expression.');
  const { CronExpressionParser } = await import('cron-parser');
  const expression = CronExpressionParser.parse(text, { tz: v.zone.trim() || 'UTC', ...(v.start.trim() ? { currentDate: v.start.trim() } : {}) });
  return present({ expression: text, timeZone: v.zone.trim() || 'UTC', fields: expression.fields.stringify(),
    upcoming: expression.take(integer(v.count, 1, 100)).map(next => next.toISOString()) });
}

function htmlMinify(input) {
  const KEEP = /<(pre|textarea|script|style|code)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--\s*\[if[^\]]*][\s\S]*?<!\s*\[endif\]\s*-->/gi;
  let previous = 0, output = '';
  const collapse = text => text.replace(/<!--[\s\S]*?-->/g, '');
  for (const block of input.matchAll(KEEP)) {
    output += collapse(input.slice(previous, block.index)) + block[0];
    previous = block.index + block[0].length;
  }
  return download((output + collapse(input.slice(previous))).trim(), 'minified.html', 'text/html');
}

const _unused = null;

export const workflowTools = [
  tool('cron-helper', 'Cron Expression Helper', 'Parse a cron expression and list its next executions in an IANA time zone.', cron, [field('zone', 'Time zone', 'UTC'), field('start', 'Start date/time (optional)'), number('count', 'Executions', 10, 1, 100)], 'text'),
  tool('http-client', 'HTTP Client', 'Compose and export an HTTP request or inspect a pasted mock response locally.', mockHttp, [choice('operation', 'Operation', ['Request', 'Inspect mock response']), ...requestFields, textarea('mock', 'Mock HTTP response')], 'text'),
  ...[['curl-generator', 'cURL Generator', 'cURL'], ['fetch-generator', 'fetch() Code Generator', 'fetch()'], ['axios-generator', 'Axios Code Generator', 'Axios'],
    ['httpie-generator', 'HTTPie Command Generator', 'HTTPie']].map(([id, title, target]) => tool(id, title, 'Generate a request example from a URL, method, headers and body.', (input, v) => requestCode(makeRequest(input, v), target), requestFields, 'text')),
  tool('curl-converter', 'cURL Converter', 'Parse an inline cURL command and generate a request in another language.', (input, v) => requestCode(parseCurl(input), v.target),
    [choice('target', 'Language', ['fetch()', 'Axios', 'Python', 'Go', 'PHP', 'HTTPie', 'cURL'])], 'text'),
  tool('git-commands', 'Git Command Reference', 'Find common Git commands and their behavior.', input => {
    const filter = input.trim().toLowerCase();
    return Object.entries(gitExamples).filter(entry => entry.join(' ').toLowerCase().includes(filter)).map(([key, value]) => key + '\n  ' + value).join('\n\n');
  }, [], 'text'),
  tool('gitignore-generator', 'Gitignore Generator', 'Combine common ignore patterns by ecosystem, tooling and operating system.', (input, v) => {
    const names = v.templates.split(',').map(name => name.trim()).filter(Boolean);
    const ignored = new Set();
    const chunks = [];
    for (const name of names) {
      const key = Object.keys(ignore).find(key => key.toLowerCase() === name.toLowerCase());
      if (!key) throw new Error('Unknown template "' + name + '". Use: ' + Object.keys(ignore).join(', '));
      const lines = ignore[key].filter(rule => !ignored.has(rule) && ignored.add(rule));
      if (lines.length) chunks.push('# ' + key + '\n' + lines.join('\n'));
    }
    if (input.trim()) chunks.push('# Custom patterns\n' + input.trim());
    return download(chunks.join('\n\n') + '\n', '.gitignore');
  }, [field('templates', 'Comma-separated templates', 'Node, VSCode, macOS, Windows')], 'text'),
  tool('conventional-commit', 'Conventional Commit Builder', 'Build a conventional commit with scope, body and breaking note.', (input, v) => {
    const description = input.trim();
    if (!description || /[\r\n]/.test(description)) throw new Error('Enter a one-line commit description.');
    if (v.scope && /[()\r\n]/.test(v.scope)) throw new Error('Use a scope without parentheses or newlines.');
    return v.type + (v.scope.trim() ? '(' + v.scope.trim() + ')' : '') + (v.breaking.trim() ? '!' : '') + ': ' + description +
      (v.body.trim() ? '\n\n' + v.body.trim() : '') + (v.breaking.trim() ? '\n\nBREAKING CHANGE: ' + v.breaking.trim() : '');
  }, [choice('type', 'Commit type', commitTypes), field('scope', 'Scope'), textarea('body', 'Body'), textarea('breaking', 'Breaking change description')], 'text'),
  tool('git-branch-name', 'Git Branch Name Generator', 'Generate a Git branch name from a ticket and short description.', (input, v) => {
    const slug = input.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    if (!slug) throw new Error('Enter a brief branch description.');
    const ticket = v.ticket.trim().replace(/[^a-z0-9-]+/gi, '-').replace(/^-|-$/g, '');
    return v.type + '/' + (ticket ? ticket + '-' : '') + slug;
  }, [choice('type', 'Branch type', branchTypes), field('ticket', 'Ticket ID')], 'text'),
  tool('semver-parser', 'SemVer Parser', 'Parse version components, prerelease identifiers and build metadata.', async input => {
    const { default: semver } = await import('semver');
    return present(parseSemver(input, semver));
  }, [], 'text'),
  tool('semver-calculator', 'SemVer Calculator', 'Compare releases, calculate increments and test npm version ranges.', calculator, [field('compare', 'Comparison version'), field('range', 'npm version range'), field('prerelease', 'Prerelease identifier', 'beta')], 'text'),
  tool('github-url-parser', 'GitHub URL Parser', 'Parse repository URLs and generate clone, raw and archive links.', githubUrl, [], 'text'),
  tool('html-minifier', 'HTML Minifier', 'Remove HTML comments and surrounding whitespace while preserving embedded source and visible spacing.', htmlMinify, [], 'both', ['.html', '.htm', '.txt']),
  tool('css-minifier', 'CSS Minifier', 'Minify CSS with a parser, preserving string literals and values.', async input => {
    const { minify } = await import('csso');
    return download(minify(input, { restructure: false }).css, 'minified.css', 'text/css');
  }, [], 'both', ['.css', '.txt']),
];
