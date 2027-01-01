/* Shared preferences — no permissions/network, no barcode values stored. */
const AppSettings=(()=>{
 'use strict';
 const KEY='label-generator.preferences.v1';
 const defaults=Object.freeze({lang:'ru',preset:'76.2x120',width:76.2,height:120,scale:'original'});
 const presets=Object.freeze([
  [23,23],[29,42],[29,62],[31.75,25.4],[38.1,25.4],[40,30],[50,30],[50.8,25.4],[57,40],[58,40],[57.15,31.75],[62,29],[62,100],[76.2,25.4],[76.2,50.8],[76.2,76.2],[76.2,120],[100,150],[101.6,50.8],[101.6,76.2],[101.6,101.6],[101.6,152.4],[210,297],[215.9,279.4]
 ].map(([w,h])=>Object.freeze({id:w+'x'+h,w,h})));
 function dimension(v,fallback){const n=Number(v);return Number.isFinite(n)&&n>=10&&n<=500?Math.round(n*100)/100:fallback}
 function validate(raw={}){
  const lang=['ru','en','zh'].includes(raw.lang)?raw.lang:defaults.lang;
  const scale=raw.scale==='fit'?'fit':'original';
  const preset=presets.find(p=>p.id===raw.preset);
  return preset?{lang,scale,preset:preset.id,width:preset.w,height:preset.h}:raw.preset==='custom'?{lang,scale,preset:'custom',width:dimension(raw.width,defaults.width),height:dimension(raw.height,defaults.height)}:{...defaults,lang,scale};
 }
 let data=defaults;
 try{const item=localStorage.getItem(KEY);if(item)data=validate(JSON.parse(item))}catch{}
 // file:// storage is browser-dependent; links carry only non-sensitive preferences.
 try{
  const raw=new URL(location.href).searchParams.get('prefs');
  if(raw){data=validate(JSON.parse(raw));try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}}
 }catch{}
 function get(){return {...data}}
 function set(next){data=validate({...data,...next});try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}return get()}
 function isWindow(){
  try{return new URL(location.href).searchParams.get('view')==='window'||location.protocol==='file:'||location.pathname.endsWith('/index.html')}catch{return false}
 }
 function url(file){const u=new URL(file,document.baseURI);u.searchParams.set('prefs',JSON.stringify(data));if(isWindow())u.searchParams.set('view','window');return u}
 function takeWindowState(){
  if(!location.hash.startsWith('#window-state='))return null;
  try{
   const state=JSON.parse(decodeURIComponent(location.hash.slice(14)));
   const result={};for(const k of ['value','label','bulk'])if(typeof state[k]==='string')result[k]=state[k];
   try{history.replaceState(null,'',location.pathname+location.search)}catch{}
   return result;
  }catch{return null}
 }
 async function openTab(file,state={}){
  const u=url(file);u.searchParams.set('view','window');
  u.hash='window-state='+encodeURIComponent(JSON.stringify(state));
  // Create a tab in the current browser window, not a new browser window.
  if(typeof chrome!=='undefined'&&typeof chrome.tabs?.create==='function'){
   try{await chrome.tabs.create({url:u.href,active:true});return true}catch{return false}
  }
  // Direct file:// pages do not have extension APIs. Browser chooses tab/window.
  try{return !!window.open(u.href,'_blank')}catch{return false}
 }
 function openPrintJob(kind,values,label=''){
  const urlToPrint=url('print.html');
  urlToPrint.hash='job='+encodeURIComponent(JSON.stringify({kind,values,label}));
  if(urlToPrint.href.length>1800000)return 'too-large';
  try{return window.open(urlToPrint.href,'_blank')?'opened':'blocked'}catch{return 'blocked'}
 }
 function paperSize(){return {width:data.width,height:data.height}}
 function printSize(viewBox,kind){
  const [,,w,h]=viewBox;
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('Некорректный SVG.');
  const native=kind==='multi'?{w:40,h:52.5}:kind==='dm'?{w:40,h:40*h/w}:{w:57,h:40};
  const maxW=data.scale==='fit'?data.width:Math.min(data.width,native.w);
  const maxH=data.scale==='fit'?data.height:Math.min(data.height,native.h);
  const ratio=Math.min(maxW/w,maxH/h);
  return {width:w*ratio,height:h*ratio,shrunk:w*ratio+1e-6<Math.min(native.w,native.h*w/h)};
 }
 const translations={
 'Настройки':['Settings','设置'],
 'Открыть в новой вкладке':['Open in new tab','在新标签页中打开'],
 'Генератор открыт в новой вкладке.':['Generator opened in a new tab.','生成器已在新标签页中打开。'],
 'Назад к генератору':['Back to generator','返回生成器'],
 'Генератор этикеток':['Label generator','标签生成器'],
 'Генератор этикеток — локальная страница':['Label generator — offline page','标签生成器 — 离线页面'],
 'QR-коды':['QR codes','二维码'],
 'Мультикод':['Multi-code','多码标签'],
 'Штрихкод':['Barcode','条形码'],
 'Честный ЗНАК':['GS1 marking','GS1 商品标识'],
 'GS1 DataMatrix — Честный ЗНАК':['GS1 DataMatrix — marking','GS1 DataMatrix — 商品标识'],
 'Code 128 — штрихкоды':['Code 128 — barcodes','Code 128 — 条形码'],
 'Значение для обоих QR-кодов и подписи':['Value for both QR codes and caption','两个二维码及下方文字的内容'],
 'Введите текст, номер или ссылку':['Enter text, number or link','输入文本、编号或链接'],
 'Последние 4 символа подписи выделяются белым на чёрном.':['The last 4 characters are highlighted white on black.','最后四个字符用黑底白字突出显示。'],
 'Надпись на этикетке (необязательно)':['Label text (optional)','标签文字（可选）'],
 'Например, МОЙ СКЛАД':['For example, MY WAREHOUSE','例如：我的仓库'],
 'До 20 символов. Размер шрифта подстраивается автоматически.':['Up to 20 characters. Font size adjusts automatically.','最多 20 个字符，字号自动调整。'],
 'Предпросмотр баннера':['Label preview','标签预览'],
 'Предпросмотр баннера с двумя одинаковыми QR-кодами и подписью':['Preview of two identical QR codes and caption','两个相同二维码及文字的预览'],
 'Предпросмотр штрихкода':['Barcode preview','条形码预览'],
 'Предпросмотр GS1 DataMatrix':['GS1 DataMatrix preview','GS1 DataMatrix 预览'],
 'Скачать SVG':['Download SVG','下载 SVG'],
 'Скачать PNG':['Download PNG','下载 PNG'],
 'Печать SVG':['Print SVG','打印 SVG'],
 'Печать':['Print','打印'],
 'Открыть страницу':['Open page','打开页面'],
 'Массовая печать (запятая или новая строка)':['Batch print (comma or new line)','批量打印（逗号或换行分隔）'],
 'Массовая печать — запятая или новая строка':['Batch print — comma or new line','批量打印 — 逗号或换行分隔'],
 'Массовая печать — один код на строку':['Batch print — one code per line','批量打印 — 每行一个码'],
 'Массовая печать':['Batch print','批量打印'],
 'Каждое значение — отдельный баннер. Каждое значение печатается на отдельном листе.':['Each value produces a separate label on its own sheet.','每个值生成一张独立标签，每张单独打印。'],
 'Код маркировки':['Marking code','标识码'],
 'Вставьте полученный код маркировки без изменений. Поддерживаются AI в скобках, GS-разделители и [GS]. Код не создаёт маркировку в системе «Честный ЗНАК» — только печатает уже выданный код.':['Paste the issued code unchanged. Parenthesised AIs, GS separators and [GS] are supported. This tool prints existing codes; it does not issue official marking codes.','请原样粘贴已签发的编码。支持括号中的 AI、GS 分隔符和 [GS]。本工具仅打印已有标识码，不签发官方标识码。'],
 'Каждый код — отдельный лист. Код вверху по центру. До 100 кодов за раз.':['One code per sheet, top centre. Up to 100 codes at a time.','每页一个码，顶部居中。一次最多 100 个码。'],
 'Значение штрихкода':['Barcode value','条形码内容'],
 'Введите значение штрихкода':['Enter barcode value','输入条形码内容'],
 'Поддерживаются цифры, латинские буквы и печатные ASCII-символы. Подпись повторяет значение; последние 4 символа выделены жирным.':['Digits, Latin letters and printable ASCII are supported. Caption repeats the value; the last 4 characters are bold.','支持数字、拉丁字母和可打印 ASCII。下方显示原值，最后四个字符加粗。'],
 'Введите коды через запятую или с новой строки':['Enter codes separated by commas or new lines','输入编码，用逗号或换行分隔'],
 'До 100 кодов. Каждый штрихкод — отдельная этикетка, сверху по центру.':['Up to 100 codes. One barcode per label, top centre.','最多 100 个码。每张标签一个条形码，顶部居中。'],
 'Печать этикеток — векторный SVG':['Label printing — vector SVG','标签打印 — 矢量 SVG'],
 'Печать этикеток · SVG':['Label printing · SVG','标签打印 · SVG'],
 'Подготовка печати…':['Preparing print…','正在准备打印…'],
 'Векторный баннер для печати':['Vector label for printing','用于打印的矢量标签'],
 'Язык интерфейса':['Interface language','界面语言'],
 'Размер бумаги':['Paper size','纸张尺寸'],
 'Шаблон этикетки':['Label preset','标签尺寸预设'],
 'Свой размер':['Custom size','自定义尺寸'],
 'Ширина, мм':['Width, mm','宽度（毫米）'],
 'Высота, мм':['Height, mm','高度（毫米）'],
 'Размещение изображения':['Image scaling','图像缩放'],
 'Исходный размер (по умолчанию)':['Original size (default)','原始尺寸（默认）'],
 'Вписать в бумагу':['Fit to paper','适配纸张'],
 'Ширина — поперёк рулона, высота — вдоль подачи. Установите такой же формат в драйвере принтера; масштаб 100%, поля 0.':['Width is across the roll, height is along the feed. Set the same size in the printer driver, 100% scale and zero margins.','宽度为横向，长度为进纸方向。请在打印机驱动中选择相同尺寸，缩放 100%，边距为 0。'],
 'Размеры от 10 до 500 мм.':['Sizes from 10 to 500 mm.','尺寸范围 10–500 毫米。'],
 'Сохранить настройки':['Save settings','保存设置'],
 'Сбросить настройки':['Reset settings','恢复默认设置'],
 'Настройки сохранены.':['Settings saved.','设置已保存。'],
 'Введите размеры от 10 до 500 мм.':['Enter dimensions from 10 to 500 mm.','请输入 10–500 毫米的尺寸。'],
 'Настройки сброшены.':['Settings reset.','设置已重置。'],
 'Сохранение только на этом устройстве.':['Stored on this device only.','仅保存在本设备。'],
 'Исходные размеры сохраняются, если помещаются. Маленький лист уменьшит изображение пропорционально.':['Original dimensions are preserved where possible. A smaller sheet scales the image down proportionally.','在空间允许时保留原始尺寸；较小的纸张将按比例缩小图像。'],
 'Основное значение для всех кодов':['Main value for all codes','所有码的主要内容'],
 'Введите значение':['Enter a value','输入内容'],
 'Пять QR, два вертикальных Code 128, одна подпись внизу.':['Five QR codes, two vertical Code 128 barcodes, one bottom caption.','五个二维码、两个竖向 Code 128 条形码及一个底部文字。'],
 'При массовой печати все коды одной этикетки используют значение её строки.':['In batch mode, all codes on a label use the value of its row.','批量模式中，每张标签的所有码使用该行内容。'],
 'Готово. Перед тиражом проверьте сканером.':['Ready. Test with a scanner before batch printing.','就绪。批量打印前请使用扫码器测试。'],
 'Плотная этикетка: обязательно проверьте пробный оттиск сканером.':['Dense label: test a printed sample with a scanner.','密集标签：请使用扫码器测试打印样品。'],
 'Штрихкод слишком плотный для обычной печати 203 dpi. Используйте более короткое значение или больший формат.':['Barcode is too dense for typical 203 dpi printing. Use a shorter value or larger format.','条形码对于常见的 203 dpi 打印过密。请缩短内容或使用较大纸张。'],
 'Внимание: изображение уменьшено под выбранную бумагу. Проверьте считывание.':['Warning: the image was scaled down to fit the selected paper. Test scanning.','警告：图像已缩小以适配所选纸张。请测试扫码。'],
 'Надпись слишком широкая: сократите её или используйте более узкие символы.':['Label text is too wide: shorten it or use narrower characters.','文字过宽，请缩短或使用较窄字符。'],
 'Введите значение для генерации баннера.':['Enter a value to generate a label.','输入内容以生成标签。'],
 'Не удалось создать QR: проверьте длину значения.':['Could not create QR: check the value length.','无法生成二维码，请检查内容长度。'],
 'SVG сохранён: обе QR-матрицы и текст — векторные.':['SVG saved: both QR matrices and text are vector.','SVG 已保存：两个二维码及文字均为矢量格式。'],
 'Не удалось экспортировать PNG. Попробуйте SVG.':['Could not export PNG. Try SVG.','无法导出 PNG。请尝试 SVG。'],
 'Разрешите открытие вкладки печати.':['Allow the print tab to open.','请允许打开打印标签页。'],
 'Слишком большой пакет печати. Разделите значения на несколько групп.':['Print batch too large. Split the values into smaller groups.','打印批次过大，请分成较小的批次。'],
 'Введите значения через запятую или с новой строки.':['Enter values separated by commas or new lines.','输入内容，用逗号或换行分隔。'],
 'Не более 100 баннеров за раз.':['Maximum 100 labels at a time.','一次最多 100 张标签。'],
 'Ошибка генерации одного из QR: проверьте длину значений.':['Could not generate a QR: check value lengths.','无法生成某个二维码，请检查内容长度。'],
 'Не удалось открыть страницу: проверьте блокировку всплывающих окон.':['Could not open the page: check popup blocking.','无法打开页面，请检查弹出窗口拦截设置。'],
 'Генератор открыт в отдельной локальной вкладке.':['Generator opened in a separate offline tab.','生成器已在独立离线标签页中打开。'],
 'Введите код маркировки.':['Enter the marking code.','输入标识码。'],
 'Некорректный формат AI в скобках.':['Invalid parenthesised AI format.','括号中的 AI 格式不正确。'],
 'AI (01) должен содержать 14 цифр GTIN.':['AI (01) must contain a 14-digit GTIN.','AI (01) 必须包含 14 位 GTIN。'],
 'Один код не должен содержать переводов строк.':['A single code must not contain line breaks.','单个码不能含换行符。'],
 'Ошибка PNG.':['PNG error.','PNG 错误。'],
 'Введите от 1 до 100 кодов, каждый на новой строке.':['Enter 1–100 codes, one per line.','请输入 1–100 个码，每行一个。'],
 'Готово. Code 128 B с контрольной суммой.':['Ready. Code 128 B with checksum.','就绪。Code 128 B 含校验码。'],
 'Введите от 1 до 100 значений.':['Enter 1–100 values.','请输入 1–100 个值。'],
 'Введите значение штрихкода.':['Enter a barcode value.','输入条形码内容。'],
 'Максимум 48 символов для читаемой печати.':['Maximum 48 characters for readable printing.','为确保可读打印，最多 48 个字符。'],
 'Code 128 B: допускаются латинские буквы, цифры и ASCII-символы (без кириллицы).':['Code 128 B supports Latin letters, digits and ASCII only.','Code 128 B 仅支持拉丁字母、数字和 ASCII。'],
 'Нет данных для печати.':['No print data.','无打印数据。'],
 'Некорректный набор баннеров.':['Invalid label set.','标签集合无效。'],
 'Некорректный SVG.':['Invalid SVG.','SVG 无效。'],
 'Недопустимый элемент SVG.':['Disallowed SVG element.','不允许的 SVG 元素。'],
 'Недопустимый атрибут SVG.':['Disallowed SVG attribute.','不允许的 SVG 属性。'],
 'Недопустимая SVG-ссылка.':['Disallowed SVG reference.','不允许的 SVG 引用。'],
 'Не удалось подготовить SVG для печати.':['Could not prepare SVG for printing.','无法准备打印 SVG。'],
 'Код слишком длинный.':['Code is too long.','编码过长。'],
 'GS1: поддерживаются только ASCII-символы и разделители GS.':['GS1 supports ASCII characters and GS separators only.','GS1 仅支持 ASCII 字符与 GS 分隔符。'],
 'Ошибка размещения Data Matrix':['Data Matrix placement error','Data Matrix 排列错误'],
 'Слишком длинный код для Data Matrix (максимум 174 кодовых слова).':['Data Matrix value too long (maximum 174 codewords).','Data Matrix 内容过长（最多 174 个码字）。'],
 'Ошибка генерации. Проверьте значения.':['Generation failed. Check values.','生成失败，请检查内容。']
 };
 function t(s){
  if(typeof s!=='string'||data.lang==='ru')return s;
  const index=data.lang==='en'?0:1, val=translations[s];
  if(val)return val[index];
  const patterns=[
   [/^Готово: два QR из одной матрицы · SVG (.+) · PNG (.+)\.$/,(a,b)=>['Ready: two identical QR · SVG '+a+' · PNG '+b+'.','就绪：两个相同二维码 · SVG '+a+' · PNG '+b+'。']],
   [/^PNG сохранён: (.+) px\.$/,a=>['PNG saved: '+a+' px.','PNG 已保存：'+a+' 像素。']],
   [/^Подготовлено баннеров: (\d+)\.$/,a=>['Labels prepared: '+a+'.','已准备标签：'+a+' 张。']],
   [/^Готово баннеров: (\d+)\. Откроется диалог печати\.$/,a=>['Labels ready: '+a+'. Print dialog will open.','已准备 '+a+' 张标签，将打开打印对话框。']],
   [/^Готово: (\d+) × (\d+) модулей\. Проверьте код сканером до печати тиража\.$/,(a,b)=>['Ready: '+a+' × '+b+' modules. Test with a scanner before batch printing.','就绪：'+a+' × '+b+' 模块。批量打印前请测试扫码。']],
   [/^Пустое значение AI \((\d+)\)\.$/,a=>['Empty AI ('+a+').','AI（'+a+'）内容为空。']]
  ];
  for(const [re,fn] of patterns){const m=s.match(re);if(m)return fn(...m.slice(1))[index]}
  return s;
 }
 function localize(root=document){
  document.documentElement.lang=data.lang==='zh'?'zh-CN':data.lang;
  if(isWindow())document.body?.classList.add('standalone');
  if(document.title)document.title=t(document.title);
  // Only static DOM text and attributes; never transform SVG content or field values.
  const nodes=root.querySelectorAll('h1,h2,h3,label,button,a,p,span,small,legend,strong,option,output');
  for(const el of nodes){
   if(el.closest('svg'))continue;
   for(const node of el.childNodes){if(node.nodeType!==3)continue;
    const value=node.textContent.trim();const next=t(value);
    if(next!==value)node.textContent=node.textContent.replace(value,next);
   }
  }
  for(const el of root.querySelectorAll('[placeholder],[aria-label],[title]')){
   if(el.closest('svg'))continue;
   for(const key of ['placeholder','aria-label','title'])if(el.hasAttribute(key))el.setAttribute(key,t(el.getAttribute(key)));
  }
  for(const el of root.querySelectorAll('a[href]')){
   const href=el.getAttribute('href');
   if(/^(?:popup|index|dm|barcode|multi|settings)\.html(?:[?#].*)?$/.test(href))el.href=url(href).href;
  }
 }
 return {get,set,url,t,localize,presets,paperSize,printSize,defaults,openTab,takeWindowState,openPrintJob};
})();
if(typeof document!=='undefined'&&typeof document.querySelectorAll==='function')AppSettings.localize();
