/* sound/audio.js — WebAudio-эффекты, музыка входа/города и выбор боевого звука. */
let audioCtx=null;
const MUTE_KEY='old_city_muted';
const VOLUME_KEY='old_city_volumes';
let soundMuted=false;
let musicVolume=100,sfxVolume=100,notifyVolume=100;
try{
soundMuted=localStorage.getItem(MUTE_KEY)==='1';
if(localStorage.getItem('rpg_muted')!==null)localStorage.removeItem('rpg_muted');
const rawVol=localStorage.getItem(VOLUME_KEY);
if(rawVol){
 const v=JSON.parse(rawVol);
 if(v&&typeof v==='object'){
  const clamp=x=>Math.max(0,Math.min(100,Math.round(Number(x)||0)));
  if(typeof v.musicVolume==='number')musicVolume=clamp(v.musicVolume);
  if(typeof v.sfxVolume==='number')sfxVolume=clamp(v.sfxVolume);
  if(typeof v.notifyVolume==='number')notifyVolume=clamp(v.notifyVolume);
 }
}
}catch(e){}
function saveVolumes(){
 try{localStorage.setItem(VOLUME_KEY,JSON.stringify({musicVolume:musicVolume,sfxVolume:sfxVolume,notifyVolume:notifyVolume}))}catch(e){}
}
function applyMusicVolume(){
 const me=Math.max(0,Math.min(100,musicVolume))/100;
 if(menuMusicAudio){try{menuMusicAudio.volume=MENU_MUSIC_VOLUME*me}catch(e){}}
 if(cityMusicAudio){try{cityMusicAudio.volume=CITY_MUSIC_VOLUME*me}catch(e){}}
}
function setMusicVolume(v){
 musicVolume=Math.max(0,Math.min(100,Math.round(Number(v)||0)));
 saveVolumes();applyMusicVolume();
}
function setSfxVolume(v){
 sfxVolume=Math.max(0,Math.min(100,Math.round(Number(v)||0)));
 saveVolumes();
}
function setNotifyVolume(v){
 notifyVolume=Math.max(0,Math.min(100,Math.round(Number(v)||0)));
 saveVolumes();
}
function getMusicVolume(){return musicVolume}
function getSfxVolume(){return sfxVolume}
function getNotifyVolume(){return notifyVolume}
function playNotifySound(){
 if(soundMuted||notifyVolume<=0)return;
 initAudio();
 if(!audioCtx)return;
 ensureAudioOnGesture();
 try{
  const now=audioCtx.currentTime;
  const osc=audioCtx.createOscillator();
  const gain=audioCtx.createGain();
  osc.type='sine';
  osc.frequency.setValueAtTime(760,now);
  osc.frequency.exponentialRampToValueAtTime(980,now+0.07);
  gain.gain.setValueAtTime(0.05*(notifyVolume/100),now);
  gain.gain.exponentialRampToValueAtTime(0.001,now+0.13);
  osc.connect(gain);gain.connect(audioCtx.destination);
  osc.start(now);osc.stop(now+0.14);
 }catch(e){}
}
function initAudio(){
if(audioCtx)return;
try{audioCtx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){audioCtx=null}
}
function ensureAudioOnGesture(){
if(audioCtx&&audioCtx.state==='suspended'){audioCtx.resume().catch(()=>{})}
}
document.addEventListener('pointerdown',()=>{initAudio();ensureAudioOnGesture();startMusicForScreen()},{once:false});
document.addEventListener('keydown',()=>{initAudio();ensureAudioOnGesture();startMusicForScreen()},{once:false});
function startMusicForScreen(){
if(soundMuted)return;
if(typeof isAuthMusicScreen==='function'&&isAuthMusicScreen())startMenuMusic();
else if(typeof isCityMusicScreen==='function'&&isCityMusicScreen())startCityMusic();
}
function toggleMute(){
soundMuted=!soundMuted;
try{localStorage.setItem(MUTE_KEY,soundMuted?'1':'0')}catch(e){}
updateMuteIcon();
if(soundMuted){stopMenuMusic();stopCityMusic()}
else if(typeof isAuthMusicScreen==='function'&&isAuthMusicScreen()){stopCityMusic();startMenuMusic()}
else if(typeof isCityMusicScreen==='function'&&isCityMusicScreen()){stopMenuMusic();startCityMusic()}
if(!soundMuted)showToast(L('Звук включён','Sound on'));
else showToast(L('Звук выключен','Sound off'));
}
function updateMuteIcon(){
['btn-mute','btn-mute-auth','btn-mute-settings'].forEach(id=>{
const btn=document.getElementById(id);
if(btn){
btn.textContent=soundMuted?'🔇':'🔊';
btn.classList.toggle('muted',soundMuted);
}
});
const sbtn=document.getElementById('settings-mute-toggle');
if(sbtn){
sbtn.textContent=soundMuted?'🔇 '+L('Выкл','Off'):'🔊 '+L('Вкл','On');
sbtn.classList.toggle('muted',soundMuted);
}
}
function playTone(freq,dur,type,vol){
if(soundMuted||!audioCtx||sfxVolume<=0)return;
try{
const now=audioCtx.currentTime;
const osc=audioCtx.createOscillator();
const gain=audioCtx.createGain();
osc.type=type||'sine';
osc.frequency.setValueAtTime(freq,now);
gain.gain.setValueAtTime((vol||0.1)*(sfxVolume/100),now);
gain.gain.exponentialRampToValueAtTime(0.001,now+dur);
osc.connect(gain);
gain.connect(audioCtx.destination);
osc.start(now);
osc.stop(now+dur);
}catch(e){}
}
function playNoise(dur,freqStart,freqEnd,vol){
if(soundMuted||!audioCtx||sfxVolume<=0)return;
try{
const now=audioCtx.currentTime;
const bufferSize=Math.max(1,Math.floor(audioCtx.sampleRate*dur));
const buffer=audioCtx.createBuffer(1,bufferSize,audioCtx.sampleRate);
const data=buffer.getChannelData(0);
for(let i=0;i<bufferSize;i++)data[i]=Math.random()*2-1;
const source=audioCtx.createBufferSource();
source.buffer=buffer;
const filter=audioCtx.createBiquadFilter();
filter.type='bandpass';
filter.frequency.setValueAtTime(freqStart,now);
filter.frequency.exponentialRampToValueAtTime(freqEnd,now+dur);
const gain=audioCtx.createGain();
gain.gain.setValueAtTime((vol||0.1)*(sfxVolume/100),now);
gain.gain.exponentialRampToValueAtTime(0.001,now+dur);
source.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);
source.start(now);source.stop(now+dur);
}catch(e){}
}
/* ============ MENU MUSIC (loginmusic.ogg) ============ */
const MENU_MUSIC_SRC='loginmusic.ogg';
const MENU_MUSIC_VOLUME=0.55;
let menuMusicAudio=null;
function isAuthMusicScreen(){return typeof currentScreen!=='undefined'&&(currentScreen==='login'||currentScreen==='creation')}
function getMenuMusicAudio(){
if(menuMusicAudio)return menuMusicAudio;
if(typeof Audio==='undefined')return null;
try{
menuMusicAudio=new Audio(MENU_MUSIC_SRC);
menuMusicAudio.loop=true;
menuMusicAudio.preload='auto';
menuMusicAudio.volume=MENU_MUSIC_VOLUME*(musicVolume/100);
}catch(e){menuMusicAudio=null}
return menuMusicAudio;
}
function isStoredMuted(){
try{return localStorage.getItem(MUTE_KEY)==='1'}catch(e){return soundMuted}
}
function playLoginMusic(){
if(soundMuted||isStoredMuted())return null;
const a=getMenuMusicAudio();if(!a)return null;
try{
a.muted=false;
a.volume=MENU_MUSIC_VOLUME*(musicVolume/100);
if(a.paused){const p=a.play();if(p&&typeof p.catch==='function')p.catch(()=>{})}
}catch(e){}
return a;
}
function startMenuMusic(){
if(soundMuted||!isAuthMusicScreen())return;
playLoginMusic();
}
function stopMenuMusic(){
if(!menuMusicAudio)return;
try{menuMusicAudio.pause();if(menuMusicAudio.currentTime)menuMusicAudio.currentTime=0}catch(e){}
}
/* ============ CITY MUSIC (maintownmusic.ogg) ============ */
const CITY_MUSIC_SRC='maintownmusic.ogg';
const CITY_MUSIC_VOLUME=0.5;
let cityMusicAudio=null;
let cityMusicError=false;
function isCityMusicScreen(){return typeof currentScreen!=='undefined'&&currentScreen==='city'}
function getCityMusicAudio(){
if(cityMusicAudio)return cityMusicAudio;
if(cityMusicError||typeof Audio==='undefined')return null;
try{
cityMusicAudio=new Audio(CITY_MUSIC_SRC);
cityMusicAudio.loop=true;
cityMusicAudio.preload='auto';
cityMusicAudio.volume=CITY_MUSIC_VOLUME*(musicVolume/100);
cityMusicAudio.onerror=()=>{cityMusicError=true;cityMusicAudio=null};
}catch(e){cityMusicError=true;cityMusicAudio=null}
return cityMusicAudio;
}
function startCityMusic(){
if(soundMuted||!isCityMusicScreen())return;
const a=getCityMusicAudio();if(!a)return;
try{
a.volume=CITY_MUSIC_VOLUME*(musicVolume/100);
if(a.paused){const p=a.play();if(p&&typeof p.catch==='function')p.catch(()=>{})}
}catch(e){}
}
function stopCityMusic(){
if(!cityMusicAudio)return;
try{cityMusicAudio.pause();if(cityMusicAudio.currentTime)cityMusicAudio.currentTime=0}catch(e){}
}
function playSound(soundId){
if(soundMuted)return;
initAudio();
if(!audioCtx)return;
ensureAudioOnGesture();
switch(soundId){
case 'sword_swish':
playNoise(0.14,1400,500,0.18);
playTone(220,0.06,'triangle',0.06);
break;
case 'spell_cast':
playTone(660,0.1,'sine',0.1);
playTone(990,0.12,'triangle',0.06);
break;
case 'dagger_swish':
playNoise(0.09,2000,900,0.14);
break;
case 'axe_thud':
playNoise(0.18,500,150,0.2);
playTone(80,0.14,'triangle',0.14);
break;
case 'bow_twang':
playTone(520,0.09,'triangle',0.12);
playNoise(0.05,2500,1200,0.08);
break;
case 'blunt_hit':
playTone(120,0.12,'sine',0.14);
playNoise(0.08,450,200,0.12);
break;
case 'beast_bite':
playNoise(0.14,320,140,0.16);
playTone(95,0.1,'sawtooth',0.1);
break;
case 'beast_growl':
playTone(70,0.24,'sawtooth',0.14);
playNoise(0.18,200,80,0.1);
break;
case 'hit_player':
playTone(100,0.08,'sine',0.05);
playNoise(0.05,300,200,0.04);
break;
case 'crit_accent':
playTone(880,0.07,'square',0.09);
break;
case 'levelup':
playTone(523,0.1,'triangle',0.1);
setTimeout(()=>{playTone(659,0.1,'triangle',0.1)},80);
setTimeout(()=>{playTone(784,0.22,'triangle',0.1)},160);
break;
case 'victory':
playTone(523,0.09,'triangle',0.09);
setTimeout(()=>{playTone(659,0.09,'triangle',0.09)},90);
setTimeout(()=>{playTone(784,0.16,'triangle',0.1)},180);
break;
case 'defeat':
playTone(196,0.25,'sawtooth',0.08);
setTimeout(()=>{playTone(147,0.35,'sawtooth',0.08)},180);
break;
case 'respawn':
playNoise(0.12,900,300,0.08);
break;
}
}
function getWeaponSound(item){
if(!item)return 'blunt_hit';
const n=(item.id||'').toLowerCase();
if(n.includes('dagger'))return 'dagger_swish';
if(n.includes('axe')||n.includes('greataxe')||n.includes('секир'))return 'axe_thud';
if(n.includes('bow'))return 'bow_twang';
if(n.includes('staff')||n.includes('посох'))return 'spell_cast';
if(n.includes('sword')||n.includes('blade')||n.includes('клинок')||n.includes('меч'))return 'sword_swish';
if(n.includes('shield')||n.includes('щит'))return 'blunt_hit';
return 'sword_swish';
}
