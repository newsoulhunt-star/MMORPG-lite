/* ui/feedback.js — toast, модальные окна, Escape/backdrop и полноэкранный режим. */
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