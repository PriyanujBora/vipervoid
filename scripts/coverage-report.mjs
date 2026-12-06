import fs from 'node:fs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

export const suites = [
  ['file-free-smoke', 'File-free', 'test-file-free-catalog.mjs'],
  ['file-loaded-smoke', 'Reopened file', 'test-file-loaded-catalog.mjs'],
  ['data-output-smoke', 'Data, code and text', 'test-data-output-catalog.mjs'],
  ['workflow-smoke', 'Workflows', 'test-workflows.mjs'],
  ['image-output-smoke', 'Image output', 'test-image-output-catalog.mjs'],
  ['media-output-smoke', 'Media output', 'test-media-output-catalog.mjs'],
  ['business-output-smoke', 'Business PDFs', 'test-business.mjs'],
  ['office-output-smoke', 'Office and HTML', 'test-office.mjs'],
  ['production-output-smoke', 'Production workflows', 'test-production.mjs'],
  ['design-output-smoke', 'Design editors', 'smoke-design.mjs'],
  ['studio-output-smoke', 'File studios', 'smoke-files.mjs'],
  ['remaining-output-smoke', 'Additional editors', 'test-remaining-output-catalog.mjs'],
  ['crop-output-smoke', 'Interactive crop', 'test-crop.mjs'],
  ['batch-output-smoke', 'Batch editor', 'test-batch.mjs']
]

export function readEvidence(catalog) {
  const known = new Set(catalog.map(t => t.id)), evidence = new Map(), runs = []
  for (const [name, label, script] of suites) {
    const path = '.audit/' + name + '.json'
    if (!fs.existsSync(path)) continue
    const report = JSON.parse(fs.readFileSync(path, 'utf8'))
    for (const field of ['external','offsite','errors','pageErrors','faults']) {
      if (field in report) assert.deepEqual(report[field], [], name + ' reported ' + field)
    }
    const rows = report.checks || report.results
    assert.ok(Array.isArray(rows) && rows.length, 'Missing outcomes in ' + path)
    const ids = new Set()
    for (const row of rows) {
      assert.ok(known.has(row.id), 'Unexpected catalog ID in ' + path + ' ' + row.id)
      assert.equal(row.status, 'passed', name + '/' + row.id + ' failed')
      ids.add(row.id)
      if (!evidence.has(row.id)) evidence.set(row.id, new Set())
      evidence.get(row.id).add(label)
    }
    runs.push({ label, path, script, ids: ids.size, checks: rows.length })
  }
  return { evidence, runs }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const catalog = JSON.parse(fs.readFileSync('docs/catalog.json','utf8'))
  const { evidence, runs } = readEvidence(catalog)
  const missing = catalog.filter(t => !evidence.has(t.id))
  if (process.argv.includes('--require-full')) assert.equal(missing.length, 0, 'Missing output evidence for ' + missing.map(t => t.id).join(', '))
  const sections = [...new Set(catalog.flatMap(t => t.categories))].sort()
  const lines = ['# Output verification by tool', '',
    evidence.size + ' of ' + catalog.length + ' distinct catalog routes passed at least one outcome fixture. Category memberships overlap. Each route counts once in the overall total.', '',
    'The fixtures check specific inputs through registry operations, editor controls or saved artifacts. The separate navigation sweep checks links and headings. A passing row establishes only the behavior exercised by the linked suite.', '',
    '| Category | Routes with outcome evidence | Catalog routes |','| --- | ---: | ---: |',
    ...sections.map(category => {
      const group = catalog.filter(t => t.categories.includes(category))
      return '| ' + category + ' | ' + group.filter(t => evidence.has(t.id)).length + ' | ' + group.length + ' |'
    }), '', '## Suites', '', '| Suite | Distinct routes | Reported passed rows |', '| --- | ---: | ---: |',
    ...runs.map(r => {
      assert.ok(fs.existsSync('scripts/' + r.script), 'Missing reproduction script ' + r.script)
      return '| [' + r.label + '](../scripts/' + r.script + ') | ' + r.ids + ' | ' + r.checks + ' |'
    }), '', '## Routes', '', '| Tool | ID | Passing suites |','| --- | --- | --- |',
    ...[...catalog].sort((a,b) => a.id.localeCompare(b.id)).map(t => '| ' + t.title.replaceAll('|','\\|') + ' | ' + t.id + ' | ' + [...(evidence.get(t.id) || ['Outcome fixture pending'])].join(', ') + ' |'),
    '', 'Regenerate from the completed local fixture reports with `node scripts/coverage-report.mjs`. The suite column links to each executable fixture and its assertions.', '']
  fs.writeFileSync('docs/output-coverage.md', lines.join('\n'))
  console.log(evidence.size + '/' + catalog.length, 'distinct routes with outcome evidence', missing.map(t => t.id).join(', '))
}

