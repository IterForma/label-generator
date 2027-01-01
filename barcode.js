(() => {'use strict';
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
const field=$('barcode-value'),preview=$('barcode-preview'),status=$('barcode-status');
if(field){const carried=AppSettings.takeWindowState();if(carried){if(typeof carried.value==='string')field.value=carried.value;if(typeof carried.bulk==='string')$('barcode-bulk').value=carried.bulk}else if(location.hash.startsWith('#value=')){try{field.value=decodeURIComponent(location.hash.slice(7));history.replaceState(null,'',location.pathname+location.search)}catch{}}}

function node(name,attrs={},parent){const el=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(parent)parent.appendChild(el);return el;}
function makeSVG(value){const {bars,width}=Code128.encode(value);
 const svg=node('svg',{xmlns:NS,viewBox:'0 0 800 560',width:400,height:280,role:'img','aria-label':'Code 128'});
 node('rect',{width:800,height:560,fill:'#fff'},svg);
 // Bars occupy the full banner width except quiet zones. The lower portion contains the caption.
 const scale=760/width, g=node('g',{transform:`translate(20 24) scale(${scale} 1)`},svg);
 for(const [x,w] of bars)node('rect',{x,y:0,width:w,height:350,fill:'#000'},g);
 const prefix=value.slice(0,-4),suffix=value.slice(-4);
 // Adaptive text width, keeps the entire caption inside the printable SVG.
 const fontSize=Math.min(75,Math.max(26,760/(value.length*0.64)));
 const group=node('text',{'font-family':'Arial, DejaVu Sans, sans-serif','font-size':fontSize,'text-anchor':'middle',x:400,y:492},svg);
 const a=node('tspan',{fill:'#686868','font-weight':600},group);a.textContent=prefix;
 const b=node('tspan',{fill:'#111','font-weight':900,'font-size':fontSize*1.12},group);b.textContent=suffix;
 return svg;
}
function serialize(svg){return new XMLSerializer().serializeToString(svg)}
function render(){try{const svg=makeSVG(field.value.trim());preview.replaceChildren(svg);status.classList.remove('error');status.textContent=AppSettings.t('Готово. Code 128 B с контрольной суммой.');return svg}catch(e){preview.replaceChildren();status.classList.add('error');status.textContent=AppSettings.t(e.message);return null}}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function print(values){const r=AppSettings.openPrintJob('barcode',values);if(r!=='opened'){status.classList.add('error');status.textContent=AppSettings.t(r==='too-large'?'Слишком большой пакет печати. Разделите значения на несколько групп.':'Разрешите открытие вкладки печати.')}}
if(!field && $('print-area')){(globalThis.LabelPrintRenderers ||= {}).barcode=(value)=>makeSVG(value);return}
$('barcode-svg').addEventListener('click',()=>{const svg=render();if(svg)download(new Blob([serialize(svg)],{type:'image/svg+xml;charset=utf-8'}),'code128.svg')});
$('barcode-png').addEventListener('click',()=>{const svg=render();if(!svg)return;const blob=new Blob([serialize(svg)],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=1600;c.height=1120;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(b=>{if(b)download(b,'code128.png')},'image/png')};img.onerror=()=>{URL.revokeObjectURL(url);status.textContent=AppSettings.t('Ошибка PNG.')};img.src=url});
$('barcode-print').addEventListener('click',()=>{const svg=render();if(svg)print([field.value.trim()])});
$('barcode-bulk-print').addEventListener('click',()=>{const values=$('barcode-bulk').value.split(/[,\r\n]+/).map(v=>v.trim()).filter(Boolean);if(!values.length||values.length>100){status.classList.add('error');status.textContent=AppSettings.t('Введите от 1 до 100 значений.');return}try{for(const v of values)makeSVG(v);print(values)}catch(e){status.classList.add('error');status.textContent=AppSettings.t(e.message)}});
async function openStandalone(){const ok=await AppSettings.openTab('barcode.html',{value:field.value,bulk:$('barcode-bulk').value});if(!ok)status.textContent=AppSettings.t('Не удалось открыть страницу: проверьте блокировку всплывающих окон.');}
$('open-window')?.addEventListener('click',openStandalone);
field.addEventListener('input',render);render();
})();