/* ui/enchant.js — модальное окно заточки и renderCharacter. */
/* ============ ЗАТОЧКА: МОДАЛЬНОЕ ОКНО ============ */
let enchantModalFromScroll=false;
let enchantModalScrollId=null;
let enchantModalFeedback=null;

function enchantEsc(v){
 return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function enchantLocalizedName(item){
 const grade=getItemGrade(item);
 if(typeof itemCardLocalizedName==='function')return itemCardLocalizedName(item,grade);
 if(!item)return '';
 if(itemLang()==='en')return item.nameEn||(typeof tr==='function'?tr(item.name):item.name)||'';
 return item.name||item.nameEn||'';
}
function getEnchantEquipmentList(){
 const out=[];const seen={};
 ALL_SLOTS.forEach(sl=>{
  const it=state.equipped&&state.equipped[sl];
  if(!it||!isEquipmentItem(it)||!isEnchantableGrade(it))return;
  const key=it.uid||it.id;
  if(seen[key])return;seen[key]=1;
  out.push({key:key,item:it,equippedSlot:sl});
 });
 (state.inventory||[]).forEach(it=>{
  if(!it||!isEquipmentItem(it)||!isEnchantableGrade(it))return;
  const key=it.uid||it.id;
  if(seen[key])return;seen[key]=1;
  out.push({key:key,item:it,equippedSlot:null});
 });
 return out;
}
function getEnchantEntryByKey(key){
 if(key==null)return null;
 for(const sl of ALL_SLOTS){
  const it=state.equipped&&state.equipped[sl];
  if(it&&isEquipmentItem(it)&&(it.uid||it.id)===key)return {key:key,item:it,equippedSlot:sl};
 }
 const it=(state.inventory||[]).find(x=>x&&isEquipmentItem(x)&&(x.uid||x.id)===key);
 return it?{key:key,item:it,equippedSlot:null}:null;
}
function getEnchantScrollStock(scrollId){
 if(!scrollId||!Array.isArray(state.inventory))return 0;
 let total=0;
 state.inventory.forEach(it=>{
  if(it&&it.id===scrollId&&isStackDefId(scrollId))total+=Math.max(0,Math.floor(Number(it.count)||1));
 });
 return total;
}
function getEnchantItemsForScroll(scrollId){
 if(!scrollId)return [];
 return getEnchantEquipmentList().filter(e=>getEnchantScrollId(e.item)===scrollId&&getEnchantLevel(e.item)<ENCHANT_MAX);
}
function getEnchantUnavailableReason(item){
 if(!item||!isEquipmentItem(item)||!isEnchantableGrade(item))return L('Этот предмет нельзя заточить','This item cannot be enchanted');
 if(getEnchantLevel(item)>=ENCHANT_MAX)return L('Достигнут максимум +10','Maximum +10 reached');
 return '';
}
function enchantStatLabel(key,lang){
 const l=(lang||itemLang())==='en'?'en':'ru';
 const sample=(typeof ITEM_PCT_KEYS!=='undefined'&&ITEM_PCT_KEYS.indexOf(key)>=0)?0.01:1;
 if(typeof itemStatLine==='function'){
  const t=itemStatLine(key,sample,l);
  if(t)return t.replace(/: [^:]*$/,'');
 }
 return key;
}
function enchantStatIsPct(key){
 if(typeof ITEM_PCT_KEYS!=='undefined'&&ITEM_PCT_KEYS.indexOf(key)>=0)return true;
 return key==='lifesteal'||key==='dmgTakenReduction'||key==='critResist'||key==='pPen'||key==='mPen';
}
function enchantStatFmt(key,v){
 return enchantStatIsPct(key)?itemPct(v):itemNum(v);
}
function getEnchantStatPreviewLines(item,next){
 const base=getItemStats(item);
 const cur=getEnchantFlatStats(item);
 const nextFlat=getEnchantStatGainAt(item,next);
 const out=[];
 const seen={};
 const order=(typeof ITEM_DESC_ORDER!=='undefined'?ITEM_DESC_ORDER:[]).slice();
 Object.keys(cur).concat(Object.keys(nextFlat)).forEach(k=>{if(!seen[k]){seen[k]=1;if(order.indexOf(k)<0)order.push(k)}});
 order.forEach(k=>{
  if(!(k in cur)&&!(k in nextFlat))return;
  if(!cur[k]&&!nextFlat[k])return;
  const before=Math.round(((Number(base[k])||0)+(Number(cur[k])||0))*100)/100;
  const after=Math.round(((Number(base[k])||0)+(Number(nextFlat[k])||0))*100)/100;
  const delta=Math.round((after-before)*100)/100;
  if(!delta)return;
  out.push({key:k,label:enchantStatLabel(k),before:before,after:after,delta:delta});
 });
 return out;
}
function getEnchantNextBonus(item,next){
 const rows=typeof getMysticTableRows==='function'?getMysticTableRows(item):null;
 if(rows){
  const prev=rows[Math.max(0,next-1)]||{},cur=rows[Math.max(0,next)]||{};
  const diff={};
  Object.keys(cur).forEach(k=>{const d=Math.round(((Number(cur[k])||0)-(Number(prev[k])||0))*100)/100;if(d)diff[k]=d});
  const text=enchantBonusText(diff,itemLang());
  return text||null;
 }
 const tier=getEnchantBonusTier(item);
 if(!tier||!tier[next])return null;
 const text=enchantBonusText(tier[next],itemLang());
 return text||null;
}
function buildEnchantNoticeHtml(item,chance,maxed,next){
 if(maxed){
  return '<div class="enchant-notice enchant-safe">✦ '+enchantEsc(L('Достигнут максимум +10.','Maximum +10 reached.'))+'</div>';
 }
 const grade=getItemGrade(item);
 if(chance>=100){
  if(isEnchantSafeGrade(grade)){
   return '<div class="enchant-notice enchant-safe">✓ '+enchantEsc(L('Безопасная заточка: при неудаче сгорит только свиток, предмет и текущий уровень сохранятся.','Safe enchant: on failure only the scroll burns; the item and its current level are kept.'))+'</div>';
  }
  return '<div class="enchant-notice enchant-safe">✓ '+enchantEsc(L('Гарантированная попытка: успех 100%, предмет не может сломаться.','Guaranteed attempt: 100% success, the item cannot break.'))+'</div>';
 }
 if(isEnchantRiskyGrade(grade)&&willEnchantDestroy(item)){
  const crystalId=getEnchantCrystalId(grade);
  const cd=crystalId?getStackDef(crystalId):null;
  const qty=getEnchantDestroyCrystalQty(item);
  return '<div class="enchant-notice enchant-danger">⚠ '+enchantEsc(L('Опасная заточка: при неудаче предмет разрушится','Risky enchant: on failure the item will be destroyed')+(cd?' -> '+L(cd.name,cd.nameEn)+' ×'+qty:'')+'.')+'</div>';
 }
 if(isEnchantSafeGrade(grade)){
  return '<div class="enchant-notice enchant-safe">✓ '+enchantEsc(L('Безопасная заточка: при неудаче сгорит только свиток, предмет и текущий уровень сохранятся.','Safe enchant: on failure only the scroll burns; the item and its current level are kept.'))+'</div>';
 }
 return '<div class="enchant-notice enchant-warn">⚠ '+enchantEsc(L('Первые +3 гарантированы. С +4 неудачная попытка разрушает предмет.','First +3 are guaranteed. From +4 a failed attempt destroys the item.'))+'</div>';
}
function buildEnchantScrollRowHtml(scrollId){
 const sd=scrollId?getStackDef(scrollId):null;
 const have=scrollId?getEnchantScrollStock(scrollId):0;
 const name=sd?((sd.icon||'')+' '+L(sd.name,sd.nameEn)):String(scrollId||'—');
 return '<div class="enchant-scroll-row">'+enchantEsc(L('Нужен свиток: ','Required scroll: '))+
  '<span class="enchant-scroll-name">'+enchantEsc(name)+'</span> '+
  '<span class="enchant-have '+(have>0?'ok':'lack')+'">('+enchantEsc(L('в наличии','in stock'))+': '+have+')</span></div>';
}
function buildEnchantFeedbackHtml(){
 const fb=enchantModalFeedback;
 if(!fb)return '';
 const type=fb.type||'failure';
 return '<div class="enchant-feedback enchant-feedback-'+enchantEsc(type)+' '+enchantEsc(type)+'" role="status">'+enchantEsc(fb.text||'')+'</div>';
}
function buildEnchantModalHtml(){
 const entry=enchantSelected!=null?getEnchantEntryByKey(enchantSelected):null;
 if(!entry&&enchantSelected!=null)enchantSelected=null;
 const item=entry?entry.item:null;
 const activeScrollId=enchantModalFromScroll?enchantModalScrollId:(item?getEnchantScrollId(item):enchantModalScrollId);
 const fbType=enchantModalFeedback&&enchantModalFeedback.type?enchantModalFeedback.type:'';
 let html='<div class="enchant-modal-card enchant-modal'+(fbType?' feedback-'+enchantEsc(fbType):'')+'">';
 html+='<div class="enchant-modal-head">';
 if(item){
  const grade=getItemGrade(item);
  const lvl=getEnchantLevel(item);
  html+='<div class="enchant-item-icon-box">'+iconWithGradeHtml(item.icon||'',null,'enchant-item-icon',{item:item,badge:false})+'</div>';
  html+='<div class="enchant-item-head-main">';
  html+='<div class="enchant-item-title">'+(lvl>0?'<span class="item-card-ench '+itemCardEnchantBadgeClass(lvl)+'">+'+lvl+'</span> ':'')+enchantEsc(enchantLocalizedName(item))+'</div>';
  html+='<div class="enchant-item-location">'+(entry.equippedSlot?L('Надето','Equipped'):L('В инвентаре','In inventory'))+'</div>';
  html+='</div>';
  html+='<div class="enchant-item-head-side">';
  if(grade&&grade!=='SPECIAL')html+='<span class="enchant-grade-badge item-card-head-grade grade-'+String(grade).toLowerCase()+'">['+enchantEsc(grade)+']</span>';
  html+='<button type="button" class="enchant-modal-close" data-enchant-action="close" aria-label="'+enchantEsc(L('Закрыть','Close'))+'">✕</button>';
  html+='</div>';
 }else{
  const sd=activeScrollId?getStackDef(activeScrollId):null;
  html+='<div class="enchant-item-icon-box"><span class="enchant-item-icon">'+(sd&&sd.icon?enchantEsc(sd.icon):'⚒')+'</span></div>';
  html+='<div class="enchant-item-head-main">';
  html+='<div class="enchant-item-title">'+enchantEsc(L('Заточка','Enchant'))+'</div>';
  if(sd)html+='<div class="enchant-item-location">'+enchantEsc(L(sd.name,sd.nameEn))+'</div>';
  html+='</div>';
  html+='<div class="enchant-item-head-side"><button type="button" class="enchant-modal-close" data-enchant-action="close" aria-label="'+enchantEsc(L('Закрыть','Close'))+'">✕</button></div>';
 }
 html+='</div>';
 html+='<div class="enchant-modal-body">';
 html+=buildEnchantFeedbackHtml();
 if(enchantModalFromScroll){
  const matches=getEnchantItemsForScroll(enchantModalScrollId);
  html+='<div class="enchant-switcher">';
  html+='<div class="enchant-switcher-title">'+enchantEsc(L('Подходящие предметы','Suitable items'))+'</div>';
  if(matches.length){
   html+='<div class="enchant-switcher-list">';
   matches.forEach(e=>{
    const it=e.item,lvl=getEnchantLevel(it);
    const sel=enchantSelected===e.key;
    html+='<button type="button" class="enchant-switch-item'+(sel?' selected':'')+'" data-enchant-key="'+enchantEsc(e.key)+'">'+
     '<span class="enchant-switch-icon">'+iconWithGradeHtml(it.icon||'',null,'',{item:it,badge:false})+'</span>'+
     '<span class="enchant-switch-name">'+enchantEsc(enchantLocalizedName(it))+'</span>'+
     (lvl>0?'<span class="enchant-switch-lvl">+'+lvl+'</span>':'')+
     (e.equippedSlot?'<span class="enchant-switch-eq">'+enchantEsc(L('надето','equipped'))+'</span>':'')+
     '</button>';
   });
   html+='</div>';
  }else{
   html+='<div class="enchant-empty">'+enchantEsc(L('Нет подходящей экипировки для этого свитка.','No suitable equipment for this scroll.'))+'</div>';
  }
  html+='</div>';
 }
 if(!item){
  if(!enchantModalFromScroll){
   const msg=(enchantModalFeedback&&enchantModalFeedback.type==='destroyed')?L('Предмет разрушен.','The item was destroyed.'):L('Предмет недоступен.','The item is unavailable.');
   html+='<div class="enchant-empty">'+enchantEsc(msg)+'</div>';
  }
  if(activeScrollId)html+=buildEnchantScrollRowHtml(activeScrollId);
 }else{
  const lvl=getEnchantLevel(item);
  const maxed=lvl>=ENCHANT_MAX;
  const next=Math.min(ENCHANT_MAX,lvl+1);
  const chance=getEnchantChance(item);
  html+='<div class="enchant-level-row">'+enchantEsc(L('Заточка: ','Enchant: '))+'<strong class="enchant-lvl">+'+lvl+'</strong>';
  if(!maxed)html+=' <span class="enchant-arrow">-></span> <strong class="enchant-next">+'+next+'</strong>';
  html+=' <span class="enchant-max-note">('+enchantEsc(L('из','of'))+' +'+ENCHANT_MAX+')</span></div>';
  if(!maxed){
   const risky=isEnchantRiskyGrade(getItemGrade(item))&&chance<100;
   html+='<div class="enchant-chance-row">'+enchantEsc(L('Шанс успеха: ','Success chance: '))+'<strong class="enchant-chance'+(risky?' risky':'')+'">'+chance+'%</strong></div>';
   const lines=getEnchantStatPreviewLines(item,next);
   if(lines.length){
    html+='<div class="enchant-preview enchant-stat-preview">';
    lines.forEach(l=>{
     html+='<div class="enchant-stat-line">'+enchantEsc(l.label+': '+enchantStatFmt(l.key,l.before)+' -> '+enchantStatFmt(l.key,l.after)+' (+'+enchantStatFmt(l.key,l.delta)+')')+'</div>';
    });
    html+='</div>';
   }
   const newBonus=getEnchantNextBonus(item,next);
   if(newBonus){
    html+='<div class="enchant-preview enchant-new-bonus enchant-tier-preview">'+enchantEsc(L('Новый бонус +','New bonus +')+next+': '+newBonus)+'</div>';
   }
  }
  html+=buildEnchantNoticeHtml(item,chance,maxed,next);
  const scrollId=activeScrollId||getEnchantScrollId(item);
  if(scrollId)html+=buildEnchantScrollRowHtml(scrollId);
 }
 html+='</div>';
 html+='<div class="enchant-modal-foot">';
 if(item){
  const lvl=getEnchantLevel(item);
  const next=Math.min(ENCHANT_MAX,lvl+1);
  const maxed=lvl>=ENCHANT_MAX;
  const scrollId=activeScrollId||getEnchantScrollId(item);
  const stock=scrollId?getEnchantScrollStock(scrollId):0;
  const can=!maxed&&stock>0&&getEnchantChance(item)>0;
  const label=maxed?(L('Заточить','Enchant')+' (+'+ENCHANT_MAX+')'):(L('Заточить','Enchant')+' (+'+lvl+' -> +'+next+')');
  html+='<button type="button" class="enchant-action-btn" data-enchant-action="enchant"'+(can?'':' disabled')+'>'+enchantEsc(label)+'</button>';
 }else{
  html+='<button type="button" class="enchant-action-btn" disabled>'+enchantEsc(L('Заточить','Enchant'))+'</button>';
 }
 html+='</div>';
 html+='</div>';
 return html;
}
function bindEnchantModalEvents(body){
 if(!body)return;
 body.querySelectorAll('[data-enchant-action="close"]').forEach(btn=>{
  btn.addEventListener('click',function(ev){
   ev.preventDefault();
   enchantModalFeedback=null;
   closeModal();
  });
 });
 body.querySelectorAll('[data-enchant-key]').forEach(btn=>{
  btn.addEventListener('click',function(ev){
   ev.preventDefault();
   const key=btn.getAttribute('data-enchant-key');
   if(!key)return;
   enchantSelected=key;
   enchantModalFeedback=null;
   refreshEnchantModal();
  });
 });
 const act=body.querySelector('[data-enchant-action="enchant"]');
 if(act)act.addEventListener('click',function(ev){
  ev.preventDefault();
  if(act.disabled)return;
  performEnchantModalAction();
 });
}
function refreshEnchantModal(){
 const body=document.getElementById('modal-body');
 const backdrop=document.getElementById('modal-backdrop');
 if(!body||!backdrop||backdrop.style.display==='none')return;
 body.innerHTML=buildEnchantModalHtml();
 if(typeof applyI18n==='function')applyI18n(body);
 bindEnchantModalEvents(body);
}
function showEnchantModalWindow(){
 showModal('',buildEnchantModalHtml(),[],{className:'enchant-modal-window',backdropClass:'enchant-modal-backdrop'});
 const body=document.getElementById('modal-body');
 if(!body)return;
 if(typeof applyI18n==='function')applyI18n(body);
 bindEnchantModalEvents(body);
}
function openEnchantModalForItem(item){
 if(!item)return;
 const key=item.uid||item.id;
 enchantSelected=key;
 enchantModalFromScroll=false;
 enchantModalScrollId=getEnchantScrollId(item);
 enchantModalFeedback=null;
 showEnchantModalWindow();
}
function openEnchantModalForScroll(scrollId){
 const matches=getEnchantItemsForScroll(scrollId);
 enchantModalFromScroll=true;
 enchantModalScrollId=scrollId;
 enchantSelected=matches.length?matches[0].key:null;
 enchantModalFeedback=null;
 showEnchantModalWindow();
}
/* Совместимость со старым кэшем: прежний код вызывал renderEnchantTab() вместо модалки. */
function renderEnchantTab(){
 const entry=enchantSelected!=null?getEnchantEntryByKey(enchantSelected):null;
 if(!entry)return false;
 openEnchantModalForItem(entry.item);
 return true;
}
function performEnchantModalAction(){
 const entry=enchantSelected!=null?getEnchantEntryByKey(enchantSelected):null;
 if(!entry){
  enchantModalFeedback={type:'failure',text:L('Выберите предмет для заточки','Select an item to enchant')};
  refreshEnchantModal();
  return {ok:false,reason:'none'};
 }
 const item=entry.item;
 const key=entry.key;
 const res=enchantItem(item);
 if(!res||!res.ok){
  const reason=res&&res.reason;
  let msg=L('Заточка невозможна','Enchantment unavailable');
  if(reason==='no_scroll'){
   const scrollId=getEnchantScrollId(item);
   const sd=scrollId?getStackDef(scrollId):null;
   msg=L('Нужен свиток заточки','Enchant scroll required')+(sd?': '+L(sd.name,sd.nameEn):'');
  }else if(reason==='maxed')msg=L('Достигнут максимум +10.','Maximum +10 reached.');
  else if(reason==='invalid')msg=L('Этот предмет нельзя заточить','This item cannot be enchanted');
  enchantModalFeedback={type:'failure',text:msg};
  refreshEnchantModal();
  return res;
 }
 if(res.destroyed){
  let txt=L('Неудача! Предмет разрушен','Failure! Item destroyed');
  const cd=res.crystalId?getStackDef(res.crystalId):null;
  if(cd&&res.crystalQty>0)txt+=' -> '+L(cd.name,cd.nameEn)+' ×'+res.crystalQty;
  enchantModalFeedback={type:'destroyed',text:txt};
  enchantSelected=null;
  if(enchantModalFromScroll){
   const matches=getEnchantItemsForScroll(enchantModalScrollId);
   if(matches.length)enchantSelected=matches[0].key;
  }
 }else if(res.success){
  enchantModalFeedback={type:'success',text:L('Успех! Заточка +','Success! Enchant +')+res.lvlAfter};
  if(enchantModalFromScroll&&getEnchantEntryByKey(key))enchantSelected=key;
 }else{
  enchantModalFeedback={type:'failure',text:L('Неудача: свиток сгорел, предмет сохранён (+','Failure: scroll burned, item kept (+')+res.lvlBefore+')'};
  enchantSelected=key;
 }
 refreshEnchantModal();
 return res;
}
function renderCharacter(){
const fpEl=document.getElementById('free-points');
if(fpEl)fpEl.textContent=tempFree;
renderStatsRows();
const saveBtn=document.getElementById('btn-save-stats');
if(saveBtn){
const hasUnsaved=STAT_KEYS.some(k=>tempStats[k]!==state.baseStats[k]);
saveBtn.disabled=!hasUnsaved;
}
const d=calcDerivedStats(tempStats,state.equipped);
const classNameEl=document.getElementById('stats-class-name');
if(classNameEl){const cd=getClassDef();classNameEl.textContent=tr(cd.title);}
const lvlEl=document.getElementById('stats-level');
if(lvlEl)lvlEl.textContent=state.level;
const xpEl=document.getElementById('stats-xp');
if(xpEl){
const need=xpNeeded(state.level);
xpEl.textContent=state.level>=MAX_LEVEL?L('МАКС','MAX'):(state.xp+' / '+need);
}
renderDerivedStatsList(d);
renderSkillsTab();
renderInventoryTab();
const goldFull=document.getElementById('char-gold-full');
if(goldFull)goldFull.innerHTML=COIN_ICON+' '+L('Золото','Gold')+': '+(typeof formatFullGold==='function'?formatFullGold(state.credits||0):String(state.credits||0));
}
