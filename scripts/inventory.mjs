import fs from 'node:fs';
const categories = 'images pdf data developer text design career files utilities business social security media'.split(' ');
if(process.argv.includes('--fetch')){
 fs.mkdirSync('.audit',{recursive:true});
 for(const name of [...categories,'home','settings','privacy','contact','recent','favorites','sitemap']){
  const route=name==='home'?'':name==='sitemap'?'sitemap.xml':name+'/';
  const response=await fetch('https://jellykit.site/'+route,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Failed to read '+route+' HTTP '+response.status);
  fs.writeFileSync('.audit/'+name+(name==='sitemap'?'.xml':'.html'),await response.text());
 }
}
const catalog = new Map();
const clean = s=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();
for (const category of categories) {
 const html = fs.readFileSync('.audit/'+category+'.html','utf8');
 let count = 0;
 for (const [,attrs,content] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
  const route=attrs.match(/href="(\/tools\/[^"/]+\/)"/)?.[1];
  const title=content.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1];
  if (!route || !title) continue;
  const id=route.split('/')[2];
  const item=catalog.get(id)||{id,title:clean(title),categories:[],url:'https://jellykit.site'+route};
  if (!item.categories.includes(category)) {item.categories.push(category);count++}
  catalog.set(id,item);
 }
 console.log(category,count);
}
const items = [...catalog.values()];
fs.writeFileSync('docs/catalog.json',JSON.stringify(items,null,2)+'\n');
console.log(items.length,'unique category routes');
