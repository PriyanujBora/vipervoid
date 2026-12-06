import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');

assert.ok(fs.existsSync(dist), 'dist/ missing — run npm run build first');

// 1. Verify bundle budget on /tools/slug-generator/
const slugHtml = fs.readFileSync(path.join(dist, 'tools', 'slug-generator', 'index.html'), 'utf8');
const entryMatch = slugHtml.match(/<script\s+type="module"[^>]*\ssrc="([^"]+)"/);
assert.ok(entryMatch, 'Slug generator entry module script tag missing');
const entryRel = entryMatch[1].replace(/^\//, '');
const entryBytes = fs.readFileSync(path.join(dist, entryRel));
const entryGz = zlib.gzipSync(entryBytes);
console.log(`Entry script (${entryRel}): ${(entryBytes.length / 1024).toFixed(1)} KB raw, ${(entryGz.length / 1024).toFixed(1)} KB gz`);
assert.ok(entryBytes.length < 65 * 1024, `Entry raw size ${(entryBytes.length / 1024).toFixed(1)} KB exceeds 65 KB budget`);
assert.ok(entryGz.length < 22 * 1024, `Entry gz size ${(entryGz.length / 1024).toFixed(1)} KB exceeds 22 KB budget`);

// 2. Verify AI crawler robots.txt rules
const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
for (const bot of ['Googlebot', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Applebot']) {
  assert.ok(robots.includes(`User-agent: ${bot}\nAllow: /`), `robots.txt missing Allow: / for ${bot}`);
}

// 3. Verify /.well-known/agent-skills/index.json SHA-256 integrity
const skillIndexPath = path.join(dist, '.well-known', 'agent-skills', 'index.json');
assert.ok(fs.existsSync(skillIndexPath), 'Missing dist/.well-known/agent-skills/index.json');
const skillIndex = JSON.parse(fs.readFileSync(skillIndexPath, 'utf8'));
assert.ok(Array.isArray(skillIndex.skills) && skillIndex.skills.length >= 1, 'Agent skills list empty');
for (const entry of skillIndex.skills) {
  const skillFile = path.join(dist, entry.url.replace(/^\//, ''));
  assert.ok(fs.existsSync(skillFile), `Missing skill file ${entry.url}`);
  const actualDigest = `sha256:${crypto.createHash('sha256').update(fs.readFileSync(skillFile)).digest('hex')}`;
  assert.equal(entry.digest, actualDigest, `Digest mismatch for ${entry.url}`);
}

// 4. Verify /llms.txt and /agents/
const llms = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8');
assert.ok(llms.startsWith('# vipervoid') && !/jellykit/i.test(llms), 'llms.txt malformed or mentions legacy brand');
const agentsHtml = fs.readFileSync(path.join(dist, 'agents', 'index.html'), 'utf8');
assert.ok(agentsHtml.includes('find_tools') || agentsHtml.includes('vipervoid mcp'), '/agents/ missing agent instructions');

// 5. Audit all 542 tool pages for rich descriptions, SoftwareApplication JSON-LD, bootstrap JSON, zero legacy brand leakage
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src', 'generated', 'tool-index.json'), 'utf8'));
assert.equal(catalog.tools.length, 542, `Expected 542 tools, got ${catalog.tools.length}`);

let minDesc = Infinity;
for (const tool of catalog.tools) {
  const htmlPath = path.join(dist, 'tools', tool.id, 'index.html');
  assert.ok(fs.existsSync(htmlPath), `Missing static HTML for /tools/${tool.id}/`);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
  assert.ok(descMatch, `Missing meta description on /tools/${tool.id}/`);
  minDesc = Math.min(minDesc, descMatch[1].length);
  assert.ok(descMatch[1].length >= 60, `Description under 60 chars on /tools/${tool.id}/: ${descMatch[1]}`);
  assert.ok(html.includes('SoftwareApplication'), `Missing SoftwareApplication schema on /tools/${tool.id}/`);
  assert.ok(html.includes('id="vipervoid-bootstrap"'), `Missing #vipervoid-bootstrap on /tools/${tool.id}/`);
  assert.ok(!/jellykit/i.test(html), `Found unexpected legacy brand mention on /tools/${tool.id}/`);
  assert.ok(!/\bvise\b/i.test(html), `Found unexpected old brand mention on /tools/${tool.id}/`);
}

console.log(`AI Search & SEO Audit PASS: ${catalog.tools.length} tool pages, min description length=${minDesc} chars, all schemas & digests verified.`);
