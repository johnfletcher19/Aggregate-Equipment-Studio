import { FAMILIES, MODELS, OPTIONS, SOURCES, defaultConfig, normalizeConfig, priceConfiguration, getModel } from './catalog.js';

const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',maximumFractionDigits:0}).format(value);
const number = value => Number(value.toFixed(2)).toString();
const element = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };
const text = (id, value) => { $(id).textContent = value; };
const STORAGE = 'aggregate-studio-builds-v2';
const LEGACY_STORAGE = 'mellott-studio-builds-v2';
const AUTOSAVE = 'aggregate-studio-current-v2';
const LEGACY_AUTOSAVE = 'mellott-studio-current-v2';
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let config = defaultConfig();
let viewer = null;
let savedId = null;
let buildName = '';
let company = '';
let dimensions = false;
let rotating = false;
let operating = false;
let toastTimer;
const familyDrafts = {};

function toast(message) { text('toast',message); $('toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(()=>$('toast').classList.remove('visible'),4500); }
function storageRead(key,fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
function storageWrite(key,value) { try { localStorage.setItem(key,JSON.stringify(value)); return true; } catch { toast('Browser storage is unavailable. Export your build to keep a copy.'); return false; } }
function cleanString(value,max=100) { return typeof value === 'string' ? value.slice(0,max).replace(/[\u0000-\u001f]/g,'') : ''; }
function builds() { const data = (storageRead(STORAGE,null) ?? storageRead(LEGACY_STORAGE,[])); return Array.isArray(data) ? data.filter(x=>x && typeof x==='object' && typeof x.id==='string' && x.config && typeof x.config==='object').slice(0,50) : []; }
function clearSharedLink() { if(location.hash.startsWith('#build=')) history.replaceState(null,'',location.pathname+location.search); }
function stamp() { return new Date().toISOString(); }
function filename(extension) { return (buildName || `${config.family}-${config.width}x${number(config.length)}`).toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').slice(0,80) + '.' + extension; }
function download(content,type,name) { const url=URL.createObjectURL(new Blob([content],{type})); const a=element('a'); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),5000); }
function restore(raw) { const payload = raw?.config ? raw : {config:raw}; config=normalizeConfig(payload.config); buildName=cleanString(payload.name,80); company=cleanString(payload.company,100); savedId=null; }
try {
  if (location.hash.startsWith('#build=')) {
    if (location.hash.length > 12000) throw Error('Build link is too large.');
    restore(JSON.parse(decodeURIComponent(location.hash.slice(7))));
  } else { const current=(storageRead(AUTOSAVE,null) ?? storageRead(LEGACY_AUTOSAVE,null)); if(current) restore(current); }
} catch { toast('That build link could not be opened. A new build is ready.'); }

function makeSelect(id,values,value,format) { const control=$(id); control.replaceChildren(...values.map(v=>{const o=element('option',format(v));o.value=v;return o;}));control.value=value;control.disabled=values.length===1; }
function updateModelSelect() {
  const select=$('model');
  select.replaceChildren(...MODELS.filter(m=>m.family===config.family).map(m=>{const o=element('option',m.label);o.value=m.id;return o;}));
  select.value=config.modelId;
}
function optionsRender() {
  const price=priceConfiguration(config);
  $('options-list').replaceChildren(...OPTIONS.filter(o=>o.families.includes(config.family)).map(option=>{
    const label=element('label',undefined,'option-row');
    const input=element('input'); input.type='checkbox'; input.id=`option-${option.id}`; input.checked=config.options[option.id];
    const body=element('span'); body.append(element('strong',option.label));
    const details={powerTravel:'Powered radial movement',catwalk:'Walkway with access handrails',dust:'Spray bars and water line',magnet:'Tramp-metal separation',hopper:'Larger receiving hopper'};
    body.append(element('span',details[option.id],'option-meta'));
    const exact=option.modelIds?.includes(config.modelId) && Number.isFinite(option.price);
    body.append(element('span',exact?`+ ${money(option.price)} · published option`:'Quote required','option-price'));
    label.title=option.description;label.append(input,body);
    input.addEventListener('change',()=>{ config.options[option.id]=input.checked; update(false); });
    return label;
  }));
}
function specs() {
  const model=getModel(config);
  if(config.family==='crusher') return model.specs;
  return [{label:'Conveyor length',value:`${number(config.length)} ft`},{label:'Belt width',value:`${config.width} in`},...model.specs.slice(0,2)];
}
function selectedSpecs() {
  const model=getModel(config);
  return [
    {label:'Platform',value:model.label},
    {label:config.family==='crusher'?'Reference overall length':'Conveyor length',value:`${number(config.length)} ft`},
    {label:config.modelId==='metso-np13'?'Feed opening width':config.family==='crusher'?'Discharge belt width':'Belt width',value:`${config.width} in`},
    ...(config.family==='crusher'?[]:[{label:'Illustrated incline',value:`${config.angle}°`}]),
    {label:'Illustrated finish',value:finishName()},...model.specs.filter(spec=>spec.label!=='Manufacturer')
  ];
}
function finishName() { return {'#e3aa22':'Quarry yellow','#0079b8':'Industrial blue','#e7e9e9':'Equipment white'}[config.color] || 'Custom finish'; }
function update(rebuildOptions=true) {
  config=normalizeConfig(config);
  clearSharedLink();
  const model=getModel(config), price=priceConfiguration(config);
  familyDrafts[config.family]=structuredClone(config);
  document.querySelectorAll('[data-family]').forEach(b=>{b.setAttribute('aria-selected',String(b.dataset.family===config.family));b.tabIndex=b.dataset.family===config.family?0:-1;});
  updateModelSelect();
  makeSelect('length',model.lengths,config.length,v=>`${number(v)} ft`);
  makeSelect('width',model.widths,config.width,v=>`${v} in`);
  text('length-label',config.family==='crusher'?'Reference length':'Conveyor length');
  text('width-label',config.modelId==='metso-np13'?'Feed opening':config.family==='crusher'?'Discharge belt':'Belt width');
  $('angle').min=model.angles[0];$('angle').max=model.angles[1];$('angle').value=config.angle;$('angle').disabled=model.angles[0]===model.angles[1];
  $('angle').hidden=config.family==='crusher';
  document.querySelector('.angle-label').hidden=config.family==='crusher';
  text('angle-output',`${config.angle}°`);
  text('dimension-note',config.family==='crusher'?'Published reference dimensions. Plant layout and accessory geometry are schematic.':config.modelId.startsWith('ironcity')?'Incline is a visualization setting; confirm operating limits with the supplier.':'Dimensions follow published ranges. Incline and discharge height are illustrative.');
  text('model-description',model.description);
  text('manufacturer-note',price.base===null?'Application-specific platform · supplier quote required':'Published supplier reference · exact equipment source linked in review');
  text('model-eyebrow','EQUIPMENT VISUALIZATION');
  text('model-title',config.family==='crusher'?model.label:FAMILIES[config.family].label);
  text('model-subtitle',config.family==='crusher'?`${model.crusherType.toUpperCase()} · schematic equipment model`:`${config.width} in × ${number(config.length)} ft · ${config.angle}° incline`);
  if(rebuildOptions) optionsRender();
  $('spec-strip').replaceChildren(...specs().map(spec=>{const div=element('div');div.append(element('dt',spec.label),element('dd',spec.value));return div;}));
  text('price-label',price.base===null?'SUPPLIER PRICING':price.quoteRequired?'PUBLISHED SUBTOTAL · USD':'ADVERTISED STARTING PRICE · USD');
  text('price-total',price.base===null?'Quote required':money(price.knownTotal));
  text('price-caption',price.base===null?'Base equipment and selected options need a current supplier quote.':price.quoteRequired?`${price.quoteItems.length} selected option${price.quoteItems.length===1?'':'s'} require a quote and are excluded.`:'Exact listed equipment size. Freight, tax and installation excluded.');
  text('pricing-footnote',price.base===null?(config.family==='stacker'?'For published prices, choose a price reference under “Equipment platform.”':'Specifications from official product sources. Supplier quote required for equipment and options.'):`Published reference · checked Dec 13, 2026 · see exact supplier scope in build review`);
  document.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===config.color)));
  text('finish-label',finishName());
  if(viewer) viewer.update(config);
  storageWrite(AUTOSAVE,{config,name:buildName,company});
  text('saved-count',builds().length);
}

