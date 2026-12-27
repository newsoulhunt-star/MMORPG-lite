/* Быстрая проверка синтаксиса всех скриптов игры (порядок и список — из index.html + sw.js). */
const fs=require('fs');
const path=require('path');
const vm=require('vm');
const {ROOT,getCheckScripts}=require('./lib/app-files');

let failed=0;
for(const file of getCheckScripts()){
 try{
  const src=fs.readFileSync(path.join(ROOT,file),'utf8');
  new vm.Script(src,{filename:file});
  console.log('PASS  node --check ' + file);
 }catch(err){
  failed++;
  console.log('FAIL  node --check ' + file);
  console.log(String(err&&err.message||err));
 }
}
process.exit(failed?1:0);
