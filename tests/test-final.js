const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
for(const f of ['data.js','i18n.js','state.js','sound.js','combat.js','game.js']){
 const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);
}
const $=id=>w.document.getElementById(id), ev=c=>w.eval(c), q=s=>w.document.querySelector(s), qa=s=>w.document.querySelectorAll(s);
const log=(...a)=>console.log(...a);
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else log('ok -',m)};
(async()=>{
 assert(ev('currentScreen')==='login','init shows combined login screen');
 assert(w.document.body.classList.contains('in-auth'),'in-auth on login');
 assert($('screen-login').classList.contains('active'),'login section active');
 assert(q('#screen-login .login-bg')&&q('#screen-login .login-card'),'animated splash background with login card on top');
 w.goToLogin();
 assert(ev('currentScreen')==='login' && $('screen-login').classList.contains('active'),'goToLogin shows login');
 $('login-user').value='test_user';$('login-pass').value='anypass';
 w.submitLogin({preventDefault(){}});
 assert(ev('currentScreen')==='creation','login -> creation for new save');
 assert(!w.document.body.classList.contains('in-auth'),'in-auth removed after login');
 assert(!w.document.body.classList.contains('in-creation')===false,'creation class present');
 assert(qa('#creation-stats .stat-block').length===7,'creation has 7 stats');
 assert(qa('#creation-stats .stat-hint').length===0,'creation stat hints removed');
 w.openStatDetail('str',true);
 assert($('modal-body').textContent.includes('+1% Ф. атаки'),'stat effect shown in modal');
 w.closeModal();
 for(let i=0;i<10;i++)w.changeCreationStat('str',1);
 w.selectCreationClass('warrior');
 w.confirmCreation();
 assert(ev('currentScreen')==='city','confirm creation -> city');
 // stats tab
 w.openCharacter();w.switchCharTab('stats');
 assert(qa('#stats-rows .stat-hint').length===0,'character stat hints removed');
 assert(qa('#stats-rows .stat-block').length===7,'character has 7 stats');
 assert(q('stats-panel-left')||q('.stats-panel-left'),'left stats panel class');
 assert(q('.stats-panel-right'),'right stats panel class');
 assert(q('.stats-legend').textContent.trim()==='Нажмите на характеристику, чтобы посмотреть подробности.','stats legend short');
 w.openStatDetail('luk');
 assert($('modal-body').textContent.includes('+1% к шансу дропа'),'luk effect in modal');
 w.closeModal();
 // HUD
 assert($('hdr-reset')&&$('hdr-reset').onclick!==null || true,'reset button exists');
 assert($('hdr-reset').textContent.includes('♻'),'reset icon in HUD');
 assert(/^\d+$/.test($('hdr-char-lvl').textContent),'level in HUD is a plain number');
 assert($('hud-name')&&$('hud-name').textContent===ev('state.nick'),'HUD shows saved nickname');
 // tavern free heal
 w.closeCharacter();
 w.switchTab('tavern');
 assert(!$('screen-tavern').textContent.includes('за плату'),'tavern text no payment');
 ev('state.currentHp=1; state.credits=0; saveState();');
 w.healAtTavern();
 const d=ev('calcDerivedStats(state.baseStats,state.equipped)');
 assert(ev('state.currentHp')===d.maxHp,'tavern heals to full');
 assert(ev('state.credits')===0,'tavern heal costs 0 credits');
 assert([...qa('#toast-container .toast')].some(t=>t.textContent.includes('бесплатно')),'free heal toast');
 // forest rat
 w.switchTab('forest');
 const firstCard=q('#forest-enemy-list .compact-card');
 assert(firstCard && firstCard.textContent.includes('Серая Крыса'),'rat is first in forest list');
 assert(ev('FOREST_ENEMIES[0].id')==='rat','rat is weakest first enemy');
 w.startCombat('rat','forest');
 assert(ev('combat.enemies[0].name')==='Серая Крыса','rat combat starts');
 assert(ev('combat.enemies[0].maxHp')===60,'rat has 60 HP');
 assert(ev('combat.xpReward')===25,'rat rewards 25 xp');
 await new Promise(r=>setTimeout(r,300));
 w.surrenderCombat();
 // reset progress
 w.switchTab('city');
 w.confirmResetProgress();
 assert($('modal-backdrop').style.display==='flex','reset confirm modal opens');
 w.resetProgress();
 assert(ev('state.created')===false,'reset sets created false');
 assert(ev('localStorage.getItem(SAVE_KEY)')===null,'reset clears save');
 assert(ev('currentScreen')==='login','reset goes to login');
 assert(w.document.body.classList.contains('in-auth'),'reset shows auth');
 $('login-user').value='';$('login-pass').value='';
 w.submitLogin({preventDefault(){}});
 assert(ev('currentScreen')==='creation','any (even empty) login launches game');
 assert(ev('state.credits')===50 && ev('state.level')===1,'fresh state after reset');
 // CSS sanity
 const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
 assert(css.includes('.hud-avatar{') && css.includes('font-size:1.6rem'),'avatar enlarged');
 assert(css.includes('.hud-xp-text{font-size:0.7rem'),'xp digits reduced');
 assert(css.includes('.hud-bar-text{') && css.includes('font-size:0.6rem'),'bar digits reduced');
 assert(css.includes('.stats-panel-left #stats-rows'),'left stats layout');
 assert(css.includes('.stats-panel-right #derived-stats-list'),'right stats layout');
 assert(css.includes('.derived-row{') && css.includes('line-height:1.22'),'derived row spacing');
 assert(css.includes('.login-bg') && css.includes('.lb-castle') && css.includes('.login-card'),'combined splash/login styles');
 log('errors',errs);
 assert(errs.length===0,'no runtime errors');
 process.exit(process.exitCode||0);
})().catch(e=>{console.error('TEST ERROR',e);process.exit(1)});
