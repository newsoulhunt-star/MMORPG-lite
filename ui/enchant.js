/* ui/enchant.js — вкладка заточки и renderCharacter. */
/* ============ ЗАТОЧКА: ВКЛАДКА ПЕРСОНАЖА ============ */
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
function renderEnchantTab(){
 const listEl=document.getElementById('enchant-list');
 const detail=document.getElementById('enchant-detail');
 if(!listEl||!detail)return;
 const list=getEnchantEquipmentList();
 if(enchantSelected!=null&&!list.some(e=>e.key===enchantSelected))enchantSelected=null;
 listEl.innerHTML='';
 if(!list.length){
  listEl.innerHTML='<div class="enchant-empty">'+L('Нет экипировки для заточки.','No equipment to enchant.')+'</div>';
 }
 list.forEach(entry=>{
  const item=entry.item,lvl=getEnchantLevel(item);
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='enchant-item'+(enchantSelected===entry.key?' selected':'');
  btn.setAttribute('data-enchant-key',entry.key);
  btn.onclick=function(){enchantSelected=entry.key;renderEnchantTab()};
  btn.innerHTML=itemIconHtml(item,'enchant-icon')+
   '<span class="enchant-item-name">'+itemDisplayName(item)+'</span>'+
   '<span class="enchant-item-lvl">+' + lvl + '</span>' +
   (entry.equippedSlot?'<span class="enchant-item-eq">'+L('надето','equipped')+'</span>':'');
  listEl.appendChild(btn);
 });
 if(!enchantSelected){
  detail.className='inv-action-panel empty';
  detail.textContent=list.length?L('Выберите предмет для заточки.','Select an item to enchant.'):L('Экипировка появится здесь, когда вы её получите.','Equipment will appear here once you obtain some.');
  return;
 }
 const entry=list.find(e=>e.key===enchantSelected);
 if(!entry){detail.className='inv-action-panel empty';detail.textContent=L('Выберите предмет для заточки.','Select an item to enchant.');return}
 const item=entry.item;
 const lvl=getEnchantLevel(item);
 const maxed=lvl>=ENCHANT_MAX;
 const next=Math.min(ENCHANT_MAX,lvl+1);
 const lang=itemLang();
 let html='<div class="item-detail-head">'+itemIconHtml(item,'item-detail-icon')+'<span class="item-detail-title">'+itemDisplayName(item)+'</span></div>';
 html+='<div class="enchant-level-row">'+L('Заточка: ','Enchant: ')+'<strong class="enchant-lvl">+'+lvl+'</strong> / +'+ENCHANT_MAX+(maxed?'':' <span class="enchant-arrow">→</span> <strong class="enchant-next">+'+next+'</strong>')+'</div>';
 if(entry.equippedSlot)html+='<div class="enchant-equipped">'+L('Надето: ','Equipped: ')+tr(SLOT_NAMES[entry.equippedSlot]||entry.equippedSlot)+'</div>';
 if(!maxed){
  const chance=getEnchantChance(item);
  const grade=getItemGrade(item);
  const risky=isEnchantRiskyGrade(grade);
  const safe=isEnchantSafeGrade(grade);
  html+='<div class="enchant-chance-row">'+L('Шанс успеха: ','Success chance: ')+'<strong class="enchant-chance'+(risky?' risky':'')+'">'+chance+'%</strong></div>';
  const scrollId=getEnchantScrollId(item);
  const sd=scrollId?getStackDef(scrollId):null;
  const have=scrollId?getEnchantScrollCount(item):0;
  html+='<div class="enchant-scroll-row">'+L('Нужен свиток: ','Required scroll: ')+
   '<span class="enchant-scroll-name">'+(sd?((sd.icon||'')+' '+L(sd.name,sd.nameEn)):String(scrollId||'—'))+'</span> '+
   '<span class="enchant-have'+(have>0?' ok':' lack')+'">('+L('в наличии','in stock')+': '+have+')</span></div>';
  const curGain=getEnchantFlatStats(item);
  const nextGain=getEnchantStatGainAt(item,next);
  const gain={};
  Object.keys(nextGain).forEach(k=>{const v=(nextGain[k]||0)-(curGain[k]||0);if(v){gain[k]=Math.round(v*100)/100}});
  const gainLines=itemBonusLines(gain,lang);
  if(gainLines.length)html+='<div class="enchant-preview"><strong>'+L('Прирост +','Gain +')+next+':</strong> '+gainLines.join(', ')+'</div>';
  const tier=getEnchantBonusTier(item);
  const tierBonus=tier&&tier[next];
  if(tierBonus){
   const tierText=itemBonusLines(tierBonus,lang).join(', ');
   if(tierText)html+='<div class="enchant-preview enchant-tier-preview"><strong>'+L('Пороговый бонус +','Threshold bonus +')+next+':</strong> '+tierText+'</div>';
  }
  if(safe){
   html+='<div class="enchant-notice enchant-safe">✓ '+L('Безопасная заточка: при неудаче сгорит только свиток, предмет и текущий уровень сохранятся.','Safe enchant: on failure only the scroll burns; the item and its current level are kept.')+'</div>';
  }else if(risky){
   if(chance>=100){
    html+='<div class="enchant-notice enchant-safe">✓ '+L('Гарантированная попытка: успех 100%, предмет не может сломаться.','Guaranteed attempt: 100% success, the item cannot break.')+'</div>';
   }else if(willEnchantDestroy(item)){
    const crystalId=getEnchantCrystalId(grade);
    const cd=crystalId?getStackDef(crystalId):null;
    const qty=getEnchantDestroyCrystalQty(item);
    html+='<div class="enchant-notice enchant-danger">⚠ '+L('Опасная заточка: при неудаче предмет разрушится','Risky enchant: on failure the item will be destroyed')+(cd?' → '+L(cd.name,cd.nameEn)+' ×'+qty:'')+'.</div>';
   }else{
    html+='<div class="enchant-notice enchant-warn">⚠ '+L('Первые +3 гарантированы. С +4 неудачная попытка разрушает предмет.','First +3 are guaranteed. From +4 a failed attempt destroys the item.')+'</div>';
   }
  }
  const can=have>0&&chance>0;
  html+='<div class="inv-action-buttons"><button class="btn" '+(can?'':'disabled')+' onclick="enchantSelectedItem()">'+L('Заточить','Enchant')+' (+'+lvl+' → +'+next+')</button></div>';
 }else{
  html+='<div class="enchant-notice enchant-safe">✦ '+L('Достигнут максимум +10.','Maximum +10 reached.')+'</div>';
 }
 html+='<div class="enchant-desc">'+itemDescHtml(item)+'</div>';
 detail.className='inv-action-panel';
 detail.innerHTML=html;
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
renderEnchantTab();
}
