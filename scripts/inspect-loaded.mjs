import fs from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {PDFDocument} from 'pdf-lib';
import {zipSync,strToU8} from 'fflate';
const catalog=JSON.parse(await fs.readFile('docs/catalog.json','utf8'));
const doc=await PDFDocument.create();doc.addPage().drawText('Page one');doc.addPage().drawText('Page two');
const pdf=Buffer.from(await doc.save());
const wav=Buffer.alloc(44+16000);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(16000,40);
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
const context=await browser.newContext({serviceWorkers:'block',locale:'en-US'});
const harness=await context.newPage();
const png=Buffer.from(await harness.evaluate(()=>{const c=document.createElement('canvas');c.width=128;c.height=96;let x=c.getContext('2d');x.fillStyle='#663355';x.fillRect(0,0,64,96);x.fillStyle='#bce5a0';x.fillRect(64,0,64,96);return c.toDataURL().split(',')[1]}),'base64');
const webm=Buffer.from(await harness.evaluate(async()=>{const c=document.createElement('canvas');c.width=128;c.height=96;const ctx=c.getContext('2d');const stream=c.captureStream(12);const r=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];return new Promise(resolve=>{r.ondataavailable=e=>chunks.push(e.data);r.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());resolve([...new Uint8Array(await new Blob(chunks).arrayBuffer())])};r.start();let i=0;const tick=setInterval(()=>{ctx.fillStyle=i++%2?'red':'blue';ctx.fillRect(0,0,128,96);if(i>=7){clearInterval(tick);r.stop()}},80)})}));
await harness.close();
const make=(ext,mime,text)=>({name:'example.'+ext,mimeType:mime,buffer:Buffer.isBuffer(text)?text:Buffer.from(text)});
const samples={pdf:make('pdf','application/pdf',pdf),png:make('png','image/png',png),wav:make('wav','audio/wav',wav),webm:make('webm','video/webm',webm),zip:make('zip','application/zip',zipSync({'local.txt':strToU8('Example')})),json:make('json','application/json','{"name":"Example","count":2}'),csv:make('csv','text/csv','name,count\nA,1\nB,2'),svg:make('svg','image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"><rect width="50" height="50"/></svg>'),txt:make('txt','text/plain','Example\nSecond line'),gif:make('gif','image/gif',Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==','base64'))};
await context.route('**/*',route=>{const u=new URL(route.request().url());if((u.origin!=='https://jellykit.site'&&!['blob:','data:'].includes(u.protocol))||!['GET','HEAD'].includes(route.request().method()))return route.abort();return route.continue()});
await fs.mkdir('.audit/loaded',{recursive:true});
const selected=process.argv.slice(2);
const queue=catalog.filter(t=>selected.length?selected.includes(t.id):t.categories.some(c=>['images','media','pdf','files','data'].includes(c))||/svg|font-inspector|qr-scanner/.test(t.id));
async function visit(){const page=await context.newPage();for(let t;(t=queue.shift());){const path='.audit/loaded/'+t.id+'.json';if(!selected.length)try{await fs.access(path);continue}catch{}
 try{
 await page.goto(t.url,{waitUntil:'domcontentloaded',timeout:35000});await page.getByText('Loading tool…',{exact:true}).waitFor({state:'hidden',timeout:18000});
 const files=page.locator('main input[type=file]');
 const docInput=page.locator('main input[type=file][accept*="pdf" i]').first();
 const isPdfStudio=/^pdf-(editor|studio|annotate|sign)$/.test(t.id);
 const input=isPdfStudio&&await docInput.count()?docInput:files.first();if(!await input.count())continue;
 const accept=(await input.getAttribute('accept')||'').toLowerCase(),id=t.id;
 const key=/svg/.test(accept)&&!accept.includes('png')?'svg':/gif/.test(id)&&!/maker/.test(id)?'gif':/video/.test(accept)||/video/.test(id)?'webm':/audio/.test(accept)||/audio/.test(id)?'wav':/image/.test(accept)||/image|photo|screenshot/.test(id)&&!id.startsWith('pdf-')?'png':/pdf/.test(accept)||id.startsWith('pdf-')?'pdf':/zip/.test(id)?'zip':/csv/.test(id)?'csv':/json/.test(id)?'json':t.categories.includes('images')?'png':'txt';
 const sample=isPdfStudio?samples.pdf:samples[key];
 if(isPdfStudio&&await page.getByRole('button',{name:'Choose files',exact:true}).count()){
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),page.getByRole('button',{name:'Choose files',exact:true}).click()]);
  await picker.setFiles(sample);
 }else await input.setInputFiles(sample);
 if(isPdfStudio)await page.locator('main canvas').first().waitFor({timeout:12000}).catch(()=>{});
 await page.waitForTimeout(750);
 const labels=await page.locator('main').first().evaluate(root=>{const out=[];for(const n of root.querySelectorAll('button,label,select,input,textarea,h2,h3,[role=tab]')){if(!n.getClientRects().length)continue;const s=(n.getAttribute('aria-label')||n.title||(n.tagName==='SELECT'?[...n.options].map(o=>o.textContent).join(' / '):n.innerText)||n.placeholder||'').replace(/\s+/g,' ').trim();if(/^How to /i.test(s))break;if(s&&!['Related','LOCAL','Add to favorites','Dismiss tip'].includes(s)&&s.length<=180&&!out.includes(s))out.push(s)}return out});
 await fs.writeFile(path,JSON.stringify({sample:isPdfStudio?'pdf':key,labels}));
 }catch(e){console.error(t.id,e.message.split('\n')[0])}}
 await page.close()}
try{await Promise.all(Array.from({length:2},visit))}finally{await browser.close()}