function applyTheme(value) {
  theme = value === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  const isDark = theme === 'dark';
  $('theme-toggle').setAttribute('aria-pressed', String(isDark));
  $('theme-toggle').setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  $('theme-toggle').title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  text('theme-label', isDark ? 'Light mode' : 'Dark mode');
  document.querySelector('meta[name="theme-color"]').setAttribute('content', isDark ? '#101820' : '#f4f5f6');
  viewer?.setTheme(theme);
}
applyTheme(theme);
$('theme-toggle').addEventListener('click', () => {
  applyTheme(theme === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('aggregate-studio-theme', theme); } catch { /* Theme remains available for the current session. */ }
});

$('model').addEventListener('change',()=>{const m=MODELS.find(m=>m.id===$('model').value);config={...config,modelId:m.id,length:m.length,width:m.width,angle:m.angle};update();});
$('length').addEventListener('change',()=>{config.length=Number($('length').value);update(false);});
$('width').addEventListener('change',()=>{config.width=Number($('width').value);update(false);});
$('angle').addEventListener('input',()=>{config.angle=Number($('angle').value);update(false);});
document.querySelectorAll('[data-family]').forEach((b,i,buttons)=>{
  b.addEventListener('click',()=>{familyDrafts[config.family]=structuredClone(config);config=familyDrafts[b.dataset.family]||defaultConfig(b.dataset.family);savedId=null;update();});
  b.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;buttons[n].click();buttons[n].focus();}});
});
document.querySelectorAll('[data-color]').forEach(b=>b.addEventListener('click',()=>{config.color=b.dataset.color;update(false);}));
$('new-build').addEventListener('click',()=>{config=defaultConfig(config.family);savedId=null;buildName='';company='';update();toast('New build ready.');});
$('nav-configure').addEventListener('click',()=>$('configuration').focus());

