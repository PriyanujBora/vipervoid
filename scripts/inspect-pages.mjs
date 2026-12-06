// Read public, rendered controls from each original tool. Never supply user input.
import fs from 'node:fs/promises';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
const context=await browser.newContext({serviceWorkers:'block'});
await context.route('**/*',route=>{
 const u=new URL(route.request().url());
 if((u.origin!=='https://jellykit.site'&&u.protocol!=='blob:'&&u.protocol!=='data:')||!['GET','HEAD'].includes(route.request().method())) return route.abort();
 return route.continue();
});
await fs.mkdir('.audit/controls',{recursive:true});
const catalog=JSON.parse(await fs.readFile('docs/catalog.json','utf8'));
const queue=process.argv[2]?catalog.filter(t=>t.id===process.argv[2]):[...catalog];let failures=0;
async function inspect() {
 const page=await context.newPage();
 for(let item;(item=queue.shift());) {
 const destination='.audit/controls/'+item.id+'.json';
 try{await fs.access(destination);continue}catch{}
 try {
  await page.goto(item.url,{waitUntil:'domcontentloaded',timeout:35000});
  await page.getByText('Loading tool…',{exact:true}).waitFor({state:'hidden',timeout:15000});
  await page.waitForTimeout(300);
  const controls=await page.locator('main').evaluate(main=>{
   const first=main.querySelector('article');
   const clean=t=>(t||'').replace(/\s+/g,' ').trim().slice(0,100);
   const nodes=[...main.querySelectorAll('button,label,select,input,textarea,[role=tab],h2,h3')].filter(n=>!n.closest('article')&&(!first||n.compareDocumentPosition(first)&Node.DOCUMENT_POSITION_FOLLOWING)&&n.getClientRects().length);
   return [...new Set(nodes.map(n=>clean(n.getAttribute('aria-label')||n.title||(n.tagName==='SELECT'?[...n.options].map(o=>o.textContent).join(' / '):n.innerText)||n.placeholder)))].filter(s=>s&&!['Local','Related','Related tools'].includes(s));
  });
  await fs.writeFile(destination,JSON.stringify(controls));
 } catch(e){failures++;console.error(item.id,e.message.split('\n')[0]);}
 }
 await page.close();
}
await Promise.all(Array.from({length:2},inspect));await browser.close();console.log('Failed route readings',failures);

