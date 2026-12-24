const {JSDOM}=require('jsdom');
const fs=require('fs'),path=require('path');
const dir=path.resolve(__dirname,'..');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true});
const w=dom.window;
w.localStorage.setItem('old_city_rpg_v5',JSON.stringify({version:5,created:true,classId:'berserker',level:10,xp:0,skillPoints:4,baseStats:{str:17,agi:14,int:3,end:6},freePoints:2,currentHp:40,credits:4031,wins:5,fights:5,inventory:[],skills:{},skillQueue:['b_cleave',null,null,null],equipped:{weapon1:{id:'sword_rusty',name:'Ржавый клинок',slot:'weapon1',dmgMin:2,dmgMax:4,crit:3,speedMult:1.0}}}));
const errors=[];
for(const f of ['data.js','i18n.js','state.js','sound.js','combat.js','game.js']){const s=w.document.createElement('script');s.textContent=fs.readFileSync(path.join(dir,f),'utf8');w.document.body.appendChild(s);}
const ev=c=>w.eval(c);
console.log('screen',ev('currentScreen'),'version',ev('state.version'),'baseStats',JSON.stringify(ev('state.baseStats')),'level',ev('state.level'),'free',ev('state.freePoints'));
console.log('maxHp',ev('calcDerivedStats(state.baseStats,state.equipped).maxHp'),'pAtk',ev('calcDerivedStats(state.baseStats,state.equipped).pAtk'));
w.openCharacter();w.switchCharTab('stats');
console.log('rows',w.document.querySelectorAll('#stats-rows .stat-block').length,'val-str',w.document.getElementById('val-str').textContent,'free',w.document.getElementById('free-points').textContent);
console.log('level meta',w.document.getElementById('stats-level').textContent,'xp',w.document.getElementById('stats-xp').textContent);
console.log('derived hp',w.document.getElementById('derived-stats-list').textContent.match(/Здоровье[^Р]*/)[0]);
process.exit(0);
