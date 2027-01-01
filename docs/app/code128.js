/* Code 128 subset B, checksum modulo 103, standard stop pattern. Offline. */
'use strict';
const Code128 = (() => {
 const patterns = ["212222","222122","222221","121223","121322","131222","122213","122312","132212","221213","221312","231212","112232","122132","122231","113222","123122","123221","223211","221132","221231","213212","223112","312131","311222","321122","321221","312212","322112","322211","212123","212321","232121","111323","131123","131321","112313","132113","132311","211313","231113","231311","112133","112331","132131","113123","113321","133121","313121","211331","231131","213113","213311","213131","311123","311321","331121","312113","312311","332111","314111","221411","431111","111224","111422","121124","121421","141122","141221","112214","112412","122114","122411","142112","142211","241211","221114","413111","241112","134111","111242","121142","121241","114212","124112","124211","411212","421112","421211","212141","214121","412121","111143","111341","131141","114113","114311","411113","411311","113141","114131","311141","411131","211412","211214","211232","2331112"];
 function encode(value) {
   if (typeof value !== 'string' || !value.length) throw Error('Введите значение штрихкода.');
   if (value.length > 48) throw Error('Максимум 48 символов для читаемой печати.');
   const codes = [104]; // Start B
   for (const char of value) {
     const n = char.charCodeAt(0);
     if (n < 32 || n > 126) throw Error('Code 128 B: допускаются латинские буквы, цифры и ASCII-символы (без кириллицы).');
     codes.push(n - 32);
   }
   let check = 104;
   for (let i=1; i<codes.length; i++) check += i*codes[i];
   codes.push(check%103,106);
   const bars=[];let x=10;
   for (const code of codes) {
     const pat=patterns[code];
     for (let j=0;j<pat.length;j++) {
       const w=Number(pat[j]);
       if (j%2===0) bars.push([x,w]);
       x+=w;
     }
   }
   return {bars,width:x+10,checksum:check%103};
 }
 // Find the shortest valid Code 128 sequence using subsets B and C.
 function encodeCompact(value) {
   if(typeof value !== 'string'||!value.length)throw Error('Введите значение штрихкода.');
   if(value.length>48)throw Error('Максимум 48 символов для читаемой печати.');
   for(const c of value)if(c.charCodeAt(0)<32||c.charCodeAt(0)>126)throw Error('Code 128 B: допускаются латинские буквы, цифры и ASCII-символы (без кириллицы).');
   const n=value.length,dp=Array.from({length:n+1},()=>({B:null,C:null}));
   dp[0].B=[104];dp[0].C=[105];
   function update(i,mode,codes){const old=dp[i][mode];if(!old||codes.length<old.length)dp[i][mode]=codes}
   for(let i=0;i<n;i++){
     const pair=/^\d{2}$/.test(value.slice(i,i+2));
     if(dp[i].B){update(i+1,'B',dp[i].B.concat(value.charCodeAt(i)-32));if(pair)update(i+2,'C',dp[i].B.concat(99,Number(value.slice(i,i+2))))}
     if(dp[i].C){if(pair)update(i+2,'C',dp[i].C.concat(Number(value.slice(i,i+2))));update(i+1,'B',dp[i].C.concat(100,value.charCodeAt(i)-32))}
   }
   const candidates=[dp[n].B,dp[n].C].filter(Boolean).sort((a,b)=>a.length-b.length);
   const codes=candidates[0].slice();let check=codes[0];
   for(let i=1;i<codes.length;i++)check+=i*codes[i];
   const checksum=check%103;codes.push(checksum,106);
   const bars=[];let x=10;
   for(const code of codes){const pat=patterns[code];for(let j=0;j<pat.length;j++){const w=Number(pat[j]);if(j%2===0)bars.push([x,w]);x+=w}}
   return {bars,width:x+10,checksum};
 }
 return {encode,encodeCompact};
})();
