/* Offline label generator 4.0 — self-contained Chrome Manifest V3 popup. */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const W = 800;
  const BASE_H = 348;
  const CAPTION_SHIFT = 95; // Поднимаем подпись ближе к QR-кодам.
  const OUTPUT_SCALE = 0.5;
  const QR_SIZE = 194;
  const QR_Y = 17;
  const QR_LEFT = 8;
  const QR_RIGHT = 591;
  const TEXT_X = 9;
  const TEXT_RIGHT = 24;
  const FOOTER_BOTTOM = 434;
  const MAX_TEXT_WIDTH = W - TEXT_X - TEXT_RIGHT;
  const FONT_FAMILY = '"DejaVu Sans", "Arial", sans-serif';
  const FONT_WEIGHT = '800';
  const textField = document.getElementById('value');
  const labelField = document.getElementById('custom-label');
  const labelCount = document.getElementById('label-count');
  const LABEL_LIMIT = 20;
  const LABEL_STORAGE = 'label-generator.custom-label.v1';
  const preview = document.getElementById('preview');
  const status = document.getElementById('status');
  const pngButton = document.getElementById('png');
  const svgButton = document.getElementById('svg');
  const printButton = document.getElementById('print');
  // Carry the current value when moving from the compact popup to index.html.
  // Fragment data is kept local and removed from the address once read.
  try { labelField.value = localStorage.getItem(LABEL_STORAGE) || ''; } catch {}
  const carried = AppSettings.takeWindowState();
  if (carried) {
    if(typeof carried.value==='string')textField.value=carried.value;
    if(typeof carried.label==='string')labelField.value=carried.label;
    if(typeof carried.bulk==='string')document.getElementById('bulk-values').value=carried.bulk;
  } else if (location.hash.startsWith('#label-state=')) {
    try {
      const state = JSON.parse(decodeURIComponent(location.hash.slice(13)));
      if (typeof state.value === 'string') textField.value = state.value;
      if (typeof state.label === 'string') labelField.value = state.label;
      history.replaceState(null, '', location.pathname + location.search);
    } catch (error) {
      console.warn('Cannot restore carried input:', error);
    }
  } else if (location.hash.startsWith('#value=')) {
    try {
      textField.value = decodeURIComponent(location.hash.slice(7));
      history.replaceState(null, '', location.pathname + location.search);
    } catch (error) {
      console.warn('Cannot restore carried input:', error);
    }
  }
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  let currentSVG = '';
  let currentHeight = BASE_H;
  let inputValid = false;

  // Kept from v2.0. Its UTF-8 byte handling is corrected in qrcode-lib.js.
  function makeQR(value) {
    const qr = new QRCodeLib.QRCode(-1, QRCodeLib.ErrorCorrectLevel.H);
    qr.addData(value);
    qr.make();
    return qr;
  }

  // One path is created from one QR matrix and reused twice via SVG <use>.
  // Coalescing horizontal runs keeps even large, dense QR codes compact.
  function qrPath(qr) {
    const n = qr.getModuleCount();
    const commands = [];
    for (let row = 0; row < n; row++) {
      let col = 0;
      while (col < n) {
        if (!qr.isDark(row, col)) { col++; continue; }
        const start = col;
        do { col++; } while (col < n && qr.isDark(row, col));
        const run = col - start;
        commands.push(`M${start} ${row}h${run}v1h-${run}z`);
      }
    }
    return commands.join('');
  }

  function el(tag, attrs = {}, parent = null) {
    const element = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      element.setAttribute(key, String(value));
    }
    if (parent) parent.appendChild(element);
    return element;
  }

  function graphemes(value) {
    if (typeof Intl.Segmenter === 'function') {
      return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value), part => part.segment);
    }
    return Array.from(value);
  }

  function font(size) { return `${FONT_WEIGHT} ${size}px ${FONT_FAMILY}`; }
  function textWidth(value, size) {
    measureCtx.font = font(size);
    return measureCtx.measureText(value).width;
  }

  // Label layout: single large line, or wrap long input without truncating data.
  // Above the reference's usual length, the canvas grows vertically as needed.
  function captionLayout(value) {
    const points = graphemes(value);
    const suffix = points.slice(-4).join('');
    const prefix = points.slice(0, -4).join('');
    const badgePad = 19;
    const gap = prefix ? 14 : 0;
    const sizeFits = size =>
      textWidth(prefix, size) + textWidth(suffix, size) + badgePad * 2 + gap <= MAX_TEXT_WIDTH;

    let oneLineSize = 88;
    while (oneLineSize > 48 && !sizeFits(oneLineSize)) oneLineSize--;
    if (sizeFits(oneLineSize)) {
      const badgeWidth = textWidth(suffix, oneLineSize) + badgePad * 2;
      return {
        size: oneLineSize, lineHeight: 108, lines: [prefix],
        suffix, badgeWidth, badgePad, gap,
        baseline: 414 - CAPTION_SHIFT, height: BASE_H
      };
    }

    // For long strings, keep a readable font; add rows and height, not ellipses.
    const size = 56;
    const badgeWidth = textWidth(suffix, size) + badgePad * 2;
    const finalCapacity = MAX_TEXT_WIDTH - badgeWidth - gap;
    const lines = [];
    const remaining = graphemes(prefix);
    while (remaining.length && textWidth(remaining.join(''), size) > finalCapacity) {
      let count = 0;
      let used = '';
      while (count < remaining.length) {
        const next = used + remaining[count];
        if (textWidth(next, size) > MAX_TEXT_WIDTH) break;
        used = next;
        count++;
      }
      if (count === 0) count = 1;
      lines.push(remaining.splice(0, count).join(''));
    }
    lines.push(remaining.join(''));
    const lineHeight = 70;
    // Keep the entire caption beneath the QR codes, no matter how long it is.
    const height = Math.max(BASE_H, 258 + lines.length * lineHeight + 38 - CAPTION_SHIFT);
    const baseline = height - 30;
    return { size, lineHeight, lines, suffix, badgeWidth, badgePad, gap, baseline, height };
  }

  // The center is reserved for an optional user label. Keep a safety
  // margin of 41+ units from both QR matrices and never touch the footer.
  // Choose the largest fitting font, preferring a single line when practical.
  const LABEL_WIDTH = 300;
  const LABEL_MAX_SIZE = 72;
  const LABEL_MIN_SIZE = 24;
  function normalizeLabelInput() {
    // Limit user-visible graphemes and raw length to keep complex Unicode safe.
    let value = '';
    for (const point of graphemes(labelField.value).slice(0, LABEL_LIMIT)) {
      if (value.length + point.length > 96) break;
      value += point;
    }
    if (value !== labelField.value) labelField.value = value;
    labelCount.textContent = `${graphemes(value).length} / ${LABEL_LIMIT}`;
    return value.trim().replace(/\s+/gu, ' ');
  }

  function customLabelLayout(value) {
    if (!value) return null;
    const points = graphemes(value);
    const fits = (line, size) => textWidth(line, size) <= LABEL_WIDTH;
    // Keep word boundaries when feasible, split long tokens by grapheme.
    // Use a single-line format if it remains comfortably readable.
    for (let size = LABEL_MAX_SIZE; size >= 42; size--) {
      if (fits(value, size)) return {size, lines: [value]};
    }
    const splits = [];
    for (let i = 1; i < points.length; i++) {
      const left = points.slice(0, i).join('').trimEnd();
      const right = points.slice(i).join('').trimStart();
      if (left && right) splits.push({lines:[left,right], wordBoundary:/\s/u.test(points[i-1]) || /\s/u.test(points[i])});
    }
    for (const wordOnly of [true, false]) {
      for (let size = 42; size >= LABEL_MIN_SIZE; size--) {
        if (fits(value, size)) return {size, lines:[value]};
        const choices = splits.filter(split => (!wordOnly || split.wordBoundary) &&
          split.lines.every(line => fits(line,size)));
        if (choices.length) {
          choices.sort((a,b) =>
            Math.abs(textWidth(a.lines[0],size)-textWidth(a.lines[1],size)) -
            Math.abs(textWidth(b.lines[0],size)-textWidth(b.lines[1],size)));
          return {size, lines:choices[0].lines};
        }
      }
    }
    throw new Error('Надпись слишком широкая: сократите её или используйте более узкие символы.');
  }

  function drawCustomLabel(svg, value) {
    const layout = customLabelLayout(value);
    if (!layout) return;
    const {size,lines} = layout;
    const center = 400;
    const lineHeight = size * 1.15;
    // Center in vertical QR band, using an alphabetic baseline.
    const firstBaseline = 114 + size * 0.34 - (lines.length - 1) * lineHeight / 2;
    const style = {'font-family':FONT_FAMILY,'font-size':size,'font-weight':FONT_WEIGHT,'text-anchor':'middle'};
    for (const [i,line] of lines.entries()) {
      const element = el('text', {x:center, y:firstBaseline+i*lineHeight, fill:'#000', ...style}, svg);
      element.textContent = line;
    }
  }

  function makeSVG(value, qr, matrixId = 'qr-matrix', label = normalizeLabelInput()) {
    const c = captionLayout(value);
    const svg = el('svg', {
      xmlns: NS, width: W * OUTPUT_SCALE, height: c.height * OUTPUT_SCALE,
      viewBox: `0 0 ${W} ${c.height}`,
      role: 'img', 'aria-label': `Два одинаковых QR-кода, подпись ${value}${label ? ', надпись '+label : ''}`
    });
    const title = el('title', {}, svg);
    title.textContent = 'QR-этикетка';
    el('rect', { width: W, height: c.height, fill: '#fff' }, svg);
    const defs = el('defs', {}, svg);
    el('path', { id: matrixId, d: qrPath(qr), fill: '#000' }, defs);
    const scale = QR_SIZE / qr.getModuleCount();
    for (const x of [QR_LEFT, QR_RIGHT]) {
      const g = el('g', { transform: `translate(${x} ${QR_Y}) scale(${scale})` }, svg);
      el('use', { href: '#' + matrixId }, g);
    }
    drawCustomLabel(svg, label);

    // All SVG shapes and all text remain native vectors (never an embedded PNG).
    const style = { 'font-family': FONT_FAMILY, 'font-size': c.size, 'font-weight': FONT_WEIGHT };
    const lastLineIndex = c.lines.length - 1;
    const lastLineWidth = textWidth(c.lines[lastLineIndex], c.size);
    const lastGap = c.lines[lastLineIndex] ? c.gap : 0;
    // Center the entire last line, including the highlighted suffix block.
    // Earlier wrapped lines are centered independently.
    const lastLineX = (W - lastLineWidth - lastGap - c.badgeWidth) / 2;
    c.lines.forEach((line, i) => {
      const baseline = c.baseline - (lastLineIndex - i) * c.lineHeight;
      const x = i === lastLineIndex ? lastLineX : (W - textWidth(line, c.size)) / 2;
      const text = el('text', { x, y: baseline, fill: '#000', ...style }, svg);
      text.textContent = line;
    });
    const boxX = lastLineX + lastLineWidth + lastGap;
    // The black emphasis block is required by the supplied reference.
    const badgeHeight = c.lines.length === 1 ? 108 : 67;
    const badgeY = c.lines.length === 1 ? 326 - CAPTION_SHIFT : c.baseline - 53;
    el('rect', { x: boxX, y: badgeY, width: c.badgeWidth, height: badgeHeight, rx: 9, fill: '#000' }, svg);
    const badge = el('text', {
      x: boxX + c.badgePad, y: c.baseline, fill: '#fff', ...style
    }, svg);
    badge.textContent = c.suffix;
    return { svg, height: c.height };
  }

  function exportSVGString() {
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + currentSVG;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    // The browser needs the blob URL until the download has been initiated.
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }

  function setStatus(message, isError = false) {
    status.textContent = AppSettings.t(message);
    status.classList.toggle('error', isError);
  }

  function render() {
    const label = normalizeLabelInput();
    const value = textField.value.trim();
    if (!value) {
      currentSVG = '';
      inputValid = false;
      preview.replaceChildren();
      pngButton.disabled = svgButton.disabled = printButton.disabled = true;
      setStatus('Введите значение для генерации баннера.', true);
      return;
    }
    try {
      const qr = makeQR(value);
      const result = makeSVG(value, qr, 'qr-matrix', label);
      preview.replaceChildren(result.svg);
      currentSVG = new XMLSerializer().serializeToString(result.svg);
      currentHeight = result.height;
      inputValid = true;
      pngButton.disabled = svgButton.disabled = printButton.disabled = false;
      setStatus(`Готово: два QR из одной матрицы · SVG ${W*OUTPUT_SCALE} × ${currentHeight*OUTPUT_SCALE} · PNG ${Math.round(W*OUTPUT_SCALE)} × ${Math.round(currentHeight*OUTPUT_SCALE)}.`);
    } catch (error) {
      currentSVG = '';
      inputValid = false;
      preview.replaceChildren();
      pngButton.disabled = svgButton.disabled = printButton.disabled = true;
      setStatus(error.message?.startsWith('Надпись') ? error.message : 'Не удалось создать QR: проверьте длину значения.', true);
      console.warn('QR generation failed:', error);
    }
  }

  function exportSVG() {
    if (!inputValid) return;
    downloadBlob(new Blob([exportSVGString()], { type: 'image/svg+xml;charset=utf-8' }), 'qr-label.svg');
    setStatus('SVG сохранён: обе QR-матрицы и текст — векторные.');
  }

  async function exportPNG() {
    if (!inputValid) return;
    pngButton.disabled = true;
    const url = URL.createObjectURL(new Blob([exportSVGString()], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(W * OUTPUT_SCALE);
      canvas.height = Math.round(currentHeight * OUTPUT_SCALE);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D is not available');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve, reject) =>
        canvas.toBlob(result => result ? resolve(result) : reject(new Error('PNG encoding failed')), 'image/png')
      );
      downloadBlob(blob, 'qr-label.png');
      setStatus(`PNG сохранён: ${canvas.width} × ${canvas.height} px.`);
    } catch (error) {
      setStatus('Не удалось экспортировать PNG. Попробуйте SVG.', true);
      console.error('PNG export failed:', error);
    } finally {
      URL.revokeObjectURL(url);
      pngButton.disabled = !inputValid;
    }
  }

  // A dedicated HTML print page receives the *same* serialized SVG document.
  // Native browser printing keeps QR paths and captions vector-based.
  // The fragment lets both chrome-extension:// and file:// pages work offline,
  // without storage permissions, network calls or cross-window message races.
  function openPrintPage(svgs) {
    const address = AppSettings.url('print.html');
    address.hash = 'batch=' + encodeURIComponent(JSON.stringify(svgs));
    const tab = window.open(address.href, '_blank');
    if (!tab) { setStatus('Разрешите открытие вкладки печати.', true); return; }
    setStatus(`Подготовлено баннеров: ${svgs.length}.`);
  }
  function printSVG() { if (inputValid) openPrintPage([currentSVG]); }
  function printBulk() {
    const values = document.getElementById('bulk-values').value.split(/[,\r\n]+/).map(v=>v.trim()).filter(Boolean);
    if (!values.length) { setStatus('Введите значения через запятую или с новой строки.', true); return; }
    if (values.length > 100) { setStatus('Не более 100 баннеров за раз.', true); return; }
    const svgs = [];
    const label = normalizeLabelInput();
    try {
      for (const [index, value] of values.entries()) {
        const id = 'qr-matrix-' + index;
        svgs.push(new XMLSerializer().serializeToString(makeSVG(value, makeQR(value), id, label).svg));
      }
    } catch(e) { setStatus(e.message?.startsWith('Надпись') ? e.message : 'Ошибка генерации одного из QR: проверьте длину значений.', true); return; }
    openPrintPage(svgs);
  }

  async function openStandalonePage() {
    const ok=await AppSettings.openTab('index.html',{
      value:textField.value,label:normalizeLabelInput(),bulk:document.getElementById('bulk-values').value
    });
    if(!ok){setStatus('Не удалось открыть страницу: проверьте блокировку всплывающих окон.',true);return}
    setStatus('Генератор открыт в новой вкладке.');
  }

  textField.addEventListener('input', render);
  labelField.addEventListener('input', () => {
    const label = normalizeLabelInput();
    try { localStorage.setItem(LABEL_STORAGE, label); } catch {}
    render();
  });
  pngButton.addEventListener('click', exportPNG);
  svgButton.addEventListener('click', exportSVG);
  printButton.addEventListener('click', printSVG);
  document.getElementById('bulk-print').addEventListener('click', printBulk);
  document.getElementById('open-window')?.addEventListener('click',openStandalonePage);
  render();
})();
