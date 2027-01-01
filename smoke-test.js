'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const opened = [];
const printOpened = [];
const saved = new Map();
const state = {value: 'DEMO-00123', label: 'DEMO', bulk: '001\n002'};
const location = {href: 'chrome-extension://example/popup.html', pathname: '/popup.html', protocol: 'chrome-extension:', hash: '', search: ''};
const ctx=vm.createContext({
  URL, TextEncoder, location, document:{baseURI:location.href},
  localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
  chrome:{tabs:{create:async opts=>{opened.push(opts);return {id: 1};}}, windows:{create(){throw Error('unexpected new window')}}},
  window:{open(url){printOpened.push(url);return {}}}
});
for(const f of ['qrcode-lib.js','datamatrix.js','code128.js','app-settings.js']) vm.runInContext(source(f),ctx,{filename:f});
const run=expr=>vm.runInContext(expr,ctx);
(async()=>{
  const qr=run(`(()=>{const q=new QRCodeLib.QRCode(3,QRCodeLib.ErrorCorrectLevel.H);q.addData('DEMO-00123');q.make();return [q.getModuleCount(),q.isDark(0,0)]})()`);
  assert.equal(qr[0],29); assert.equal(qr[1],true);
  const a=run("JSON.stringify(GS1DataMatrix.matrix('010000000000000021DEMO-A'))");
  const b=run("JSON.stringify(GS1DataMatrix.matrix('010000000000000021DEMO-B'))");
  assert.notEqual(a,b);const m=JSON.parse(a);assert(m.every(row=>row.length===m.length));
  // ECC200 randomized padding must wrap only above 254. At codeword
  // position 28 this 22x22 symbol contains 254, not zero.
  const padFixture = '010000000000001721ABCDEFGHIJKLM';
  const padMatrix = JSON.parse(run(`JSON.stringify(GS1DataMatrix.matrix(${JSON.stringify(padFixture)}))`));
  assert.equal(padMatrix.length,22);
  const padBits = [[9,9],[9,10],[10,9],[10,10],[10,11],[11,9],[11,10],[11,11]];
  assert.equal(padBits.reduce((word,[y,x])=>(word<<1)|padMatrix[y][x],0),254);
  if(fs.existsSync(path.join(__dirname,'docs/app/datamatrix.js')))
    assert.equal(source('datamatrix.js'),source('docs/app/datamatrix.js'));
  assert.equal(run("Code128.encode('ABC').checksum"),1);
  assert(run("Code128.encodeCompact('012345678901').width < Code128.encode('012345678901').width"));
  assert.equal(run("AppSettings.presets.length"),24);
  run("AppSettings.set({lang:'en',preset:'custom',width:58,height:40})");
  assert.equal(run("AppSettings.t('Печать')"),'Print');
  assert.equal(run("AppSettings.paperSize().width"),58);
  for(const name of ['index.html','dm.html','barcode.html','multi.html']){
    assert(await run(`AppSettings.openTab(${JSON.stringify(name)},${JSON.stringify(state)})`));
    const o=opened.at(-1), u=new URL(o.url);
    assert.equal(o.active,true);assert(u.pathname.endsWith(name));
    assert.deepEqual(JSON.parse(decodeURIComponent(u.hash.slice(14))),state);
    assert.equal(JSON.parse(u.searchParams.get('prefs')).lang,'en');
  }
  assert.equal(opened.length,4);
  for(const kind of ['qr','dm','barcode','multi']){
    const values=Array.from({length:100},(_,i)=>'00123'+String(i).padStart(4,'0'));
    assert.equal(run(`AppSettings.openPrintJob(${JSON.stringify(kind)},${JSON.stringify(values)},'DEMO')`),'opened');
    const u=new URL(printOpened.at(-1));
    assert(u.pathname.endsWith('/print.html'));
    assert(u.href.length<5000);
    assert.deepEqual(JSON.parse(decodeURIComponent(u.hash.slice(5))),{kind,values,label:'DEMO'});
    assert.equal(JSON.parse(u.searchParams.get('prefs')).width,58);
  }
  assert.equal(printOpened.length,4);
  assert.equal(run("AppSettings.openPrintJob('qr',['%'.repeat(650000)])"),'too-large');
  assert.equal(printOpened.length,4);
  console.log('PASS: encoders, preferences, tab transfer, and compact 100-label print jobs');
})().catch(err=>{console.error(err);process.exit(1);});
