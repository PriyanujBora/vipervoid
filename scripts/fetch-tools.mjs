import fs from 'node:fs/promises';
const catalog = JSON.parse(await fs.readFile('docs/catalog.json','utf8'));
await fs.mkdir('.audit/tools',{recursive:true});
const pending = [...catalog];
let failed=0;
async function download() {
 for (let entry; (entry=pending.shift());) {
  const path = '.audit/tools/'+entry.id+'.html';
  try { await fs.access(path); continue; } catch {}
  for (let i=0;i<3;i++) {
   try {
    const res=await fetch(entry.url,{signal:AbortSignal.timeout(30000)});
    if (!res.ok) throw new Error(String(res.status));
    const html=await res.text();
    if(!html.includes('</html>')) throw new Error('Incomplete page');
    await fs.writeFile(path,html);break;
   } catch(error) {if(i===2){console.error(entry.id,error.message);failed++}else await new Promise(r=>setTimeout(r,(i+1)*2000))}
  }
  await new Promise(r=>setTimeout(r,250));
 }
}
await Promise.all(Array.from({length:3},download));
console.log('Missing pages:',failed);
process.exitCode = failed ? 1 : 0;
