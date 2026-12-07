import { defineConfig, loadEnv } from "vite";
import { searchPages, siteOrigin } from "./scripts/search-build.mjs";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

function offlineBundle() {
  let root;
  return {
    name: "local-offline-bundle",
    apply: "build",
    configResolved(c) {
      root = c.build.outDir;
    },
    transformIndexHtml(_html, context) {
      return [
        {
          tag: "meta",
          injectTo: "head-prepend",
          attrs: {
            "http-equiv": "Content-Security-Policy",
            content:
              "default-src 'self'; base-uri 'none'; form-action 'none'; connect-src 'self' blob: data:; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; font-src 'self' blob: data:; frame-src 'self' blob:; object-src 'none'",
          },
        },
        ...(context.path === '/index.html' ? [{
          tag: "link",
          attrs: { rel: "manifest", href: "/manifest.webmanifest" },
        }] : [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' } }]),
      ];
    },
    closeBundle() {
      function walk(dir) {
        return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
          e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
        );
      }
      const assets = walk(root).filter(p => {
        const path = relative(root, p).replaceAll("\\", "/");
        const appEntry = ['index.html', 'integrations/invoice/index.html', 'integrations/pdf/index.html'].includes(path);
        return !path.startsWith('.vite/') && (!path.endsWith('.html') || appEntry) && !['sw.js','offline-assets.json','robots.txt','sitemap.xml','llms.txt','_headers','_redirects','og-card.png'].includes(path) && !path.startsWith('.well-known/');
      }).sort();
      const hash = createHash("sha256");
      for (const p of assets) hash.update(relative(root,p).replaceAll("\\","/")).update(readFileSync(p));
      const id = "vipervoid-static-" + hash.digest("hex").slice(0, 16);
      const entries = assets.map(p => {
        const path = relative(root, p).replaceAll("\\", "/");
        return [path === "index.html" ? "./" : "./" + path, statSync(p).size];
      });
      writeFileSync(join(root, 'offline-assets.json'), JSON.stringify({ id, assets: entries }));
      writeFileSync(
        join(root, "sw.js"),
        `const cacheName=${JSON.stringify(id)};
const base=self.registration.scope;
const index=base;
const marker=new URL('./offline-ready',base).href;
const manifestUrl=new URL('./offline-assets.json',base).href;
const manifest=${JSON.stringify({ id, assets: entries })};
const paths=new Set([...manifest.assets.map(([path])=>new URL(path,base).href),manifestUrl]);
const requested=new URL(self.location.href).searchParams.get('package')===cacheName;
async function progress(remaining){
 const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 for(const client of clients)client.postMessage({type:'offline-package-progress',id:cacheName,remaining});
}
async function installPackage(){
 const cache=await caches.open(cacheName);
 const missing=(await Promise.all(manifest.assets.map(async ([path,size])=>{
  const url=new URL(path,base).href;
  return await cache.match(url)?null:[url,size];
 }))).filter(Boolean);
 let remaining=missing.reduce((sum,[,size])=>sum+size,0);
 await progress(remaining);
 for(let i=0;i<missing.length;i+=8){
  const batch=await Promise.allSettled(missing.slice(i,i+8).map(async ([url,size])=>{
   const response=await fetch(url);
   if(!response.ok)throw new Error('Offline asset download failed.');
   await cache.put(url,response.redirected?new Response(await response.arrayBuffer(),{status:response.status,statusText:response.statusText,headers:response.headers}):response);
   remaining-=size;
  }));
  await progress(remaining);
  if(batch.some(item=>item.status==='rejected'))throw new Error('Offline asset download failed.');
 }
 await cache.put(manifestUrl,new Response(JSON.stringify(manifest),{headers:{'Content-Type':'application/json'}}));
 await cache.put(marker,new Response('ready'));
}
let repairing;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 if(requested)await installPackage();
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{
 if(e.data?.type==='offline-package-fill'&&requested&&e.data.id===cacheName&&e.ports[0]){
  repairing??=installPackage().finally(()=>{repairing=undefined});
  e.waitUntil(repairing.then(()=>e.ports[0].postMessage(true),()=>e.ports[0].postMessage(false)));
  return;
 }
 if(e.data?.type!=='offline-package-ready'||e.data.id!==cacheName)return;
 e.waitUntil((async()=>{
  if(!await (await caches.open(cacheName)).match(marker))return;
  for(const name of await caches.keys())if((name.startsWith('vipervoid-static-')||name.startsWith('vise-static-')||name.startsWith('jellykit-static-'))&&name!==cacheName)await caches.delete(name);
 })());
});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 const navigation=e.request.mode==='navigate';
 const path=new URL(e.request.url).pathname;
 const editorEntry=['invoice','pdf'].map(name=>new URL('integrations/'+name+'/index.html',base)).find(url=>path===url.pathname||path===url.pathname.slice(0,-10));
 const key=navigation?(editorEntry?.href||index):e.request.url;
 if(!paths.has(key)&&!key.startsWith(base+'assets/'))return;
 e.respondWith((async()=>{
  const current=await caches.open(cacheName);
  const cached=await current.match(key);
 if(cached&&(!navigation||self.navigator.onLine===false))return cached;
  let response,error;
  try{response=await fetch(e.request);if(response.ok||navigation&&(response.status>=400||response.type==='opaqueredirect'))return response}catch(problem){error=problem}
  if(cached)return cached;
  for(const name of (await caches.keys()).reverse()){
   if(!(name.startsWith('vipervoid-static-')||name.startsWith('vise-static-')||name.startsWith('jellykit-static-'))||name===cacheName)continue;
   const older=await (await caches.open(name)).match(key);
   if(older)return older;
  }
  if(response)return response;
  throw error;
 })());
});`,
      );
    },
  };
}
export default defineConfig(({mode}) => {
  const origin = siteOrigin(process.env.SITE_URL || loadEnv(mode, process.cwd(), 'SITE_URL').SITE_URL);
  return {
    define: { __PUBLIC_ORIGIN__: JSON.stringify(origin) },
    esbuild: { jsx: 'automatic' },
    build: { rollupOptions: { input: ['index.html', 'integrations/invoice/index.html'] } },
    worker: { format: "es" },
    plugins: [offlineBundle(), searchPages(origin)],
  };
});
