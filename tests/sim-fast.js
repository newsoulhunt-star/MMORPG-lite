const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
function boot(){
 const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
 const w=dom.window;const errs=[];w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
 for(const f of ['data.js','data/items.js','data/mobs.js','data/quests.js','data/dialogues.js','i18n.js','state.js','sound.js','combat.js','ui.js','game.js']){const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);}
 w.eval('startCombatTick=function(){};stopCombatTick=function(){};showToast=function(){};showModal=function(){};playSound=function(){};saveState=function(){};renderAll=function(){};renderHeader=function(){};updateHud=function(){};renderCombatUI=function(){};renderFarmStrip=function(){};renderArenaLobby=function(){};renderForestLobby=function(){};showScreen=function(){};addCombatLog=function(){};animateAttack=function(){};animateHit=function(){};spawnDamageNumber=function(){};updateCombatBars=function(){};updateCombatActions=function(){};');
 return {w,errs};
}
function makeBuild(w,cfg){
 w.localStorage.clear();
 w.eval('state=getDefaultState();validateState();combat=null;farmSession=null;if(clearRespawnTimer)clearRespawnTimer();');
 const {level=1,stats={},weapon='low',gear='starter',skills={},queue=['w_slash',null,null,null],passiveSlots=[null,null,null]}=cfg;
 w.eval(`state.created=true;state.classId='warrior';state.level=${level};state.xp=0;state.skillPoints=0;state.freePoints=0;`);
 for(const k of ['str','agi','end','int','wis','spr','luk']) w.eval(`state.baseStats.${k}=${stats[k]??3};`);
 w.eval('state.inventory=[];state.equipped=getDefaultEquipped();');
 if(weapon){const wid=weapon==='low'?'ng_1':weapon==='mid'?'ng_2':weapon==='top'?'ng_3':weapon;const wi=w.eval(`NG_CATALOG[${JSON.stringify(wid)}]&&JSON.parse(JSON.stringify(NG_CATALOG[${JSON.stringify(wid)}]))`);if(wi)w.eval(`state.equipped.weapon1=${JSON.stringify(wi)};`);}
 if(gear==='starter'||gear==='crafted'){
  for(const id of ['ng_16','ng_17','ng_18','ng_19','ng_20']){const it=w.eval(`NG_CATALOG[${JSON.stringify(id)}]&&JSON.parse(JSON.stringify(NG_CATALOG[${JSON.stringify(id)}]))`);if(it)w.eval(`state.equipped.${it.slot}=${JSON.stringify(it)};`);}
 }
 if(gear==='crafted'){
  for(const [slot,id] of [['helmet','hunter_helmet'],['armor','wolf_jacket'],['boots','bear_paws']]){
   const it=w.eval(`(()=>{const arr=[].find(x=>x.id==='${id}');return arr?JSON.parse(JSON.stringify(arr)):null})()`);
   if(it)w.eval(`state.equipped.${slot}=${JSON.stringify(it)};`);
  }
 }
 const skillObj=w.eval('getDefaultSkills()');
 Object.keys(skillObj).forEach(k=>skillObj[k]=0);
 skillObj.w_slash=1;
 Object.assign(skillObj,skills);
 w.eval(`state.skills=${JSON.stringify(skillObj)};state.skillQueue=${JSON.stringify(queue)};state.passiveSlots=${JSON.stringify(passiveSlots)};`);
 w.eval('state.currentHp=calcDerivedStats(state.baseStats,state.equipped).maxHp;');
 return w.eval('JSON.stringify(state)');
}
function evalEnemy(w,snap,enemy,source,n){
 const code=`(function(){
  const snap=${JSON.stringify(snap)};const enemy=${JSON.stringify(enemy)};const source=${JSON.stringify(source)};const N=${n};
  let wins=0,t=0,hp=0,hpp=0,minHp=1,noCombat=0;
  for(let i=0;i<N;i++){
   clearRespawnTimer();if(combat){stopCombatTick();combat=null}farmSession=null;
   state=JSON.parse(snap);validateState();
   let seed=(1000+i*7919)|0;Math.random=function(){seed=(seed+0x6D2B79F5)|0;let x=Math.imul(seed^seed>>>15,1|seed);x=x+Math.imul(x^x>>>7,61|x)^x;return ((x^x>>>14)>>>0)/4294967296;};
   startCombat(enemy,source);
   if(!combat){noCombat++;continue;}
   let ticks=0;
   while(ticks<3000&&combat&&!combat.finished){combatTick();ticks++;}
   if(combat){const p=combat.allies.find(a=>a.isPlayer);const win=!!(combat.finished&&p&&p.hp>0&&combat.enemies.every(x=>x.hp<=0));if(win){wins++;t+=combat.currentTime;hp+=p.hp;const ratio=p.hp/p.maxHp;hpp+=ratio;if(ratio<minHp)minHp=ratio;}}
  }
  return {wr:wins/N,time:t/Math.max(1,wins)/1000,hp:hp/Math.max(1,wins),hpp:hpp/Math.max(1,wins),minHp,noCombat};
 })()`;
 return w.eval(code);
}
const SIM_RUNS=8;
module.exports={boot,makeBuild,evalEnemy};
if(require.main===module){
 const {w}=boot();
 const defaultStats={str:7,agi:5,end:6,int:3,wis:3,spr:3,luk:4};
 const enemies=[['rat','forest'],['boar','forest'],['wolf','forest'],['bear','forest'],['alpha_wolf','forest'],['scarecrow','arena'],['novice_guard','arena'],['shadow_cutthroat','arena']];
 const builds={
  'L1 low basic':{level:1,stats:defaultStats,weapon:'low',skills:{}},
  'L1 low crush':{level:1,stats:defaultStats,weapon:'low',skills:{w_crush:1},queue:['w_crush','w_slash',null,null]},
  'L1 low weapon passive':{level:1,stats:defaultStats,weapon:'low',skills:{wp_weapon:1},passiveSlots:['wp_weapon',null,null]},
  'L1 low crush+weapon':{level:1,stats:defaultStats,weapon:'low',skills:{w_crush:1,wp_weapon:1},queue:['w_crush','w_slash',null,null],passiveSlots:['wp_weapon',null,null]},
  'L1 low crush+armor':{level:1,stats:defaultStats,weapon:'low',skills:{w_crush:1,wp_armor:1},queue:['w_crush','w_slash',null,null],passiveSlots:['wp_armor',null,null]},
  'L1 low crush+weapon+armor':{level:1,stats:defaultStats,weapon:'low',skills:{w_crush:1,wp_weapon:1,wp_armor:1},queue:['w_crush','w_slash',null,null],passiveSlots:['wp_weapon','wp_armor',null]},
 };
 for(const [name,cfg] of Object.entries(builds)){
  const snap=makeBuild(w,cfg);
  console.log('\n== '+name, w.eval('JSON.stringify((d=>({pAtk:+d.pAtk.toFixed(1),maxHp:d.maxHp,pDef:+d.pDef.toFixed(1),atkSpd:+d.atkSpd.toFixed(1),interval:getAttackIntervalMs(CLASSES.warrior.active[0],buildPlayerCombatant())}))(calcDerivedStats(state.baseStats,state.equipped)))'));
  for(const [e,src] of enemies){const r=evalEnemy(w,snap,e,src,SIM_RUNS);console.log(e.padEnd(16),'wr',r.wr.toFixed(2),'t',r.time.toFixed(1)+'s','hpLeft',r.hpp.toFixed(2),r.noCombat?'NOCOMBAT':'');}
 }
 process.exit(0);
}
