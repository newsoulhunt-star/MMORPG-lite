/* ui/feedback.js — toast, модальные окна, Escape/backdrop, настройки и полноэкранный режим. */
/* ============ GOLD FORMATTERS ============ */
function formatShortGold(n){
 const v=Math.max(0,Math.floor(Number(n)||0));
 if(v>=1000000){
  const x=Math.floor(v/100000)/10;
  return (Number.isInteger(x)?String(x):x.toFixed(1))+'kk';
 }
 if(v>=1000){
  const x=Math.floor(v/100)/10;
  return (Number.isInteger(x)?String(x):x.toFixed(1))+'k';
 }
 return String(v);
}
function formatFullGold(n){
 const v=Math.max(0,Math.round(Number(n)||0));
 return String(v).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
}
/* ============ NOTIFICATIONS ============ */
function showToast(message,duration,type){
 const container=document.getElementById('toast-container');
 if(!container)return;
 if(typeof duration==='string'){type=duration;duration=0}
 const toast=document.createElement('div');
 toast.className='toast'+(type?' toast-'+type:'');
 toast.textContent=message;
 if(typeof applyI18n==='function')applyI18n(toast);
 container.appendChild(toast);
 if(typeof playNotifySound==='function')playNotifySound();
 const dur=duration||2400;
 setTimeout(()=>{toast.style.animation='toastOut .2s ease forwards';setTimeout(()=>toast.remove(),200)},dur);
}
function showModal(title,bodyHtml,actions,options){
 const backdrop=document.getElementById('modal-backdrop');
 if(!backdrop)return;
 backdrop.className='modal-backdrop'+(options&&options.backdropClass?' '+options.backdropClass:'');
 const win=backdrop.querySelector('.modal-window');
 if(win)win.className='modal-window'+(options&&options.className?' '+options.className:'');
 document.getElementById('modal-title').textContent=title;
 document.getElementById('modal-body').innerHTML=bodyHtml;
 const actionsEl=document.getElementById('modal-actions');
 actionsEl.innerHTML='';
 (actions||[]).forEach(a=>{
 const btn=document.createElement('button');
 btn.className=a.primary?'btn':(a.danger?'btn-danger':'btn-secondary');
 btn.textContent=a.label;
 btn.disabled=!!a.disabled;
 btn.onclick=()=>{closeModal();if(a.onClick)setTimeout(()=>a.onClick(),10)};
 actionsEl.appendChild(btn);
 });
 backdrop.style.display='flex';
 if(typeof applyI18n==='function')applyI18n(backdrop);
}
function closeModal(){
 const backdrop=document.getElementById('modal-backdrop');
 if(!backdrop)return;
 backdrop.style.display='none';
 backdrop.className='modal-backdrop';
 const win=backdrop.querySelector('.modal-window');
 if(win)win.className='modal-window';
}
(function bindModalBackdropClick(){
 const backdrop=document.getElementById('modal-backdrop');
 if(backdrop)backdrop.addEventListener('click',e=>{if(e.target===backdrop)closeModal()});
})();
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
/* ============ SETTINGS ============ */
function settingsVolumeSlider(kind,label,value){
 const id='settings-'+kind+'-range';
 const disp='settings-'+kind+'-val';
 return '<div class="settings-row settings-volume-row">'+
  '<div class="settings-row-head"><span>'+label+'</span><strong id="'+disp+'">'+value+'%</strong></div>'+
  '<input class="settings-slider" id="'+id+'" type="range" min="0" max="100" step="1" value="'+value+'" oninput="settingsVolumeInput(\''+kind+'\',this.value)">'+
  '</div>';
}
function settingsVolumeInput(kind,val){
 const v=Math.max(0,Math.min(100,Math.round(Number(val)||0)));
 if(kind==='music'&&typeof setMusicVolume==='function')setMusicVolume(v);
 else if(kind==='sfx'&&typeof setSfxVolume==='function')setSfxVolume(v);
 else if(kind==='notify'&&typeof setNotifyVolume==='function')setNotifyVolume(v);
 const disp=document.getElementById('settings-'+kind+'-val');
 if(disp)disp.textContent=v+'%';
}
function settingsChangeLang(lang){
 if(typeof setLang==='function')setLang(lang);
 const bd=document.getElementById('modal-backdrop');
 if(bd&&typeof openSettingsModal==='function')openSettingsModal();
}
function settingsToggleMute(){
 if(typeof toggleMute==='function')toggleMute();
 const btn=document.getElementById('settings-mute-toggle');
 if(btn){
  btn.textContent=(typeof soundMuted!=='undefined'&&soundMuted)?'🔇 '+L('Выкл','Off'):'🔊 '+L('Вкл','On');
  btn.classList.toggle('muted',typeof soundMuted!=='undefined'&&!!soundMuted);
 }
}
function openSettingsModal(){
 const lang=typeof uiLang!=='undefined'?uiLang:'ru';
 const music=typeof getMusicVolume==='function'?getMusicVolume():100;
 const sfx=typeof getSfxVolume==='function'?getSfxVolume():100;
 const notify=typeof getNotifyVolume==='function'?getNotifyVolume():100;
 const muted=typeof soundMuted!=='undefined'&&!!soundMuted;
 let html='<div class="settings-panel">';
 html+='<div class="settings-row"><div class="settings-row-head"><span>'+L('Язык','Language')+'</span></div><div class="settings-lang-switch">'+
  '<button type="button" class="settings-choice'+(lang==='ru'?' active':'')+'" id="settings-lang-ru" onclick="settingsChangeLang(\'ru\')">RU</button>'+
  '<button type="button" class="settings-choice'+(lang==='en'?' active':'')+'" id="settings-lang-en" onclick="settingsChangeLang(\'en\')">EN</button>'+
  '</div></div>';
 html+='<div class="settings-row"><div class="settings-row-head"><span>'+L('Полный экран','Fullscreen')+'</span></div>'+
  '<button type="button" class="settings-btn" id="settings-fullscreen-btn" onclick="toggleFullscreen()">⛶ '+L('Полный экран','Fullscreen')+'</button></div>';
 html+='<div class="settings-row"><div class="settings-row-head"><span>'+L('Звук','Sound')+'</span></div>'+
  '<button type="button" class="settings-btn'+(muted?' muted':'')+'" id="settings-mute-toggle" onclick="settingsToggleMute()">'+(muted?'🔇 '+L('Выкл','Off'):'🔊 '+L('Вкл','On'))+'</button></div>';
 html+=settingsVolumeSlider('music',L('Музыка','Music'),music);
 html+=settingsVolumeSlider('sfx',L('Звуки боя','Combat SFX'),sfx);
 html+=settingsVolumeSlider('notify',L('Уведомления','Notifications'),notify);
 html+='<div class="settings-hint">'+L('Изменения сохраняются автоматически.','Changes are saved automatically.')+'</div>';
 html+='</div>';
 showModal(L('Настройки','Settings'),html,[
  {label:L('Сбросить прогресс','Reset progress'),danger:true,onClick:()=>{if(typeof confirmResetProgress==='function')confirmResetProgress()}},
  {label:L('Закрыть','Close'),onClick:()=>{}}
 ],{className:'settings-modal-window'});
}
/* ============ FULLSCREEN ============ */
function toggleFullscreen(){
const el=document.documentElement;
if(!document.fullscreenElement){if(el.requestFullscreen)el.requestFullscreen().catch(()=>{})}
else if(document.exitFullscreen){document.exitFullscreen().catch(()=>{})}
}
let autoFsTried=false;
function tryAutoFullscreen(){
if(autoFsTried)return;
autoFsTried=true;
if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
document.documentElement.requestFullscreen().catch(()=>{});
}
}
document.addEventListener('pointerdown',tryAutoFullscreen,{once:true});
