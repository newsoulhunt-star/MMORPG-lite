/* i18n/core.js — динамические переводы данных, EN_RU, L/tr/applyI18n и setLang. */
if(typeof NG_ITEMS!=='undefined')NG_ITEMS.forEach(it=>{if(it.name&&it.nameEn)RU_EN[it.name]=it.nameEn});
if(typeof MYSTIC_ITEMS!=='undefined')MYSTIC_ITEMS.forEach(it=>{if(it.name&&it.nameEn)RU_EN[it.name]=it.nameEn;if(it.desc&&it.descEn)RU_EN[it.desc]=it.descEn});
if(typeof MYSTIC_RECIPES!=='undefined')MYSTIC_RECIPES.forEach(r=>{if(r&&r.name&&r.nameEn)RU_EN[r.name]=r.nameEn;if(r&&r.desc&&r.descEn)RU_EN[r.desc]=r.descEn});
if(typeof ENCHANT_SCROLLS!=='undefined')Object.keys(ENCHANT_SCROLLS).forEach(k=>{const d=ENCHANT_SCROLLS[k];if(d&&d.name&&d.nameEn)RU_EN[d.name]=d.nameEn;if(d&&d.desc&&d.descEn)RU_EN[d.desc]=d.descEn});
if(typeof ENCHANT_CRYSTALS!=='undefined')Object.keys(ENCHANT_CRYSTALS).forEach(k=>{const d=ENCHANT_CRYSTALS[k];if(d&&d.name&&d.nameEn)RU_EN[d.name]=d.nameEn;if(d&&d.desc&&d.descEn)RU_EN[d.desc]=d.descEn});
if(typeof SETS!=='undefined')Object.keys(SETS).forEach(id=>{const set=SETS[id];if(set&&set.name&&set.nameEn)RU_EN[set.name]=set.nameEn});
if(typeof JEWELRY_CATALOG!=='undefined')JEWELRY_CATALOG.forEach(g=>{if(g&&g.name&&g.nameEn)RU_EN[g.name]=g.nameEn});
if(typeof MATERIALS!=='undefined')Object.keys(MATERIALS).forEach(k=>{const m=MATERIALS[k];if(m&&m.name&&m.nameEn)RU_EN[m.name]=m.nameEn;if(m&&m.desc&&m.descEn)RU_EN[m.desc]=m.descEn});
if(typeof CRAFTER_RECIPES!=='undefined')CRAFTER_RECIPES.concat(JEWELER_RECIPES,ALCHEMIST_RECIPES).forEach(r=>{if(r&&r.name&&r.nameEn)RU_EN[r.name]=r.nameEn;if(r&&r.desc&&r.descEn)RU_EN[r.desc]=r.descEn});
if(typeof MYSTIC_SHOP_ITEMS!=='undefined')MYSTIC_SHOP_ITEMS.forEach(o=>{if(o&&o.name&&o.nameEn)RU_EN[o.name]=o.nameEn});
if(typeof PLANNED_ZONES!=='undefined')PLANNED_ZONES.forEach(z=>{if(z.nameRu&&z.nameEn)RU_EN[z.nameRu]=z.nameEn;if(z.boss&&z.boss.nameRu&&z.boss.nameEn)RU_EN[z.boss.nameRu]=z.boss.nameEn});
const EN_RU={};
Object.keys(RU_EN).forEach(k=>{const v=RU_EN[k];if(!(v in EN_RU))EN_RU[v]=k});
function L(ru,en){return uiLang==='en'?en:ru}
function tr(s){
 if(typeof s!=='string'||!s)return s;
 if(uiLang==='en'){
  if(RU_EN[s])return RU_EN[s];
  if(/^✦ .* \(искл\.\)$/.test(s))return '✦ '+tr(s.slice(2,-8))+' (exc.)';
  if(/ \[Искл\.: \+20%\]$/.test(s))return tr(s.replace(/ \[Искл\.: \+20%\]$/,''))+' [Exc.: +20%]';
  return s;
 }
 if(EN_RU[s])return EN_RU[s];
 if(/^✦ .* \(exc\.\)$/.test(s))return '✦ '+tr(s.slice(2,-7))+' (искл.)';
 if(/ \[Exc\.: \+20%\]$/.test(s))return tr(s.replace(/ \[Exc\.: \+20%\]$/,''))+' [Искл.: +20%]';
 return s;
}
const I18N_ATTRS=['title','placeholder','aria-label'];
function applyI18n(root){
 root=root||document.body;if(!root||typeof document==='undefined')return;
 if(root.nodeType===3){
  const p=root.parentElement;if(!p||p.tagName==='SCRIPT'||p.tagName==='STYLE')return;
  const v=root.nodeValue;if(!v)return;
  const m=v.match(/^(\s*)([\s\S]*?)(\s*)$/);if(!m||!m[2])return;
  const out=tr(m[2]);if(out!==m[2])root.nodeValue=m[1]+out+m[3];
  return;
 }
 if(!root.querySelectorAll)return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null,false);
 const nodes=[];let n;while(n=walk.nextNode())nodes.push(n);
 nodes.forEach(nd=>{
  const p=nd.parentElement;if(!p||p.tagName==='SCRIPT'||p.tagName==='STYLE')return;
  const v=nd.nodeValue;if(!v)return;
  const m=v.match(/^(\s*)([\s\S]*?)(\s*)$/);if(!m||!m[2])return;
  const out=tr(m[2]);if(out!==m[2])nd.nodeValue=m[1]+out+m[3];
 });
 const els=root.nodeType===1?root.querySelectorAll('*'):[];
 els.forEach(el=>{
  I18N_ATTRS.forEach(a=>{
   if(!el.hasAttribute(a))return;
   const v=el.getAttribute(a);const out=tr(v);if(out!==v)el.setAttribute(a,out);
  });
 });
}
function refreshLangUI(){
 if(typeof document==='undefined')return;
 document.documentElement.lang=uiLang;
 document.title=uiLang==='en'?'Browser RPG — '+CITIES.ashengard.nameEn:'Браузерная РПГ — '+CITIES.ashengard.name;
 if(typeof refreshSplashText==='function')refreshSplashText();
 const label=uiLang==='en'?'EN':'RU';
 document.querySelectorAll('.lang-btn').forEach(b=>{
  b.textContent=label;
  b.title=uiLang==='en'?'Language: English (click for Русский)':'Язык: Русский (нажмите для English)';
  b.setAttribute('aria-label',b.title);
 });
}
function rerenderForLang(){
 if(typeof currentScreen==='undefined')return;
 if(typeof closeModal==='function'){
  const bd=document.getElementById('modal-backdrop');
  if(bd&&bd.style.display&&bd.style.display!=='none')closeModal();
 }
 if(typeof state==='undefined'||!state)return;
 if(currentScreen==='creation'&&typeof renderCreation==='function')renderCreation();
 if(currentScreen==='codex'&&typeof renderCodex==='function')renderCodex();
 if(typeof refreshLoginHint==='function')refreshLoginHint();
 if(typeof renderHeader==='function')renderHeader();
 if(typeof updateHud==='function')updateHud();
 if(typeof renderAll==='function')renderAll();
 if(currentScreen==='combat'&&typeof combat!=='undefined'&&combat){
  if(typeof renderCombatUI==='function')renderCombatUI();
  if(typeof renderCombatSkillbar==='function')renderCombatSkillbar();
  if(typeof renderFarmStrip==='function')renderFarmStrip();
  if(typeof updateCombatCast==='function')updateCombatCast();
 }
 const scr=document.getElementById('screen-'+currentScreen);
 if(scr)applyI18n(scr);
 const logBox=document.getElementById('combat-log');if(logBox)applyI18n(logBox);
}
function setLang(lang){
 if(lang!=='en'&&lang!=='ru')lang='ru';
 uiLang=lang;
 if(typeof state!=='undefined'&&state)state.lang=uiLang;
 try{localStorage.setItem(LANG_KEY,uiLang)}catch(e){}
 if(typeof state!=='undefined'&&state&&state.created&&typeof saveState==='function')saveState();
 refreshLangUI();
 if(typeof document!=='undefined')applyI18n(document.body);
 rerenderForLang();
}
function toggleLang(){setLang(uiLang==='en'?'ru':'en')}
function initLang(){
 refreshLangUI();
 if(typeof document!=='undefined')applyI18n(document.body);
 rerenderForLang();
}
if(typeof document!=='undefined'&&document.documentElement)refreshLangUI();
