/* game/pwa.js — установка PWA и обработчики standalone. */
/* PWA: установка приложения и регистрация service worker (оболочка кэшируется для установки и офлайн-тестов) */
var deferredInstallPrompt=null;
function isPwaStandalone(){
 try{return (typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia('(display-mode: standalone)').matches)||(typeof navigator!=='undefined'&&navigator.standalone===true)}catch(e){return false}
}
function updateInstallButtons(){
 const standalone=isPwaStandalone();
 document.querySelectorAll('.btn-install').forEach(b=>{b.style.display=standalone?'none':''});
}
function installPwa(){
 if(isPwaStandalone()){showToast(L('Приложение уже установлено','The app is already installed'));return}
 if(deferredInstallPrompt){
  const promptEvent=deferredInstallPrompt;deferredInstallPrompt=null;
  try{promptEvent.prompt()}catch(e){}
  if(promptEvent.userChoice&&typeof promptEvent.userChoice.then==='function')promptEvent.userChoice.then(()=>updateInstallButtons()).catch(()=>{});
  updateInstallButtons();
  return;
 }
 const ios=/iPad|iPhone|iPod/.test((navigator&&navigator.userAgent)||'');
 const html=ios
  ?'<div style="line-height:1.6">'+L('Чтобы установить игру на iPhone/iPad:<br><br>1. Нажмите кнопку «Поделиться» <b>⎋</b> в Safari.<br>2. Выберите «На экран „Домой“».<br>3. Нажмите «Добавить».','To install the game on iPhone/iPad:<br><br>1. Tap the Share button <b>⎋</b> in Safari.<br>2. Choose “Add to Home Screen”.<br>3. Tap “Add”.')+'</div>'
  :'<div style="line-height:1.6">'+L('Чтобы установить игру, откройте её в браузере:<br><br><b>Chrome / Edge (Android, ПК):</b> меню <b>⋮</b> → «Установить приложение» или «Добавить на главный экран».<br><br><b>Safari (iPhone/iPad):</b> «Поделиться» <b>⎋</b> → «На экран „Домой“».<br><br>Если игра открыта внутри Telegram или другого приложения, сначала нажмите «Открыть в браузере».','To install the game, open it in a browser:<br><br><b>Chrome / Edge (Android, desktop):</b> menu <b>⋮</b> → “Install app” or “Add to Home screen”.<br><br><b>Safari (iPhone/iPad):</b> Share <b>⎋</b> → “Add to Home Screen”.<br><br>If the game is open inside Telegram or another app, first tap “Open in browser”.')+'</div>';
 showModal(L('Установка приложения','Install app'),html,[{label:L('Понятно','Got it'),primary:true,onClick:()=>{}}]);
}
if(typeof window!=='undefined'){
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;updateInstallButtons()});
 window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;updateInstallButtons();showToast(L('Приложение установлено','App installed'),'success')});
 try{if(typeof window.matchMedia==='function'){const mq=window.matchMedia('(display-mode: standalone)');if(mq&&typeof mq.addEventListener==='function')mq.addEventListener('change',updateInstallButtons)}}catch(e){}
}
updateInstallButtons();

