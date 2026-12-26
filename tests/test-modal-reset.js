const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
for(const f of ['data.js','data/items.js','data/mobs.js','data/quests.js','data/dialogues.js','i18n.js','state.js','sound.js','combat.js','ui.js','game.js']){const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);}
const assert=(c,m)=>{if(!c){console.error('FAIL:',m);process.exitCode=1}else console.log('ok -',m)};
(async()=>{
 w.goToLogin();w.submitLogin({preventDefault(){}});w.setCreationNick('Tester');w.selectCreationClass('warrior');w.confirmCreation();
 w.switchTab('forest');w.startCombat('rat','forest');
 w.switchTab('city'); // blocked in combat
 assert(w.eval('currentScreen')==='combat','combat screen active');
 // finish combat by surrender then switch
 w.surrenderCombat();
 await new Promise(r=>setTimeout(r,60));
 w.switchTab('city');
 assert(w.eval('currentScreen')==='city','city after combat');
 // set fake progress
 w.eval("state.credits=999;state.level=5;saveState();");
 w.confirmResetProgress();
 assert(w.document.getElementById('modal-backdrop').style.display==='flex','confirm modal shown');
 const btns=[...w.document.querySelectorAll('#modal-actions button')];
 assert(btns.length===2 && btns[0].textContent==='Да, сбросить','buttons');
 btns[0].click();
 assert(w.document.getElementById('modal-backdrop').style.display==='none','modal closes on confirm');
 await new Promise(r=>setTimeout(r,60));
 assert(w.eval('currentScreen')==='login','after confirm reset -> login');
 assert(w.eval('state.created')===false && w.eval('state.level')===1 && w.eval('state.credits')===50,'default state restored');
 assert(w.localStorage.getItem('old_city_rpg_v5')===null,'save removed');
 w.submitLogin({preventDefault(){}});
 assert(w.eval('currentScreen')==='creation','can start new game');
 assert(errs.length===0,'no errors '+errs.join('|'));
 process.exit(process.exitCode||0);
})();
