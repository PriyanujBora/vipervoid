import {converter, formatHex} from 'culori';
import {field,num,pick} from './core.js';
import {
  colorField, colorFormats, colorScale, contrastData, contrastText, cornerFields, css, cssColor, defaultShadow,
  flag, harmonies, palette, paletteCss, presetFonts, shadowFields, shadowStyles, spacingScale, typeScale,
} from './design-values.js';
const presets={Dusk:['#403651','#bd7692','#dfc7af'],Ocean:['#14304c','#237c9b','#9fd4cb'],Ember:['#541f30','#d75231','#f3d37f'],Mint:['#204d44','#68a98a','#d3e8ab'],Slate:['#303744','#737e90','#c5cfda'],Aurora:['#253454','#6c669c','#99d9a2']};
const dom=(tag,props={},parent)=>{const node=document.createElement(tag);Object.assign(node,props);parent?.append(node);return node};
function control(parent,spec){const label=dom('label',{className:'input-label',textContent:spec.label},parent);
 const n=dom(spec.type==='select'?'select':spec.type==='textarea'?'textarea':'input',{},label);
 n.setAttribute('aria-label',spec.label);if(n.tagName==='INPUT')n.type=spec.type||'text';
 if(spec.type==='select')for(const v of spec.options)dom('option',{textContent:typeof v==='string'?v:v.label,value:typeof v==='string'?v:v.value},n);
 if(spec.type==='checkbox')n.checked=!!spec.value;else n.value=spec.value;
 for(const k of ['min','max','step'])if(spec[k]!=null)n[k]=spec[k];
 return n;
}
function button(parent,label,action){const b=dom('button',{type:'button',className:'button',textContent:label},parent);b.onclick=action;return b}
function controls(el){const title=dom('div',{className:'design-preview'},el);const grid=dom('div',{className:'field-grid'},el);const actions=dom('div',{className:'button-row'},el);return {title,grid,actions}}
function value(n){return n.type==='checkbox'?n.checked:n.type==='number'?Number(n.value):n.value}
async function copy(ctx,text,label='CSS') {
 if(!text) return ctx.toast('Generate a result first.');
 try { await navigator.clipboard.writeText(text);ctx.remember();ctx.toast(label+' copied.'); }
 catch { ctx.setError('Clipboard access is unavailable.'); }
}
function emit(ctx,result){ctx.setResult(result);ctx.remember()}
const read = inputs => Object.fromEntries(Object.entries(inputs).map(([key,node]) => [key,value(node)]));
const elements = (target, specs) => Object.fromEntries(specs.map(spec => [spec.key, control(target, spec)]));
const codeOutput = parent => dom('pre', {className:'design-code'}, parent);
const randomHex = () => '#'+[...crypto.getRandomValues(new Uint8Array(3))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
export function gradientEditor(el,ctx){
 const {title,grid,actions}=controls(el);const cv=dom('canvas',{width:800,height:300},title);cv.style.cssText='width:100%;height:100%;object-fit:cover';title.style.padding=0;
 const kind=control(grid,pick('kind','Gradient',['Linear','Radial','Conic'])),angle=control(grid,num('angle','Angle (degrees)',90)),preset=control(grid,pick('preset','Preset',Object.keys(presets))),w=control(grid,num('width','Export width',1200,16,4096)),h=control(grid,num('height','Export height',630,16,4096));
 const group=dom('fieldset',{className:'gradient-stops'},grid);dom('legend',{textContent:'Color stops'},group);
 let rows=[];
 function stops(){return rows.map(r=>({color:colorFormats(r.hex.value).HEX,p:Math.max(0,Math.min(100,Number(r.pos.value)))})).sort((a,b)=>a.p-b.p)}
 function paint(canvas){const c=canvas.getContext('2d'),cx=canvas.width/2,cy=canvas.height/2,rad=(Number(angle.value)-90)*Math.PI/180,len=Math.abs(cx*Math.cos(rad))+Math.abs(cy*Math.sin(rad));let g;if(kind.value==='Linear')g=c.createLinearGradient(cx-len*Math.cos(rad),cy-len*Math.sin(rad),cx+len*Math.cos(rad),cy+len*Math.sin(rad));else if(kind.value==='Radial')g=c.createRadialGradient(cx,cy,0,cx,cy,Math.hypot(cx,cy));else g=c.createConicGradient(rad,cx,cy);for(const s of stops())g.addColorStop(s.p/100,s.color);c.fillStyle=g;c.fillRect(0,0,canvas.width,canvas.height)}
 function css(){const spec=kind.value==='Linear'?angle.value+'deg, ':kind.value==='Radial'?'circle, ':'from '+angle.value+'deg, ';return 'background: '+kind.value.toLowerCase()+'-gradient('+spec+stops().map(s=>s.color+' '+s.p+'%').join(', ')+');'}
 function add(color,position){const row=dom('div',{className:'gradient-row'},group),item={row,color:control(row,field('','Color',color,'color')),
  hex:control(row,field('','Color value',color)),pos:control(row,num('','Position (%)',position,0,100))};rows.push(item);
  button(row,'Remove',()=>{if(rows.length<=2){ctx.setError('Keep at least two color stops.');return}rows=rows.filter(r=>r!==item);row.remove();update()});}
 function applyPreset(){for(const r of rows)r.row.remove();rows=[];presets[preset.value].forEach((c,i)=>add(c,i*50));update()}
 function update(target){
  try{
   for(const row of rows){
    if(target===row.color)row.hex.value=row.color.value;
    if(target===row.hex)row.color.value=formatHex(cssColor(row.hex.value));
   }
   paint(cv);ctx.setError('');
  }catch(error){ctx.setError(error.message)}
 }
 el.oninput=event=>update(event.target);preset.onchange=applyPreset;
 button(actions,'Add stop',()=>{if(rows.length>=18)return ctx.setError('Use up to 18 stops.');add('#ffffff',50);update()});
 button(actions,'Randomize',()=>{rows.forEach(r=>r.color.value=r.hex.value=randomHex());update()});
 button(actions,'Copy CSS',()=>{try{copy(ctx,css())}catch(error){ctx.setError(error.message)}});
 button(actions,'Export CSS',()=>{
  try{const text=css();emit(ctx,{text,blob:new Blob([text],{type:'text/css'}),filename:'gradient.css'})}
  catch(error){ctx.setError(error.message)}
 });
 button(actions,'Export PNG',async()=>{
  if(!w.checkValidity()||!h.checkValidity()||Number(w.value)*Number(h.value)>12000000){ctx.setError('Use dimensions up to 4,096 pixels and 12 megapixels.');return}
  try{const out=dom('canvas',{width:Number(w.value),height:Number(h.value)});paint(out);const blob=await new Promise(r=>out.toBlob(r));if(!blob)return ctx.setError('This browser could not encode the gradient.');emit(ctx,{blob,filename:'gradient.png'})}
  catch(error){ctx.setError(error.message)}
 });
 applyPreset();return ()=>{el.oninput=null};
}
export function cssEditor(tool){
 return (el,ctx)=>{const {title,grid,actions}=controls(el),sample=dom(tool.id==='css-button-generator'?'button':'div',{className:'design-specimen',textContent:'Sample'},title);if(sample.tagName==='BUTTON')sample.type='button';
 const inputs=elements(grid,tool.fields), previewCode=codeOutput(el);let output,revision=0,alive=true;
 async function draw(){
  const tick=++revision;
  try{
   const values=read(inputs);
   const result=await tool.run({values,files:[],text:''});
   if(!alive||tick!==revision)return;
   output=result;sample.style.cssText='';sample.className='design-specimen';previewCode.textContent=result.text;const id=tool.id;
   if(id==='css-button-generator'){sample.style.cssText=result.text.split('{')[1].split('}')[0];sample.textContent=values.label||'Sample button'}
   else if(id==='type-scale'||id==='spacing-calculator'){
    sample.replaceChildren();sample.className='design-scale';
    if(id==='type-scale'){
     const local=values.installed.trim().replace(/["\\\r\n]/g,'');
     const face=local?'"'+local+'", '+presetFonts[values.font]:presetFonts[values.font];
     for(const item of typeScale(values)){
      const row=dom('div',{className:'design-scale-row'},sample);
      dom('small',{textContent:'Step '+item.step+'  ·  '+item.value},row);
      const line=dom('span',{textContent:values.sample},row);
      line.style.fontSize='min('+item.value+', 72px)';line.style.fontFamily=face;
     }
    }else for(const item of spacingScale(values)){
     const line=dom('div',{textContent:item.token+' · '+item.value,className:'design-space-row'},sample);
     line.style.borderInlineStart=Math.min(240,item.size)+'px solid var(--accent,#683b59)';
    }
   }
   else if(id==='clamp-generator'||id==='responsive-font-calculator'){
    const width=values.preview;const factor=Math.max(0,Math.min(1,(width-values.small)/(values.large-values.small)));
    sample.style.fontSize=Math.min(120,values.min+(values.max-values.min)*factor)+'px';sample.textContent='Aa · '+width+' px viewport';
   }else{
    const declarations=result.text.startsWith('.')?result.text.slice(result.text.indexOf('{')+1,result.text.indexOf('}')):result.text;
    sample.style.cssText=declarations.replace(/\/\*.*?\*\//g,'');
    if(id==='css-blob-generator'){sample.style.minWidth='155px';sample.style.minHeight='95px';}
    sample.textContent=values.sample|| (id==='css-blob-generator'?'':id==='text-shadow-generator'?'vipervoid':'Sample');
   }
   ctx.setError('');
  }catch(e){if(alive&&tick===revision){output=undefined;previewCode.textContent='';ctx.setError(e.message)}}
 }
 el.oninput=draw;
 button(actions,'Reset',()=>{for(const f of tool.fields){if(f.type==='checkbox')inputs[f.key].checked=f.value;else inputs[f.key].value=f.value}draw()});
 button(actions,'Copy CSS',()=>copy(ctx,output?.text));button(actions,'Export CSS',()=>output&&emit(ctx,output));
 draw();return ()=>{alive=false;el.oninput=null};
 };
}

const shadowPresets = {
 Subtle: [{...defaultShadow[0], y:4, blur:12, spread:-3, opacity:14}],
 Medium: defaultShadow,
 Large: [{...defaultShadow[0], y:24, blur:60, spread:-15, opacity:35}],
 Floating: [{...defaultShadow[0], y:31, blur:28, spread:-18, opacity:34}, {...defaultShadow[1], y:9, blur:30, spread:-10}],
 Inner: [{...defaultShadow[0], x:0, y:3, blur:12, spread:0, opacity:33, inset:true}],
 Ring: [{...defaultShadow[0], x:0, y:0, blur:0, spread:4, color:'#7954bf', opacity:60}],
};
export function shadowEditor(defaultSeparate = false) {
 return (el, ctx) => {
  const {title,grid,actions}=controls(el);
  const sample=dom('div',{className:'design-shadow-sample'},title);
  const settings=dom('div',{className:'field-grid'},el);
  const output=codeOutput(el);
  const layers=dom('fieldset',{className:'gradient-stops'},grid);
  dom('legend',{textContent:'Shadow layers'},layers);
  const layerRows=dom('div',{},layers);
  const shadowOptions=elements(settings,[
   colorField('surface','Surface','#eae6f4'),colorField('box','Box','#faf7ff'),pick('unit','Units',['px','rem']),
   num('root','Root font size (px)',16,4,96),flag('separate','Edit corners separately',defaultSeparate),...cornerFields,
  ]);
  let rows=[];
  const current=()=>rows.map(row=>read(row.inputs));
  let code='';
  function paint(target){
   try {
    const v=read(shadowOptions);
    if(!v.separate&&target===shadowOptions.tl){for(const name of ['tr','br','bl'])shadowOptions[name].value=v.tl;}
    for(const name of ['tr','br','bl']) shadowOptions[name].closest('label').hidden=!v.separate;
    const radii=v.separate?[v.tl,v.tr,v.br,v.bl]:[v.tl,v.tl,v.tl,v.tl];
    code=shadowStyles(current(),radii,v.unit,v.root);
    title.style.background=v.surface;
    sample.style.cssText=code;
    sample.style.background=v.box;
    output.textContent=code;
    ctx.setError('');
   }catch(error){code='';output.textContent='';ctx.setError(error.message);}
  }
  function addLayer(values){
   const block=dom('details',{className:'design-shadow-layer',open:true},layerRows);
   const summary=dom('summary',{textContent:'Layer '+(rows.length+1)},block);
   const box=dom('div',{className:'field-grid'},block);
   const inputs=elements(box,shadowFields.map(spec=>({...spec,value:values[spec.key]??spec.value})));
   const entry={block,inputs,summary};
   button(block,'Delete layer',()=>{
    rows=rows.filter(item=>item!==entry);
    block.remove();
    rows.forEach((row,index)=>row.summary.textContent='Layer '+(index+1));
    paint();
   });
   rows.push(entry);
  }
  function usePreset(name){layerRows.replaceChildren();rows=[];shadowPresets[name].forEach(addLayer);paint()}
  const presets=control(actions,pick('preset','Shadow preset',Object.keys(shadowPresets)));
  presets.value='Medium';presets.onchange=()=>usePreset(presets.value);
  button(actions,'Add layer',()=>{if(rows.length>=12)return ctx.setError('Use up to 12 layers.');addLayer(defaultShadow[1]);paint()});
  button(actions,'Copy CSS',()=>copy(ctx,code));button(actions,'Export CSS',()=>code&&emit(ctx,css(code)));
  el.oninput=event=>paint(event.target);usePreset('Medium');
  return ()=>{el.oninput=null};
 };
}

const hsl = converter('hsl');
export function colorEditor(defaultMode = 'Convert') {
 return (el, ctx) => {
  const {title,grid,actions}=controls(el);
  const colorBox=dom('div',{className:'design-color-sample'},title);
  const modes=control(grid,{...pick('mode','Color mode',['Convert','Harmonies','Scale','Palette generator']),value:defaultMode});
  const hexInput=control(grid,field('hex','Color value','#735bb5'));
  const picker=control(grid,colorField('color','Pick color','#735bb5'));
  const sliders=elements(grid,[
   num('h','Hue (°)',0,0,360),num('s','Saturation (%)',0,0,100),num('l','Lightness (%)',0,0,100),num('a','Alpha (%)',100,0,100),
   pick('mode','Harmony type',harmonies),num('count','Colors',5,2,15),
  ]);
  const outputs=dom('div',{className:'design-color-values'},el);
  const swatches=dom('div',{className:'design-swatches'},el);
  let formats, list=[];
  function choose(value) {hexInput.value=value;paint();}
  function group(label,colors){
   const node=dom('section',{},swatches);dom('h3',{textContent:label},node);
   const items=dom('div',{className:'design-color-strip'},node);
   colors.forEach(hex=>{
    const tile=dom('div',{className:'design-swatch'},items);
    const copyButton=button(tile,hex,()=>copy(ctx,hex,'Color'));
    copyButton.style.setProperty('--swatch',hex);
    copyButton.setAttribute('aria-label','Copy '+hex);
    button(tile,'Use',()=>choose(hex));
   });
  }
  function paint(){
   try {
    const value=cssColor(hexInput.value);
    const tone=hsl(value);
    picker.value=formatHex(value);
    sliders.h.value=Number((tone.h??0).toFixed(2));sliders.s.value=Number((tone.s*100).toFixed(2));sliders.l.value=Number((tone.l*100).toFixed(2));sliders.a.value=Number(((tone.alpha??1)*100).toFixed(2));
    formats=colorFormats(value);
    colorBox.style.background=formats.HEX;
    colorBox.textContent=formats.HEX;
    outputs.replaceChildren();swatches.replaceChildren();
    if(modes.value==='Convert'){
     for(const [name,text] of Object.entries(formats)){
      const row=dom('div',{},outputs);dom('span',{textContent:text},row);button(row,'Copy '+name,()=>copy(ctx,text,name));
     }
     group('Tints',palette(value,'Tints',6).slice(1));
     group('Shades',palette(value,'Shades',6).slice(1));
     list=[];
    }else{
     const count=Number(sliders.count.value);
     list=modes.value==='Scale'?colorScale(value,Math.max(3,count)):palette(value,sliders.mode.value,count);
     group(modes.value==='Scale'?'Lightness scale':sliders.mode.value,list);
    }
    ctx.setError('');
   }catch(error){formats=undefined;list=[];ctx.setError(error.message);}
  }
  const slidersEdited=()=>choose('hsl('+sliders.h.value+' '+sliders.s.value+'% '+sliders.l.value+'% / '+Number(sliders.a.value)/100+')');
  el.oninput=event=>{
   if(event.target===picker)choose(picker.value);
   else if([sliders.h,sliders.s,sliders.l,sliders.a].includes(event.target))slidersEdited();
   else paint();
  };
  button(actions,'Random',()=>choose(randomHex()));
  if('EyeDropper'in window)button(actions,'Pick color from screen',async()=>{
   try {choose((await new window.EyeDropper().open()).sRGBHex);}
   catch(error){if(error.name!=='AbortError')ctx.setError(error.message);}
  });
  const code=()=>list.length?paletteCss(list):formats?css(':root {\n  '+formats['CSS variable']+'\n}'):null;
  button(actions,'Copy CSS',()=>copy(ctx,code()?.text));button(actions,'Export CSS',()=>{const result=code();if(result)emit(ctx,result)});
  paint();return ()=>{el.oninput=null};
 };
}

export function contrastEditor(el,ctx) {
 const {title,grid,actions}=controls(el);
 const specimen=dom('div',{className:'design-contrast-sample',textContent:'Readable text'},title);
 const fg=control(grid,field('fg','Text color','#263528')),bg=control(grid,field('bg','Background color','#f6f5ef'));
 const fgPicker=control(grid,colorField('fgPicker','Pick text color','#263528')),bgPicker=control(grid,colorField('bgPicker','Pick background color','#f6f5ef'));
 const output=codeOutput(el);const alternatives=dom('div',{className:'button-row'},el);
 let info;
 function draw(){
  try {
   info=contrastData(fg.value,bg.value);
   title.style.background=info.background;specimen.style.color=info.foreground;
   specimen.textContent='Aa · '+info.ratio.toFixed(2)+':1';
   fgPicker.value=info.foreground;bgPicker.value=info.background;
   output.textContent=contrastText(info);alternatives.replaceChildren();
   for(const [name,hex] of [['AA',info.aa],['AAA',info.aaa]]) if(hex)button(alternatives,'Use '+hex+' for '+name,()=>{fg.value=hex;draw()});
   ctx.setError('');
  }catch(error){info=undefined;output.textContent='';ctx.setError(error.message);}
 }
 button(actions,'Swap',()=>{[fg.value,bg.value]=[bg.value,fg.value];draw()});
 button(actions,'Copy results',()=>copy(ctx,info&&contrastText(info),'Contrast report'));
 button(actions,'Use result',()=>{if(info)emit(ctx,{text:contrastText(info)})});
 el.oninput=event=>{if(event.target===fgPicker)fg.value=fgPicker.value;if(event.target===bgPicker)bg.value=bgPicker.value;draw()};
 draw();return ()=>{el.oninput=null};
}


