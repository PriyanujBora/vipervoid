import fs from 'node:fs';
import { readEvidence } from './coverage-report.mjs';
const cat=JSON.parse(fs.readFileSync('docs/catalog.json','utf8'));
const registered=new Map(JSON.parse(fs.readFileSync('.audit/registered.json','utf8')).map(t=>[t.id,t]));
const sections='images pdf data developer text design files utilities business social security media'.split(' ');
const names={pdf:'PDF'};
const results = new Map([...readEvidence(cat).evidence].map(([id, labels]) => [id, [...labels].join(', ') + ' fixture']));
const label=c=>names[c]||c[0].toUpperCase()+c.slice(1);
const families=[
 [/pdf-redact/,'PDF redaction','Rebuild each affected page from rendered pixels and discard original objects. Extract content from the exported bytes and search for the removed fixture token.'],
 [/pdf-(protect|unlock|restrict|change-password)/,'PDF encryption','Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits.'],
 [/pdf-(studio|editor|organizer|annotate|sign)/,'PDF editing','Preserve page-space coordinates through zoom and rotation. Reopen the exported document and compare marks, page count, forms and visual signatures.'],
 [/pdf-(merge|split|extract|delete|reorder|rotate|duplicate|reverse|interleave|n-up|booklet|crop|resize|margins)/,'PDF page operations','Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page.'],
 [/pdf(-to-|-screenshot|-images|-viewer|-presentation)/,'PDF rendering','Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant.'],
 [/-to-pdf/,'Document conversion','Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping.'],
 [/pdf-/,'PDF internals','Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently.'],
 [/audio|voice-|tone-generator|frequency-sweep|binaural|dtmf|metronome|noise-generator/,'Audio','Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture.'],
 [/video|webcam|screen-recorder/,'Video and capture','Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit.'],
 [/gif-/,'GIF animation','Decode frames with disposal rules or encode the ordered images with timing. Reopen the exported animation and compare frame count, timing and loop behavior.'],
 [/invoice|receipt-|quote-generator|bill-generator|expense-report|packing-slip|purchase-order|credit-note/,'Business documents','Keep line items editable. Paginate on export, check arithmetic from the rows and reopen a multi-page PDF containing long names and a non-ASCII recipient.'],
 [/qr-|wifi-qr|vcard-qr|barcode/,'Machine-readable codes','Encode or decode locally with format-specific validation. Scan the resulting bitmap with a second decoder to compare the original payload byte-for-byte.'],
 [/csv|tsv|json-to-sql|mock-data/,'Tabular data','Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers.'],
 [/json|yaml|xml/,'Structured data','Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode.'],
 [/zip-|folder-|duplicate-files|batch-rename|file-compare/,'File collections','Read local entries and preserve relative paths and input order. Check two matching basenames in different folders, zero-byte files and a damaged archive.'],
 [/encrypt|decrypt|password|passphrase|secret-|random-hex|random-base64|pin-generator|jwt|totp|key-generator|key-pair|file-hash|hash-generator/,'Cryptography','Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker.'],
 [/regex-/,'Regular expressions','Run pattern matching in a disposable worker. Cover empty matches, invalid patterns and cancellation. Check match boundaries against an independent fixture.'],
 [/markdown|html-playground|css-playground|javascript-playground/,'Text preview','Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests.'],
 [/image|photo|screenshot|mockup|frame|jpg-|png-|webp-|bmp-|avif-|contact-sheet|color-extractor|favicon|stitch|filter|background|caption|pixel-|sketch|posterize|grain|gamma|duotone|emboss|sepia|sharpen|vignette|circle-crop|batch-(resize|crop|convert|rotate|compress)|flip|halftone|sprite|signature-extractor|green-screen|rounded-corners/,'Image processing','Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature.'],
 [/css|gradient|palette|color|shadow|font|svg|radius|type-scale|glassmorphism|neumorphism|neo-brutalism|spacing|contrast|clamp|design/,'Design inspection','Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values.'],
 [/time|date|days|week-|clock|countdown|stopwatch|age-calculator/,'Calendar and timing','Distinguish instants, local calendar dates and durations. Test a boundary date and a daylight-saving transition. Time ongoing sessions from elapsed clocks.'],
 [/converter|calculator|interest|margin|ratio|proportion|break-even|vat-|roi-|roas-|compound|average|bmi|savings|rule-of|percent|resolution|factorial|prime-|gcd-|quadratic|modulo|roman|exponent|logarithm|cagr|split-bill|unit-price|number-to-words/,'Calculations','Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation.'],
 [/case|text|line|word|unicode|ascii|morse|base64|base32|hex-|binary|octal|rot13|escape|slug|hashtag|mention|whitespace|char|sentence|paragraph|url|extract-|format|encode|decode|entities|markdown/,'Text transform','Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export.'],
 [/./,'Local utility','Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control.']
];
const planFor=id=>families.find(([re])=>re.test(id));
const esc=s=>String(s).replaceAll('|','\\|').replace(/[\r\n]+/g,' ');
const hasControls=id=>fs.existsSync('.audit/controls/'+id+'.json');
fs.mkdirSync('docs/features',{recursive:true});
let memberships=0;
for(const category of sections){
 const group=cat.filter(t=>t.categories.includes(category));memberships+=group.length;
 let lines=['# '+label(category)+' feature inventory','','The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).','','| Source feature | Source evidence and visible controls | Local implementation and acceptance |','| --- | --- | --- |'];
 for(const item of group){
  const src=fs.readFileSync('.audit/tools/'+item.id+'.html','utf8');let description=src.match(/<meta name="description" content="([^"]*)"/)?.[1]?.split('. Free,')[0]||'';
  description=description.replace(/&amp;/g,'&').replace(/&#x27;/g,"'").trim();
  let controls=hasControls(item.id)?JSON.parse(fs.readFileSync('.audit/controls/'+item.id+'.json','utf8')):[];
  controls=controls.filter(x=>!/^add to favorites$|^local$|^related tools$|frequently asked questions|^how to |^copy result$|^dismiss tip$/i.test(x));
  let sample=controls.slice(0,6).map(x=>x.split(' / ').slice(0,2).join(' / ').slice(0,42)).join(' · ');
  const [_,family,plan]=planFor(item.id);
  // Keep original prose off the report; record short technical labels and independent implementation notes.
  const status=results.has(item.id)?'Passed '+results.get(item.id):registered.has(item.id)?'Registered':'Implementation open';
  const registration=registered.get(item.id);
  const detail=registration?.description?esc(registration.description)+' ':'';
  lines.push('| ['+esc(item.title)+']('+item.url+') | '+(sample?esc(sample):hasControls(item.id)?'No additional labeled controls in the initial state.':'Public tool page inspected. Interactive sample pending.')+' | **'+status+'.** '+detail+plan+' |');
 }
 lines.push('','## Observed controls by tool','','These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.');
 for(const item of group){
  const first=JSON.parse(fs.readFileSync('.audit/controls/'+item.id+'.json','utf8'));
  const secondPath='.audit/loaded/'+item.id+'.json';
  const second=fs.existsSync(secondPath)?JSON.parse(fs.readFileSync(secondPath,'utf8')):null;
  const trim=xs=>{let stop=xs.findIndex(x=>/^how to /i.test(x));return [...new Set(xs.slice(0,stop<0?xs.length:stop).filter(x=>x&&!/^add to favorites$|^local$|^related tools?$|^copy(?: |$)|^dismiss tip$|^frequently asked questions$|^#[a-f0-9]{6},|^\?$/i.test(x)).map(x=>x.length>85?x.slice(0,80)+'…':x))]};
  const start=trim(first),after=trim(second?.labels||[]).filter(x=>!start.includes(x));
  lines.push('','### '+item.title,'',start.length?'On open · '+start.map(esc).join(' · '):'This first view exposed no additional labeled operation controls.');
  if(after.length)lines.push('', 'With a synthetic '+second.sample.toUpperCase()+' · '+after.map(esc).join(' · '));
 }
 fs.writeFileSync('docs/features/'+category+'.md',lines.join('\n')+'\n');
}
const sitemap=fs.readFileSync('.audit/sitemap.xml','utf8');const routes=new Set([...sitemap.matchAll(/<loc>https:\/\/jellykit.site\/tools\/([^/]+)\/<\/loc>/g)].map(m=>m[1]));
if(routes.size!==cat.length||cat.some(t=>!routes.has(t.id)))throw Error('Catalog disagrees with English tool sitemap');
const pending=cat.filter(t=>!registered.has(t.id));
const heading=['# JellyKit feature inventory','','Snapshot reviewed on 3 December 2026. All '+cat.length+' canonical English tool pages were fetched. The same IDs occur in the English sitemap and the category cards. The '+memberships+' category memberships include cross-listed tools. The eight languages in the sitemap represent localized routes. [Directory](https://jellykit.site/) · [Sitemap](https://jellykit.site/sitemap.xml)','','## Tool families','','| Inventory and acceptance plan | Source memberships | Registered routes in this category |','| --- | ---: | ---: |',...sections.map(c=>{let t=cat.filter(x=>x.categories.includes(c));return '| ['+label(c)+'](features/'+c+'.md) | '+t.length+' | '+t.filter(x=>registered.has(x.id)).length+' |'}),'','## Current implementation','','The local registry exposes '+registered.size+' distinct source IDs. '+cat.filter(t=>hasControls(t.id)).length+' source routes have rendered empty-state control observations. Full tool parity requires exercising file-loaded states, individual controls, persistence, fidelity and export.','',pending.length?'Routes without a registered local implementation are listed below.':'Every directory ID currently resolves to an implementation. Consult the feature acceptance checks and documented gaps for functional parity.','',...pending.map(t=>'- ['+t.title+']('+t.url+')'),'', '## Other product surfaces','','Home supports open, drop, paste, command search, recent and favorite tools. Category directories expose recommended, popular, recent and alphabetical sorting plus input-type filters. Editors show related actions, local processing state and download controls. Settings cover theme, sidebar density, recent metadata, optional retained copies, tool history and erasure. The privacy center reports storage, offline status and browser capabilities. Contact and financial support are external destinations. Career is a sponsored opportunity outside the processor catalog. [Settings](https://jellykit.site/settings/) · [Privacy](https://jellykit.site/privacy/) · [Career](https://jellykit.site/career/)','','## Reproduction','','The inventory script reads the category pages under .audit and deduplicates by canonical URL. fetch-tools.mjs collects the static tool pages. inspect-pages.mjs visits the public pages and samples visible controls. registry-check.mjs reads the active local app registry in Chromium. feature-report.mjs compares those observations and generates this directory. The audit cache is development-only and excluded from the app build.'];
fs.writeFileSync('docs/inventory.md',heading.join('\n')+'\n');


