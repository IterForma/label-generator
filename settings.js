(()=>{
 const $=id=>document.getElementById(id),t=AppSettings.t;
 const language=$('language'),preset=$('preset'),width=$('paper-width'),height=$('paper-height'),scale=$('scale'),status=$('status');
 for(const p of AppSettings.presets){const el=document.createElement('option');el.value=p.id;el.textContent=p.w+' × '+p.h+' mm'+(p.id==='76.2x120'?' · Zebra GK420d':'');preset.append(el)}
 const custom=document.createElement('option');custom.value='custom';custom.textContent=t('Свой размер');preset.append(custom);
 function sync(){const s=AppSettings.get();language.value=s.lang;preset.value=s.preset;width.value=s.width;height.value=s.height;scale.value=s.scale;refresh()}
 function refresh(){let w=Number(width.value),h=Number(height.value);const valid=w>=10&&w<=500&&h>=10&&h<=500;
  $('save').disabled=!valid;
  if(valid){const f=Math.min(145/w,100/h);$('paper-shape').style.width=w*f+'px';$('paper-shape').style.height=h*f+'px';$('paper-caption').textContent=w+' × '+h+' mm'}
 }
 preset.addEventListener('change',()=>{const p=AppSettings.presets.find(x=>x.id===preset.value);if(p){width.value=p.w;height.value=p.h}refresh()});
 for(const input of [width,height])input.addEventListener('input',()=>{preset.value='custom';refresh()});
 function save(reset=false){
  if(!reset&&(!width.checkValidity()||!height.checkValidity())){status.textContent=t('Введите размеры от 10 до 500 мм.');return}
  AppSettings.set(reset?AppSettings.defaults:{lang:language.value,preset:preset.value,width:Number(width.value),height:Number(height.value),scale:scale.value});
  const u=AppSettings.url('settings.html');u.searchParams.set('saved',reset?'reset':'1');location.href=u.href;
 }
 $('save').addEventListener('click',()=>save());$('reset').addEventListener('click',()=>save(true));
 sync();
 const saved=new URL(location.href).searchParams.get('saved');if(saved)status.textContent=t(saved==='reset'?'Настройки сброшены.':'Настройки сохранены.');
})();
