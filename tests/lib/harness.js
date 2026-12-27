/* Общий jsdom-харнесс: HTML и порядок скриптов берутся из index.html. */
const fs=require('fs');
const path=require('path');
const {JSDOM}=require('jsdom');
const {ROOT,getAppScripts,readAppFile}=require('./app-files');

function mountGame(options){
 options=options||{};
 const root=options.root||ROOT;
 const files=options.files||getAppScripts(root);
 const rawHtml=(options.html!=null?options.html:fs.readFileSync(path.join(root,'index.html'),'utf8'))
  .replace(/<script src="[^"]+"><\/script>/g,'');
 const dom=new JSDOM(rawHtml,{
  runScripts:'dangerously',
  url:'http://localhost/',
  pretendToBeVisual:true,
  beforeParse(w){
   if(options.savedLang)w.localStorage.setItem('old_city_lang',options.savedLang);
   if(options.beforeParse)options.beforeParse(w);
  }
 });
 const w=dom.window;
 if(options.setup)options.setup(w);
 const errs=[];
 w.addEventListener('error',e=>errs.push(String(e.error||e.message)));
 for(const f of files){
  const s=w.document.createElement('script');
  s.textContent=readAppFile(f,root);
  w.document.body.appendChild(s);
 }
 const close=()=>{
  try{
   if(typeof w.stopCombatTick==='function')w.stopCombatTick();
   if(typeof w.clearRespawnTimer==='function')w.clearRespawnTimer();
   w.close();
  }catch(e){}
 };
 return {w,dom,errs,close};
}

module.exports={mountGame};
