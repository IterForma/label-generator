/* GS1 DataMatrix ECC200, square symbols 10x10 through 48x48.
   ASCII encodation, FNC1 (232), GS separator (232). No network dependencies. */
(function(global){'use strict';
const sizes=[[10,3,5,1],[12,5,7,1],[14,8,10,1],[16,12,12,1],[18,18,14,1],[20,22,18,1],[22,30,20,1],[24,36,24,1],[26,44,28,1],[32,62,36,2],[36,86,42,2],[40,114,48,2],[44,144,56,2],[48,174,68,2]];
const factors={"5": [228, 48, 15, 111, 62], "7": [23, 68, 144, 134, 240, 92, 254], "10": [28, 24, 185, 166, 223, 248, 116, 255, 110, 61], "11": [175, 138, 205, 12, 194, 168, 39, 245, 60, 97, 120], "12": [41, 153, 158, 91, 61, 42, 142, 213, 97, 178, 100, 242], "14": [156, 97, 192, 252, 95, 9, 157, 119, 138, 45, 18, 186, 83, 185], "18": [83, 195, 100, 39, 188, 75, 66, 61, 241, 213, 109, 129, 94, 254, 225, 48, 90, 188], "20": [15, 195, 244, 9, 233, 71, 168, 2, 188, 160, 153, 145, 253, 79, 108, 82, 27, 174, 186, 172], "24": [52, 190, 88, 205, 109, 39, 176, 21, 155, 197, 251, 223, 155, 21, 5, 172, 254, 124, 12, 181, 184, 96, 50, 193], "28": [211, 231, 43, 97, 71, 96, 103, 174, 37, 151, 170, 53, 75, 34, 249, 121, 17, 138, 110, 213, 141, 136, 120, 151, 233, 168, 93, 255], "36": [245, 127, 242, 218, 130, 250, 162, 181, 102, 120, 84, 179, 220, 251, 80, 182, 229, 18, 2, 4, 68, 33, 101, 137, 95, 119, 115, 44, 175, 184, 59, 25, 225, 98, 81, 112], "42": [77, 193, 137, 31, 19, 38, 22, 153, 247, 105, 122, 2, 245, 133, 242, 8, 175, 95, 100, 9, 167, 105, 214, 111, 57, 121, 21, 1, 253, 57, 54, 101, 248, 202, 69, 50, 150, 177, 226, 5, 9, 5], "48": [245, 132, 172, 223, 96, 32, 117, 22, 238, 133, 238, 231, 205, 188, 237, 87, 191, 106, 16, 147, 118, 23, 37, 90, 170, 205, 131, 88, 120, 100, 66, 138, 186, 240, 82, 44, 176, 87, 187, 147, 160, 175, 69, 213, 92, 253, 225, 19], "56": [175, 9, 223, 238, 12, 17, 220, 208, 100, 29, 175, 170, 230, 192, 215, 235, 150, 159, 36, 223, 38, 200, 132, 54, 228, 146, 218, 234, 117, 203, 29, 232, 144, 238, 22, 150, 201, 117, 62, 207, 164, 13, 137, 245, 127, 67, 247, 28, 155, 43, 203, 107, 233, 53, 143, 46], "62": [242, 93, 169, 50, 144, 210, 39, 118, 202, 188, 201, 189, 143, 108, 196, 37, 185, 112, 134, 230, 245, 63, 197, 190, 250, 106, 185, 221, 175, 64, 114, 71, 161, 44, 147, 6, 27, 218, 51, 63, 87, 10, 40, 130, 188, 17, 163, 31, 176, 170, 4, 107, 232, 7, 94, 166, 224, 124, 86, 47, 11, 204], "68": [220, 228, 173, 89, 251, 149, 159, 56, 89, 33, 147, 244, 154, 36, 73, 127, 213, 136, 248, 180, 234, 197, 158, 177, 68, 122, 93, 213, 15, 160, 227, 236, 66, 139, 153, 185, 202, 167, 179, 25, 220, 232, 96, 210, 231, 136, 223, 239, 181, 241, 59, 52, 172, 25, 49, 232, 211, 189, 64, 54, 108, 153, 132, 63, 96, 103, 82, 186]};
const log=new Array(256).fill(0), exp=new Array(255);let x=1;
for(let i=0;i<255;i++){exp[i]=x;log[x]=i;x<<=1;if(x&256)x^=301;}
function mul(a,b){return a&&b?exp[(log[a]+log[b])%255]:0;}
function rs(data,n){const factor=factors[n];if(!factor)throw Error('ECC unsupported');const ecc=new Array(n).fill(0);for(const d of data){const tmp=d^ecc[n-1];for(let j=n-1;j>=0;j--){ecc[j]=mul(tmp,factor[j]);if(j>0)ecc[j]^=ecc[j-1];}}return ecc.reverse();}
function encode(value){const bytes=[];for(const ch of value){const c=ch.codePointAt(0);if(c>127)throw Error('GS1: поддерживаются только ASCII-символы и разделители GS.');bytes.push(c);}
const out=[232];for(let i=0;i<bytes.length;i++){const c=bytes[i];if(c===29){out.push(232);continue;}if(c>=48&&c<=57&&i+1<bytes.length&&bytes[i+1]>=48&&bytes[i+1]<=57){out.push(130+(c-48)*10+bytes[++i]-48);continue;}out.push(c+1);}return out;}
function place(data,rows,cols){const m=Array.from({length:rows},()=>Array(cols).fill(null));let k=0;
function put(r,c,b){if(r<0){r+=rows;c+=4-((rows+4)%8);}if(c<0){c+=cols;r+=4-((cols+4)%8);}m[r][c]=b;}
function bits(pos){const v=data[k++];if(v===undefined)throw Error('Ошибка размещения Data Matrix');pos.forEach(([r,c],i)=>put(r,c,(v>>(7-i))&1));}
function utah(r,c){bits([[r-2,c-2],[r-2,c-1],[r-1,c-2],[r-1,c-1],[r-1,c],[r,c-2],[r,c-1],[r,c]]);}
let r=4,c=0;do{
if(r===rows&&c===0)bits([[rows-1,0],[rows-1,1],[rows-1,2],[0,cols-2],[0,cols-1],[1,cols-1],[2,cols-1],[3,cols-1]]);
if(r===rows-2&&c===0&&cols%4!==0)bits([[rows-3,0],[rows-2,0],[rows-1,0],[0,cols-4],[0,cols-3],[0,cols-2],[0,cols-1],[1,cols-1]]);
if(r===rows-2&&c===0&&cols%8===4)bits([[rows-3,0],[rows-2,0],[rows-1,0],[0,cols-2],[0,cols-1],[1,cols-1],[2,cols-1],[3,cols-1]]);
if(r===rows+4&&c===2&&cols%8===0)bits([[rows-1,0],[rows-1,cols-1],[0,cols-3],[0,cols-2],[0,cols-1],[1,cols-3],[1,cols-2],[1,cols-1]]);
do{if(r<rows&&c>=0&&m[r][c]===null)utah(r,c);r-=2;c+=2;}while(r>=0&&c<cols);r++;c+=3;
do{if(r>=0&&c<cols&&m[r][c]===null)utah(r,c);r+=2;c-=2;}while(r<rows&&c>=0);r+=3;c++;
}while(r<rows||c<cols);
if(m[rows-1][cols-1]===null){m[rows-1][cols-1]=1;m[rows-2][cols-2]=1;}
return m.map(row=>row.map(v=>v||0));}
function matrix(value){const words=encode(value);const size=sizes.find(s=>words.length<=s[1]);if(!size)throw Error('Слишком длинный код для Data Matrix (максимум 174 кодовых слова).');const [side,capacity,ecc,regions]=size;
if(words.length<capacity){words.push(129);while(words.length<capacity){const r=(149*(words.length+1))%253+1;const sum=129+r;words.push(sum>254?sum-254:sum);}}
const raw=place(words.concat(rs(words,ecc)),side-2*regions,side-2*regions);
const block=(side/regions)-2,full=Array.from({length:side},()=>Array(side).fill(0));
for(let ry=0;ry<regions;ry++)for(let rx=0;rx<regions;rx++){
 const ox=rx*(block+2),oy=ry*(block+2);
 for(let j=0;j<block+2;j++)for(let i=0;i<block+2;i++){
 let v;if(j===0)v=(i+1)%2;else if(j===block+1)v=1;else if(i===0)v=1;else if(i===block+1)v=j%2;else v=raw[ry*block+j-1][rx*block+i-1];
 full[oy+j][ox+i]=v;
 }}return full;}
global.GS1DataMatrix={matrix};
})(globalThis);
