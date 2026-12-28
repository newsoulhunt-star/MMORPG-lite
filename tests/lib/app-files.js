/* Единый источник списка скриптов игры: порядок берётся из index.html. */
const fs=require('fs');
const path=require('path');
const ROOT=path.resolve(__dirname,'..','..');
const scriptCache=new Map();
const fileCache=new Map();

function getAppScripts(root){
 root=root||ROOT;
 if(!scriptCache.has(root)){
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const list=[...html.matchAll(/<script src="\.\/([^"]+)"><\/script>/g)].map(m=>m[1].split('?')[0]);
  if(!list.length)throw new Error('index.html: не найдено локальных <script src="./...">');
  scriptCache.set(root,list);
 }
 return scriptCache.get(root);
}

function getCheckScripts(root){
 root=root||ROOT;
 return getAppScripts(root).concat(['sw.js']);
}

function readAppFile(rel,root){
 root=root||ROOT;
 const key=root+'::'+rel;
 if(!fileCache.has(key))fileCache.set(key,fs.readFileSync(path.join(root,rel),'utf8'));
 return fileCache.get(key);
}

function getGroupFiles(group,root){
 return getAppScripts(root).filter(f=>f===group+'.js'||f.startsWith(group+'/'));
}

function readGroup(group,root){
 return getGroupFiles(group,root).map(f=>readAppFile(f,root)).join('\n');
}

function readAppSources(root){
 return getAppScripts(root).map(f=>readAppFile(f,root)).join('\n');
}

module.exports={ROOT,getAppScripts,getCheckScripts,readAppFile,getGroupFiles,readGroup,readAppSources};
