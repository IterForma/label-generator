(() => {'use strict';
const $=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg';
const field=$('code'),preview=$('dm-preview'),status=$('dm-status');
if(field){const carried=AppSettings.takeWindowState();if(carried){if(typeof carried.value==='string')field.value=carried.value;if(typeof carried.bulk==='string')$('dm-bulk').value=carried.bulk}else if(location.hash.startsWith('#value=')){try{field.value=decodeURIComponent(location.hash.slice(7));history.replaceState(null,'',location.pathname+location.search)}catch{}}}

function normalize(raw){let value=raw.trim();if(!value)throw Error('Введите код маркировки.');
if(value.startsWith(']d2'))value=value.slice(3);
value=value.replace(/\\x1[dD]|\\u001[dD]|\[GS\]|<GS>/g,'\x1d');
if(/^\(\d{2,4}\)/.test(value)){
const matches=[...value.matchAll(/\((\d{2,4})\)([^()]*)/g)];
if(!matches.length||matches.map(m=>m[0]).join('')!==value)throw Error('Некорректный формат AI в скобках.');
let out='';for(let i=0;i<matches.length;i++){const ai=matches[i][1],v=matches[i][2];
if(ai==='01'&&(!/^\d{14}$/.test(v)))throw Error('AI (01) должен содержать 14 цифр GTIN.');
if(!v)throw Error(`Пустое значение AI (${ai}).`);
out+=ai+v;
if(i<matches.length-1&&!['00','01','02','11','12','13','15','16','17','20'].includes(ai))out+='\x1d';
}value=out;}
if(/[\r\n]/.test(value))throw Error('Один код не должен содержать переводов строк.');
return value;
}
function makeSVG(raw){const value=normalize(raw),m=GS1DataMatrix.matrix(value),n=m.length,quiet=2,side=n+quiet*2,paths=[];
for(let y=0;y<n;y++){let x=0;while(x<n){if(!m[y][x]){x++;continue}let a=x;while(x<n&&m[y][x])x++;paths.push(`M${a+quiet} ${y+quiet}h${x-a}v1h-${x-a}z`);}}
const font='Arial, DejaVu Sans, sans-serif',size=side*.042,step=size*1.25,gap=side*.016;
const measure=document.createElement('canvas').getContext('2d');measure.font=`400 ${size}px ${font}`;
// Display the complete entered data, with invisible GS made explicit.
// Preserve parenthesised application identifiers when provided.
const human=raw.trim().replace(/\x1d/g,'[GS]').replace(/\\x1[dD]|\\u001[dD]|<GS>/g,'[GS]');
const lines=[];let line='';
for(const ch of human.match(/\[GS\]|\(\d{2,4}\)|[\s\S]/gu)||[]){
 if(line&&measure.measureText(line+ch).width>side*.94){lines.push(line);line=''}
 line+=ch;
}
if(line)lines.push(line);
const height=side+gap+lines.length*step+size*.22;
const svg=document.createElementNS(NS,'svg');svg.setAttribute('xmlns',NS);svg.setAttribute('viewBox',`0 0 ${side} ${height}`);svg.setAttribute('width','260');svg.setAttribute('height',String(260*height/side));svg.setAttribute('role','img');svg.setAttribute('aria-label','GS1 DataMatrix ECC200');
const bg=document.createElementNS(NS,'rect');bg.setAttribute('width',side);bg.setAttribute('height',height);bg.setAttribute('fill','#fff');svg.append(bg);
const path=document.createElementNS(NS,'path');path.setAttribute('d',paths.join(''));path.setAttribute('fill','#000');svg.append(path);
for(const [i,line] of lines.entries()){
 const text=document.createElementNS(NS,'text');
 for(const [k,v] of Object.entries({x:side/2,y:side+gap+size+i*step,fill:'#000','text-anchor':'middle','font-size':size,'font-weight':400,'font-family':font}))text.setAttribute(k,String(v));
 text.textContent=line;svg.append(text);
}
return svg;
}
function render(){try{const svg=makeSVG(field.value);preview.replaceChildren(svg);status.classList.remove('error');status.textContent=AppSettings.t(`Готово: ${GS1DataMatrix.matrix(normalize(field.value)).length} × ${GS1DataMatrix.matrix(normalize(field.value)).length} модулей. Проверьте код сканером до печати тиража.`);return svg;}catch(e){preview.replaceChildren();status.classList.add('error');status.textContent=AppSettings.t(e.message);return null;}}
function serialize(svg){return new XMLSerializer().serializeToString(svg)}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function print(values){const r=AppSettings.openPrintJob('dm',values);if(r!=='opened'){status.classList.add('error');status.textContent=AppSettings.t(r==='too-large'?'Слишком большой пакет печати. Разделите значения на несколько групп.':'Разрешите открытие вкладки печати.')}}
if(!field && $('print-area')){(globalThis.LabelPrintRenderers ||= {}).dm=(value)=>makeSVG(value);return}
$('dm-svg').addEventListener('click',()=>{const svg=render();if(svg)download(new Blob([serialize(svg)],{type:'image/svg+xml;charset=utf-8'}),'gs1-datamatrix.svg')});
$('dm-png').addEventListener('click',()=>{const svg=render();if(!svg)return;const blob=new Blob([serialize(svg)],{type:'image/svg+xml'}),url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=1040;const vb=svg.getAttribute('viewBox').split(/\s+/).map(Number);c.height=Math.round(1040*vb[3]/vb[2]);const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(b=>{if(b)download(b,'gs1-datamatrix.png')},'image/png')};img.onerror=()=>{URL.revokeObjectURL(url);status.textContent=AppSettings.t('Ошибка PNG.')};img.src=url});
$('dm-print').addEventListener('click',()=>{const svg=render();if(svg)print([field.value])});
$('dm-bulk-print').addEventListener('click',()=>{const values=$('dm-bulk').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);if(!values.length||values.length>100){status.textContent=AppSettings.t('Введите от 1 до 100 кодов, каждый на новой строке.');return}try{for(const v of values)makeSVG(v);print(values)}catch(e){status.classList.add('error');status.textContent=AppSettings.t(e.message)}});
async function openStandalone(){const ok=await AppSettings.openTab('dm.html',{value:field.value,bulk:$('dm-bulk').value});if(!ok)status.textContent=AppSettings.t('Не удалось открыть страницу: проверьте блокировку всплывающих окон.');}
$('open-window')?.addEventListener('click',openStandalone);
field.addEventListener('input',render);if(field.value)render();
})();