function showDialog(id) { $(id).showModal(); }
document.querySelectorAll('.close-dialog').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
function sourceLink(sourceId) { const source=SOURCES.find(s=>s.id===sourceId); if(!source) return element('span','Supplier quotation required');const a=element('a',source.title);a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';return a; }
function renderSources(){
  $('sources-list').replaceChildren(...SOURCES.map(s=>{const div=element('article',undefined,'source-card');div.append(sourceLink(s.id),element('p',s.note),element('small',`Checked ${s.checked}${s.published?' · Published '+s.published:''}`));return div;}));
  showDialog('sources-dialog');
}
for (const id of ['nav-sources','footer-sources']) $(id).addEventListener('click',renderSources);
function pricingLines() { const p=priceConfiguration(config);return [{label:'Base equipment',amount:p.base,sourceId:p.sourceId},...p.lines]; }
function summary() {
  const model=getModel(config), price=priceConfiguration(config);
  try { if(viewer){$('summary-image').src=viewer.screenshot();$('summary-image').hidden=false;}else $('summary-image').hidden=true; } catch { $('summary-image').hidden=true; }
  text('summary-family',FAMILIES[config.family].label.toUpperCase()); text('summary-title',model.label);text('summary-description',model.description);
  $('build-name').value=buildName;$('customer-company').value=company;
  $('summary-specs').replaceChildren(...selectedSpecs().map(s=>{const div=element('div');div.append(element('dt',s.label),element('dd',s.value));return div;}));
  $('summary-lines').replaceChildren(...pricingLines().map(line=>{const div=element('div',undefined,'price-line');div.append(element('span',line.label),element('span',line.amount===null?'Quote required':money(line.amount)));return div;}));
  text('summary-total-label',price.quoteRequired?'Published subtotal (incomplete)':'Advertised starting subtotal');
  text('summary-total',price.base===null?'Quote required':money(price.knownTotal));
  text('summary-pricing-note',price.basis+(price.quoteItems.length?' Quote needed: '+price.quoteItems.join(', ')+'.':''));
  const ids=[...new Set([...model.sourceIds,price.sourceId,...price.lines.map(l=>l.sourceId)].filter(Boolean))];
  $('summary-sources').replaceChildren(...ids.map(sourceLink));
  showDialog('review-dialog');
}
$('review-build').addEventListener('click',summary);
$('build-name').addEventListener('input',()=>{clearSharedLink();buildName=cleanString($('build-name').value,80);storageWrite(AUTOSAVE,{config,name:buildName,company});});
$('customer-company').addEventListener('input',()=>{clearSharedLink();company=cleanString($('customer-company').value,100);storageWrite(AUTOSAVE,{config,name:buildName,company});});
function save(){
  const list=builds(); const id=savedId||globalThis.crypto?.randomUUID?.()||String(Date.now());
  const item={id,name:buildName||`${FAMILIES[config.family].label} · ${config.width} × ${number(config.length)}`,company,config:normalizeConfig(config),updated:stamp()};
  const old=list.findIndex(b=>b.id===id);if(old>=0) list[old]=item;else list.unshift(item);
  if(storageWrite(STORAGE,list.slice(0,50))){savedId=id;text('saved-count',list.slice(0,50).length);toast('Build saved in this browser.');}
}
$('save-build').addEventListener('click',save);
$('save-summary').addEventListener('click',save);
function renderSaved(){
  const list=builds();
  if(!list.length) {$('saved-list').replaceChildren(element('p','No saved builds yet. Configure equipment and select “Save build.”','empty-state'));return;}
  $('saved-list').replaceChildren(...list.map(item=>{
    const c=normalizeConfig(item.config), card=element('article',undefined,'saved-card'), info=element('div'), actions=element('div');
    info.append(element('h3',cleanString(item.name,80)||FAMILIES[c.family].label),element('p',getModel(c).label));
    const updated=new Date(item.updated);info.append(element('small',Number.isNaN(updated.getTime())?'Saved build':updated.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})));
    const load=element('button','Open','button secondary');load.addEventListener('click',()=>{restore(item);savedId=item.id;update();$('saved-dialog').close();toast('Saved build opened.');});
    const remove=element('button','Delete','button secondary');remove.setAttribute('aria-label',`Delete ${cleanString(item.name,80)||'saved build'}`);remove.addEventListener('click',()=>{if(storageWrite(STORAGE,builds().filter(b=>b.id!==item.id))){if(savedId===item.id)savedId=null;renderSaved();text('saved-count',builds().length);toast('Saved build deleted.');}});
    actions.append(load,remove);card.append(info,actions);return card;
  }));
}
$('nav-saved').addEventListener('click',()=>{renderSaved();showDialog('saved-dialog');});
function payload(){ return {schemaVersion:2,name:buildName,company,config:normalizeConfig(config),exportedAt:stamp(),pricing:priceConfiguration(config),notice:'Demonstration only. Public reference prices are not binding supplier quotations. Unknown prices require a quote.'}; }
$('export-json').addEventListener('click',()=>{download(JSON.stringify(payload(),null,2),'application/json',filename('json'));toast('Portable build exported.');});
$('print-build').addEventListener('click',()=>window.print());
$('download-rfq').addEventListener('click',()=>{
  const model=getModel(config),price=priceConfiguration(config);
  const lines=['REQUEST FOR QUOTATION — DRAFT','Aggregate Equipment Studio',`Prepared: ${stamp().slice(0,10)}`,`Build: ${buildName||model.label}`,`Company / project: ${company||'Not provided'}`,'',`Equipment: ${model.label}`,'Supplier: To be selected; see pricing reference source','',...selectedSpecs().map(s=>`${s.label}: ${s.value}`),'','EQUIPMENT & SELECTED OPTIONS',...pricingLines().map(l=>`${l.label}: ${l.amount===null?'Quote required':money(l.amount)+' USD'}`),'',`Published subtotal: ${price.base===null?'Quote required':money(price.knownTotal)+' USD'}`,price.basis,'','Please provide a written quotation with equipment scope, confirmed specifications, option compatibility, lead time, freight, tax, installation and commissioning.','No request has been sent from this demonstration.','Conceptual model is not a fabrication or engineering drawing.','','SOURCES',...new Set([...model.sourceIds,price.sourceId,...price.lines.map(l=>l.sourceId)].filter(Boolean).map(id=>SOURCES.find(s=>s.id===id)?.url).filter(Boolean))];
  download(lines.join('\n'),'text/plain;charset=utf-8',filename('rfq.txt'));toast('RFQ draft downloaded. Ready to share with your supplier.');
});
$('share-build').addEventListener('click',async()=>{
  const url=new URL(location.href);url.hash='build='+encodeURIComponent(JSON.stringify({config,name:buildName,company}));
  try {await navigator.clipboard.writeText(url.href);toast('Build link copied.');}catch{history.replaceState(null,'',url);toast('Build link is in your address bar. Copy it to share.');}
});
$('import-build').addEventListener('click',()=>$('import-file').click());
$('import-file').addEventListener('change',async()=>{
  const file=$('import-file').files[0];if(!file)return;
  try{if(file.size>100000)throw Error('File too large');const data=JSON.parse(await file.text());if(!data||typeof data!=='object'||!data.config||!MODELS.some(m=>m.id===data.config.modelId))throw Error('Invalid build');restore(data);update();toast('Build imported. Pricing refreshed from the current catalog.');}catch{toast('Could not import that file. Select an Equipment Studio JSON export.');}finally{$('import-file').value='';}
});
$('export-model').addEventListener('click',()=>{if(viewer){viewer.downloadModel();toast('OBJ model and MTL materials exported. Keep both files together.');}else toast('3D export needs WebGL. Open the demo in a browser with WebGL enabled.');});
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{if(!viewer)return;viewer.setView(b.dataset.view);document.querySelectorAll('[data-view]').forEach(v=>v.setAttribute('aria-pressed',String(v===b)));rotating=false;$('rotate').setAttribute('aria-pressed','false');}));
$('rotate').addEventListener('click',()=>{if(viewer){rotating=viewer.toggleRotate();$('rotate').setAttribute('aria-pressed',String(rotating));}});
$('dimensions').addEventListener('click',()=>{dimensions=!dimensions;viewer?.setDimensions(dimensions);$('dimensions').setAttribute('aria-pressed',String(dimensions));});
$('operate').addEventListener('click',()=>{operating=!operating;viewer?.setOperating(operating);$('operate').setAttribute('aria-pressed',String(operating));$('operate').replaceChildren(element('span',operating?'Ⅱ':'▷'),document.createTextNode(operating?'Pause equipment':'Run equipment'));});
$('reset-view').addEventListener('click',()=>{viewer?.reset();document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view==='perspective')));rotating=false;$('rotate').setAttribute('aria-pressed','false');});

update();
try {
  const { EquipmentViewer }=await import('./viewer.js');
  $('viewer').replaceChildren();
  viewer=new EquipmentViewer($('viewer'));
  viewer.setTheme(theme);
  viewer.update(config);
} catch(error) {
  console.error('3D viewer initialization failed',error);
  $('viewer').replaceChildren(element('div','The interactive model needs WebGL. Enable hardware acceleration in your browser and reload. You can still configure, save and export the equipment summary.','webgl-fallback'));
  document.querySelectorAll('.view-toolbar button, #operate, #export-model').forEach(b=>b.disabled=true);
  text('model-title',getModel(config).label);document.querySelector('.model-status').hidden=true;
}
