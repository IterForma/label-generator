(()=>{
 'use strict';
 const $=id=>document.getElementById(id),t=AppSettings.t,ns='http://www.w3.org/2000/svg';
 const field=$('multi-value'),labelField=$('multi-label'),preview=$('multi-preview'),status=$('status');
 const FONT='"DejaVu Sans", Arial, sans-serif',ctx=document.createElement('canvas').getContext('2d');
 function points(v){return typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(v),x=>x.segment):Array.from(v)}
 function labelValue(){let v='';for(const c of points(labelField.value).slice(0,20)){if(v.length+c.length>96)break;v+=c}
  if(v!==labelField.value)labelField.value=v;$('multi-count').textContent=points(v).length+' / 20';return v.trim().replace(/\s+/gu,' ')}
 if(field && labelField){
 try{labelField.value=localStorage.getItem('label-generator.custom-label.v1')||''}catch{}
 const carried=AppSettings.takeWindowState();
 if(carried){if(typeof carried.value==='string')field.value=carried.value;if(typeof carried.label==='string')labelField.value=carried.label;if(typeof carried.bulk==='string')$('multi-bulk').value=carried.bulk}
 else if(location.hash.startsWith('#multi=')){try{const s=JSON.parse(decodeURIComponent(location.hash.slice(7)));if(typeof s.value==='string')field.value=s.value;if(typeof s.label==='string')labelField.value=s.label;history.replaceState(null,'',location.pathname+location.search)}catch{}}
 }
 function node(name,attrs={},parent){const e=document.createElementNS(ns,name);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(parent)parent.appendChild(e);return e}
 function tw(s,size){ctx.font='800 '+size+'px '+FONT;return ctx.measureText(s).width}
 function text(svg,s,x,y,size){const n=node('text',{x,y,fill:'#000','text-anchor':'middle','font-size':size,'font-weight':800,'font-family':FONT},svg);n.textContent=s}
 function qr(svg,value,x,y,side,version=-1){
  const q=new QRCodeLib.QRCode(version,QRCodeLib.ErrorCorrectLevel.H);q.addData(value);q.make();
  const n=q.getModuleCount(),module=side/(n+8);let d='';
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))d+=`M${j+4} ${i+4}h1v1h-1z`;
  const g=node('g',{transform:`translate(${x} ${y}) scale(${module})`},svg);node('path',{d,fill:'#000'},g);return module;
 }
 function bars(svg,value,x,y,length,height){
  const b=Code128.encodeCompact(value),module=length/b.width;
  const g=node('g',{transform:`translate(${x+height} ${y}) rotate(90) scale(${module} 1)`},svg);
  for(const [x,w]of b.bars)node('rect',{x,y:0,width:w,height,fill:'#000'},g);return module;
 }
 function above(svg,s){
  if(!s)return;let size=6.1;
  for(;size>=3;size-=.1)if(tw(s,size)<=14){text(svg,s,20,6.6+size*.34,size);return}
  const a=points(s);let best=null;
  for(const wordOnly of [true,false]){
   for(let sz=4.2;sz>=2.2&&!best;sz-=.1){
    for(let i=1;i<a.length;i++){
     if(wordOnly&&!(/\s/u.test(a[i-1])||/\s/u.test(a[i])))continue;
     const lines=[a.slice(0,i).join('').trimEnd(),a.slice(i).join('').trimStart()];
     if(lines.every(l=>l&&tw(l,sz)<=14)){const diff=Math.abs(tw(lines[0],sz)-tw(lines[1],sz));if(!best||diff<best.diff)best={lines,sz,diff}}
    }
   }
   if(best)break;
  }
  if(!best)throw Error('Надпись слишком широкая: сократите её или используйте более узкие символы.');
  text(svg,best.lines[0],20,5.4,best.sz);text(svg,best.lines[1],20,5.4+best.sz*1.1,best.sz);
 }
 function bottom(svg,value){
  const a=points(value),last=a.slice(-4).join(''),head=a.slice(0,-4).join('');
  let big=5.2;while(tw(last,big)>14&&big>2.2)big-=.1;
  if(head){let small=3.2;while(tw(head,small)>14&&small>1.8)small-=.1;
   if(tw(head,small)>14)throw Error('Код слишком длинный.');
   text(svg,head,20,45.0,small);
  }
  text(svg,last,20,50.5,big);
 }
 function build(main,label=''){
  if(!main)throw Error('Введите значение для генерации баннера.');
  const svg=node('svg',{xmlns:ns,width:'40mm',height:'52.5mm',viewBox:'0 0 40 52.5',role:'img','aria-label':'Multi-code'});
  node('rect',{width:40,height:52.5,fill:'#fff'},svg);
  const modules=[qr(svg,main,5.5,10.7,29,11),qr(svg,main,.5,.2,12),qr(svg,main,27.5,.2,12),qr(svg,main,.5,40,12),qr(svg,main,27.5,40,12),bars(svg,main,.1,10.7,30.5,5.4),bars(svg,main,34.5,10.7,30.5,5.4)];
  above(svg,label);bottom(svg,main);
  const paper=AppSettings.printSize([0,0,40,52.5],'multi'),scale=paper.width/40;
  const narrowest=Math.min(...modules)*scale;return {svg,warning:narrowest<.25,blocked:narrowest<.19,modules};
 }
 function setStatus(s,error=false){status.textContent=t(s);status.classList.toggle('error',error)}
 function render(){const label=labelValue();try{const r=build(field.value.trim(),label);preview.replaceChildren(r.svg);
  $('multi-svg').disabled=$('multi-png').disabled=false;$('multi-print').disabled=r.blocked;
  setStatus(r.blocked?'Штрихкод слишком плотный для обычной печати 203 dpi. Используйте более короткое значение или больший формат.':r.warning?'Плотная этикетка: обязательно проверьте пробный оттиск сканером.':'Готово. Перед тиражом проверьте сканером.',r.warning);return r;
 }catch(e){preview.replaceChildren();$('multi-svg').disabled=$('multi-png').disabled=$('multi-print').disabled=true;setStatus(field.value.trim()?(/^[\u0400-\u04ff]/u.test(e.message)?e.message:'Ошибка генерации. Проверьте значения.'):'Введите значение для генерации баннера.',!!field.value.trim());return null}}
 function serialize(svg){return new XMLSerializer().serializeToString(svg)}
 function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
 function print(values,label){const r=AppSettings.openPrintJob('multi',values,label);if(r!=='opened')setStatus(r==='too-large'?'Слишком большой пакет печати. Разделите значения на несколько групп.':'Разрешите открытие вкладки печати.',true)}
 if(!field && $('print-area')){
  (globalThis.LabelPrintRenderers ||= {}).multi=(value,index,label)=>{const r=build(value,label);if(r.blocked)throw Error('Штрихкод слишком плотный для обычной печати 203 dpi. Используйте более короткое значение или больший формат.');return r.svg};
  return;
 }
 $('multi-svg').addEventListener('click',()=>{const r=render();if(r)download(new Blob([serialize(r.svg)],{type:'image/svg+xml;charset=utf-8'}),'multi-label.svg')});
 $('multi-png').addEventListener('click',()=>{const r=render();if(!r)return;const u=URL.createObjectURL(new Blob([serialize(r.svg)],{type:'image/svg+xml'})),img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=800;c.height=1050;const g=c.getContext('2d');g.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>{if(b)download(b,'multi-label.png')},'image/png')};img.onerror=()=>{URL.revokeObjectURL(u);setStatus('Ошибка PNG.',true)};img.src=u});
 $('multi-print').addEventListener('click',()=>{const r=render();if(r&&!r.blocked)print([field.value.trim()],labelValue())});
 $('multi-bulk-print').addEventListener('click',()=>{const values=$('multi-bulk').value.split(/[,\r\n]+/).map(x=>x.trim()).filter(Boolean);if(!values.length||values.length>100){setStatus('Введите от 1 до 100 значений.',true);return}
  try{const label=labelValue();const rows=values.map(v=>build(v,label));if(rows.some(r=>r.blocked)){setStatus('Штрихкод слишком плотный для обычной печати 203 dpi. Используйте более короткое значение или больший формат.',true);return}print(values,label)}catch(e){setStatus(/^[\u0400-\u04ff]/u.test(e.message)?e.message:'Ошибка генерации. Проверьте значения.',true)}});
 async function openStandalone(){const ok=await AppSettings.openTab('multi.html',{value:field.value,label:labelValue(),bulk:$('multi-bulk').value});if(!ok)setStatus('Не удалось открыть страницу: проверьте блокировку всплывающих окон.',true)}
 $('open-window')?.addEventListener('click',openStandalone);
 field.addEventListener('input',render);
 labelField.addEventListener('input',()=>{try{localStorage.setItem('label-generator.custom-label.v1',labelValue())}catch{}render()});
 render();
})();
