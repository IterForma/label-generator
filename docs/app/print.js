/* The SVG stays a real SVG DOM on paper, never rasterized via Canvas. */
(() => {
  'use strict';
  const area = document.getElementById('print-area');
  const status = document.getElementById('print-status');
  const button = document.getElementById('print-again');
  button.addEventListener('click', () => window.print());

  function fail(message) {
    status.textContent = AppSettings.t(message);
    status.style.color = '#ae1e1e';
    button.disabled = true;
  }

  try {
    const paper = AppSettings.paperSize();
    const settings = document.createElement('style');
    settings.textContent = `@page{size:${paper.width}mm ${paper.height}mm;margin:0}:root{--paper-w:${paper.width}mm;--paper-h:${paper.height}mm}`;
    document.head.appendChild(settings);
    let scaledDown = false;
    const hash = location.hash;
    let sources;
    if(hash.startsWith('#job=')){
      const job=JSON.parse(decodeURIComponent(hash.slice(5)));
      history.replaceState(null,'',location.pathname+location.search);
      const allowed=new Set(['qr','dm','barcode','multi']);
      if(!job || !allowed.has(job.kind) || !Array.isArray(job.values) || job.values.length<1 || job.values.length>100 ||
         job.values.some(v=>typeof v!=='string'||!v.length||v.length>10000) || typeof job.label!=='string' || job.label.length>96)
        throw Error('Некорректный набор баннеров.');
      const render=globalThis.LabelPrintRenderers?.[job.kind];
      if(typeof render!=='function')throw Error('Не удалось подготовить SVG для печати.');
      const serializer=new XMLSerializer();
      sources=job.values.map((value,index)=>serializer.serializeToString(render(value,index,job.label)));
    }
    else if (hash.startsWith('#batch=')) sources = JSON.parse(decodeURIComponent(hash.slice(7)));
    else if (hash.startsWith('#svg=')) sources = [decodeURIComponent(hash.slice(5))];
    else throw new Error('Нет данных для печати.');
    if (!Array.isArray(sources) || sources.length < 1 || sources.length > 100 || sources.some(x => typeof x !== 'string' || x.length > 500000)) throw new Error('Некорректный набор баннеров.');
    history.replaceState(null, '', location.pathname + location.search);
    const allowedTags = new Set(['svg', 'title', 'rect', 'defs', 'path', 'g', 'use', 'text', 'tspan']);
    const allowedAttrs = new Set(['xmlns', 'width', 'height', 'viewBox', 'role', 'aria-label', 'fill', 'fill-rule', 'd', 'id', 'transform', 'href', 'x', 'y', 'rx', 'font-family', 'font-size', 'font-weight', 'text-anchor']);
    const items=[];
    for (const source of sources) {
      const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
      const root = doc.documentElement;
      if (root.namespaceURI !== 'http://www.w3.org/2000/svg' || root.localName !== 'svg' || doc.querySelector('parsererror')) throw new Error('Некорректный SVG.');
      for (const element of [root, ...root.querySelectorAll('*')]) {
        if (!allowedTags.has(element.localName)) throw new Error('Недопустимый элемент SVG.');
        for (const attr of element.attributes) {
          if (!allowedAttrs.has(attr.name)) throw new Error('Недопустимый атрибут SVG.');
          if (attr.name === 'href' && !/^#qr-matrix(?:-[0-9]{1,3})?$/.test(attr.value)) throw new Error('Недопустимая SVG-ссылка.');
        }
      }
      const item = document.createElement('div'); item.className = 'print-item';
      const vb = root.getAttribute('viewBox')?.trim().split(/\s+/).map(Number);
      if(vb?.length !== 4 || vb.some(n=>!Number.isFinite(n)))throw new Error('Некорректный SVG.');
      const kind = vb[2]===40 && vb[3]===52.5 ? 'multi' : (root.getAttribute('aria-label')==='GS1 DataMatrix ECC200'||vb[2]===vb[3]) ? 'dm' : 'regular';
      const size=AppSettings.printSize(vb,kind);
      if(size.shrunk)scaledDown=true;
      const imported=document.importNode(root,true);
      imported.style.width=size.width+'mm';imported.style.height=size.height+'mm';
      item.appendChild(imported);items.push(item);
    }
    for(const item of items)area.appendChild(item);
    status.textContent = AppSettings.t(`Готово баннеров: ${sources.length}. Откроется диалог печати.`) + ` ${paper.width} × ${paper.height} mm.` + (scaledDown?' '+AppSettings.t('Внимание: изображение уменьшено под выбранную бумагу. Проверьте считывание.'):'');
    // The print call happens in this independent tab, even after popup closes.
    Promise.resolve(document.fonts ? document.fonts.ready : undefined).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
    });
  } catch (error) {
    fail(error.message || 'Не удалось подготовить SVG для печати.');
  }
})();
