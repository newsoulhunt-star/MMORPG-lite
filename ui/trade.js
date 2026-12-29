/* ui/trade.js — торговля, крафт, шахта, арена и охота. */
/* ============ TRADE / CRAFT / MINE / ARENA / HUNT RENDERERS ============ */
function renderTrade(){
 const title=document.getElementById('trade-title');
 if(title)title.textContent='🏪 '+L('Торговый квартал','Trade Quarter');
 const wrap=document.getElementById('trade-vendors');
 if(!wrap)return;
 wrap.innerHTML='';
 Object.keys(SHOP_VENDORS).forEach(vid=>{
  const v=SHOP_VENDORS[vid];
  const card=document.createElement('div');
  card.className='compact-card';
  card.innerHTML='<div class="compact-card-head"><span class="compact-card-icon">'+v.icon+'</span><span class="compact-card-name">'+L(v.nameRu,v.nameEn)+'</span></div>'+
   '<div style="font-size:0.66rem;color:var(--muted);margin:2px 0 4px">'+L(v.descRu,v.descEn)+'</div>'+
   '<button class="btn" data-vendor="'+vid+'">'+L('Войти','Enter')+'</button>';
  card.querySelector('[data-vendor]').onclick=function(){openShopVendor(vid)};
  wrap.appendChild(card);
 });
}
function renderDrillChipRow(el,options,active,dataAttr,onPick){
 if(!el)return;
 el.innerHTML='';
 el.style.display=options.length?'':'none';
 options.forEach(opt=>{
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='filter-chip'+(opt.grade?' grade-chip grade-'+String(opt.value).toLowerCase():'')+(active===opt.value?' active':'');
  btn.setAttribute(dataAttr,opt.value);
  btn.textContent=opt.label;
  btn.onclick=function(){onPick(opt.value)};
  el.appendChild(btn);
 });
}
function tradeDrillArmorType(entry){
 const item=getTradeSortItem(entry);
 const t=typeof getArmorType==='function'?getArmorType(item):null;
 return t||'light';
}
function tradeDrillArmorTypeLabel(t){
 if(t==='heavy')return L('Тяжёлая','Heavy');
 if(t==='magic')return L('Роба','Robe');
 return L('Лёгкая','Light');
}
function tradeDrillTierLabel(tier){
 if(tier==='low')return L('Начальный набор','Low set');
 if(tier==='mid')return L('Средний набор','Mid set');
 if(tier==='top')return L('Высший набор','Top set');
 return L('Набор','Set');
}
function tradeDrillMysticGroup(item){
 const slot=item&&item.slot;
 if(slot==='gem')return {key:'special_gems',label:L('Особое снаряжение: камни','Special Equipment: gems')};
 if(slot==='talisman')return {key:'special_talismans',label:L('Особое снаряжение: талисманы','Special Equipment: talismans')};
 if(slot==='agathion')return {key:'special_agathions',label:L('Особое снаряжение: агатионы','Special Equipment: agathions')};
 if(slot==='brooch'||slot==='bracelet'||slot==='bracelet1'||slot==='bracelet2')return {key:'special_containers',label:L('Особое снаряжение: контейнеры','Special Equipment: containers')};
 if(slot==='pendant')return {key:'special_pendants',label:L('Особое снаряжение: подвески','Special Equipment: pendants')};
 return {key:'special_other',label:L('Особое снаряжение','Special Equipment')};
}
function tradeDrillGradeOrder(pool,filterFn){
 const order=['NG','D','C','B','A','S','SPECIAL'];
 const have=[];
 (Array.isArray(pool)?pool:[]).forEach(e=>{
  if(filterFn&&!filterFn(e))return;
  const g=getOfferGrade(e)||'none';
  if(have.indexOf(g)<0)have.push(g);
 });
 return order.filter(g=>have.indexOf(g)>=0).concat(have.filter(g=>order.indexOf(g)<0));
}
function tradeDrillGroupEntries(entries,cat,grade){
 const map={},order=[];
 entries.forEach(entry=>{
  const item=getTradeSortItem(entry)||{};
  let key,label;
  if(cat==='armor'){
   if(item.grade==='SPECIAL'){key='special_armor';label=L('Особое снаряжение','Special Equipment');}
   else if(item.setId&&typeof SETS!=='undefined'&&SETS[item.setId]){key=item.setId;label=tr(SETS[item.setId].name);}
   else {key='set_'+(item.setId||item.tier||(item.grade||'')+'_'+(item.slot||''));label=item.setId?item.setId:tradeDrillTierLabel(item.tier);}
  }else if(cat==='jewelry'){
   if(item.grade==='SPECIAL'){const mg=tradeDrillMysticGroup(item);key=mg.key;label=mg.label;}
   else if(item.setId&&typeof SETS!=='undefined'&&SETS[item.setId]){key=item.setId;label=tr(SETS[item.setId].name);}
   else {const js=getJewelrySetDef(item);key='jew_'+(item.grade||grade||'')+'_'+(item.tier||'');label=js?tr(js.name):tradeDrillTierLabel(item.tier);}
  }else{
   key='all';label='';
  }
  if(!map[key]){map[key]={key:key,label:label,entries:[]};order.push(key);}
  map[key].entries.push(entry);
 });
 return order.map(k=>map[k]);
}
function tradeDrillRender(pool,filters,ids,rerender,buildCell){
 const tabsEl=document.getElementById(ids.tabs);
 const subEl=document.getElementById(ids.subtype);
 const gradeEl=document.getElementById(ids.grade);
 const crumbsEl=document.getElementById(ids.crumbs);
 const grid=document.getElementById(ids.grid);
 if(grid)grid.innerHTML='';
 filters.armorType=filters.armorType||'all';
 if(!filters.subtype)filters.subtype='all';
 if(!filters.grade)filters.grade='all';
 const allEntries=Array.isArray(pool)?pool:[];
 const cats=TRADE_CATEGORY_ORDER.filter(c=>allEntries.some(e=>getTradeCategory(e)===c));
 if(allEntries.some(e=>getTradeCategory(e)==='other')&&cats.indexOf('other')<0)cats.push('other');
 if(filters.category!=='all'&&cats.indexOf(filters.category)<0)filters.category='all';
 const cat=filters.category;
 if(cat==='all'){filters.subtype='all';filters.armorType='all';filters.grade='all';}
 const catPool=cat==='all'?[]:allEntries.filter(e=>getTradeCategory(e)===cat);
 if(subEl)subEl.innerHTML='';
 if(gradeEl)gradeEl.innerHTML='';
 /* Категории (уровень 1): только непустые */
 renderDrillChipRow(tabsEl,cats.map(c=>({value:c,label:tradeCategoryLabel(c)})),cat,'data-filter-category',function(v){
  filters.category=v;filters.subtype='all';filters.armorType='all';filters.grade='all';rerender();
 });
 if(crumbsEl){
  if(cat==='all'){
   crumbsEl.innerHTML='';
   crumbsEl.style.display='none';
  }else{
   const parts=[tradeCategoryLabel(cat)];
   if(cat==='weapon'&&filters.subtype!=='all')parts.push(tradeSubtypeLabel('weapon',filters.subtype));
   if(cat==='armor'&&filters.armorType!=='all')parts.push(tradeDrillArmorTypeLabel(filters.armorType));
   if(cat==='jewelry'&&filters.subtype!=='all')parts.push(tradeSubtypeLabel('jewelry',filters.subtype));
   if(gradeEl&&filters.grade!=='all'&&(cat==='armor'||cat==='jewelry'))parts.push(filters.grade);
   crumbsEl.style.display='flex';
   crumbsEl.innerHTML='<button type="button" class="filter-chip drill-back" data-drill-back="1">← '+L('Назад','Back')+'</button><span class="drill-path">'+parts.map(x=>String(x).replace(/</g,'&lt;')).join(' → ')+'</span>';
   const back=crumbsEl.querySelector('[data-drill-back]');
   if(back)back.onclick=function(){
    if(cat==='armor'){
     if(filters.grade!=='all')filters.grade='all';
     else if(filters.armorType!=='all')filters.armorType='all';
     else filters.category='all';
    }else if(cat==='jewelry'){
     if(filters.grade!=='all')filters.grade='all';
     else if(filters.subtype!=='all')filters.subtype='all';
     else filters.category='all';
    }else if(cat==='weapon'){
     if(filters.subtype!=='all')filters.subtype='all';
     else filters.category='all';
    }else filters.category='all';
    rerender();
   };
  }
 }
 if(!grid)return;
 grid.classList.remove('drill-groups');
 if(cat==='all')return;
 const finish=function(entries,grouped){
  if(!entries.length)return;
  if(!grouped){
   entries.forEach(e=>grid.appendChild(buildCell(e)));
   return;
  }
  grid.classList.add('drill-groups');
  grouped.forEach(group=>{
   const wrap=document.createElement('div');
   wrap.className='drill-group';
   wrap.setAttribute('data-drill-group',group.key);
   const title=document.createElement('div');
   title.className='drill-group-title';
   title.textContent=group.label;
   const inner=document.createElement('div');
   inner.className='compact-grid';
   group.entries.forEach(e=>inner.appendChild(buildCell(e)));
   wrap.appendChild(title);wrap.appendChild(inner);grid.appendChild(wrap);
  });
 };
 if(cat==='consumables'||cat==='other'){
  finish(catPool.slice(),null);
  return;
 }
 if(cat==='weapon'){
  const subtypes=sortTradeSubtypes('weapon',Array.from(new Set(catPool.map(e=>getTradeSubtype(e)))));
  if(filters.subtype==='all'){
   if(subEl)renderDrillChipRow(subEl,subtypes.map(s=>({value:s,label:tradeSubtypeLabel('weapon',s)})),'all','data-filter-subtype',function(v){filters.subtype=v;filters.grade='all';rerender();});
   return;
  }
  if(subtypes.indexOf(filters.subtype)<0){filters.subtype='all';rerender();return;}
  if(subEl)renderDrillChipRow(subEl,subtypes.map(s=>({value:s,label:tradeSubtypeLabel('weapon',s)})),filters.subtype,'data-filter-subtype',function(v){filters.subtype=v;filters.grade='all';rerender();});
  const entries=catPool.filter(e=>getTradeSubtype(e)===filters.subtype);
  const grades=tradeDrillGradeOrder(entries);
  const groups=grades.map(g=>({key:g,label:g,entries:entries.filter(e=>(getOfferGrade(e)||'none')===g)})).filter(g=>g.entries.length);
  finish(entries,groups);
  return;
 }
 if(cat==='armor'){
  const types=[];
  catPool.forEach(e=>{const t=tradeDrillArmorType(e);if(types.indexOf(t)<0)types.push(t);});
  const typeOrder=['light','heavy','magic'];
  types.sort((a,b)=>{const ia=typeOrder.indexOf(a),ib=typeOrder.indexOf(b);return (ia<0?9:ia)-(ib<0?9:ib);});
  if(subEl)renderDrillChipRow(subEl,types.map(t=>({value:t,label:tradeDrillArmorTypeLabel(t)})),filters.armorType,'data-filter-armor-type',function(v){filters.armorType=v;filters.grade='all';rerender();});
  if(filters.armorType==='all')return;
  if(types.indexOf(filters.armorType)<0){filters.armorType='all';rerender();return;}
  const typeEntries=catPool.filter(e=>tradeDrillArmorType(e)===filters.armorType);
  const grades=tradeDrillGradeOrder(typeEntries);
  if(gradeEl)renderDrillChipRow(gradeEl,grades.map(g=>({value:g,label:g,grade:true})),filters.grade,'data-filter-grade',function(v){filters.grade=v;rerender();});
  if(filters.grade==='all')return;
  if(grades.indexOf(filters.grade)<0){filters.grade='all';rerender();return;}
  const gradeEntries=typeEntries.filter(e=>(getOfferGrade(e)||'none')===filters.grade);
  finish(gradeEntries,tradeDrillGroupEntries(gradeEntries,'armor',filters.grade));
  return;
 }
 if(cat==='jewelry'){
  const subtypes=sortTradeSubtypes('jewelry',Array.from(new Set(catPool.map(e=>getTradeSubtype(e)))));
  if(subEl)renderDrillChipRow(subEl,subtypes.map(s=>({value:s,label:tradeSubtypeLabel('jewelry',s)})),filters.subtype,'data-filter-subtype',function(v){filters.subtype=v;filters.grade='all';rerender();});
  if(filters.subtype==='all')return;
  if(subtypes.indexOf(filters.subtype)<0){filters.subtype='all';rerender();return;}
  const subEntries=catPool.filter(e=>getTradeSubtype(e)===filters.subtype);
  const grades=tradeDrillGradeOrder(subEntries);
  if(gradeEl)renderDrillChipRow(gradeEl,grades.map(g=>({value:g,label:g,grade:true})),filters.grade,'data-filter-grade',function(v){filters.grade=v;rerender();});
  if(filters.grade==='all')return;
  if(grades.indexOf(filters.grade)<0){filters.grade='all';rerender();return;}
  const gradeEntries=subEntries.filter(e=>(getOfferGrade(e)||'none')===filters.grade);
  finish(gradeEntries,tradeDrillGroupEntries(gradeEntries,'jewelry',filters.grade));
  return;
 }
}
/* Компактная цена в нижней плашке ячейки: 57600 → «57 600» */
function formatCellPrice(n){
 const v=Math.max(0,Math.round(Number(n)||0));
 return String(v).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
}
function renderShop(){
 const def=getShopVendorDef(shopVendor);
 const title=document.getElementById('shop-title');
 if(title)title.textContent=def.icon+' '+L(def.nameRu,def.nameEn);
 const back=document.getElementById('shop-back-btn');
 if(back)back.textContent='← '+L('Торговый квартал','Trade Quarter');
 const vIcon=document.getElementById('shop-vendor-icon');
 if(vIcon)vIcon.textContent=def.npcIcon;
 const vName=document.getElementById('shop-vendor-name');
 if(vName)vName.textContent=L(def.npcRu,def.npcEn);
 const viName=document.getElementById('shop-vendor-info-name');
 if(viName)viName.textContent=def.npcIcon+' '+L(def.npcRu,def.npcEn);
 const viDesc=document.getElementById('shop-vendor-info-desc');
 if(viDesc)viDesc.textContent=L(def.descRu,def.descEn);
 const pool=getVendorShopOffers(def.id);
 tradeDrillRender(pool,shopFilters,{tabs:'shop-tabs',subtype:'shop-subtypes',grade:'shop-grades',crumbs:'shop-crumbs',grid:'shop-grid'},renderShop,function(entry){
  const offer=entry;
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='compact-item'+(shopSelectedOffer===offer.id?' selected':'');
  btn.setAttribute('data-offer-id',offer.id);
  btn.setAttribute('data-item-type',getItemTradeType(offer));
  btn.setAttribute('data-category',getTradeCategory(offer));
  btn.setAttribute('data-subtype',getTradeSubtype(offer));
  btn.setAttribute('data-grade',getOfferGrade(offer)||'');
  btn.onclick=function(){shopSelectedOffer=offer.id;renderShop();if(typeof showItemModal==='function')showItemModal(null,{mode:'shop',offer:offer})};
  btn.title=offerDisplayName(offer);
  btn.setAttribute('aria-label',offerDisplayName(offer)+' — '+formatCellPrice(offer.price)+' '+L('золота','gold'));
  btn.innerHTML=iconWithGradeHtml(offer.icon||(offer.item&&offer.item.icon),getOfferGrade(offer),'ci-icon',{item:offer.item||offer})+'<span class="ci-bottom ci-price">'+COIN_ICON+'<span>'+formatCellPrice(offer.price)+'</span></span>';
  return btn;
 });
}
function renderMaterialsStrip(elId){
const el=document.getElementById(elId);
if(!el)return;
el.innerHTML='';
const matIds=Object.keys(MATERIALS);
if(matIds.length===0){
el.innerHTML='<span class="mat-empty">'+L('Материалов пока нет.','No materials yet.')+'</span>';
return;
}
matIds.forEach(matId=>{
const count=state.materials[matId]||0;
const mat=MATERIALS[matId];
const chip=document.createElement('div');
chip.className='mat-chip';
chip.title=tr(mat.desc);
chip.innerHTML='<span style="font-size:0.78rem">'+mat.icon+'</span><span>'+tr(mat.name)+'</span><span style="color:var(--accent);font-weight:bold">'+count+'</span>';
el.appendChild(chip);
});
}
function renderCraftQuarter(){
const title=document.getElementById('craft-title');
if(title)title.textContent='🛠 '+L('Ремесленный квартал','Craft Quarter');
const wrap=document.getElementById('craft-quarter-npcs');
if(!wrap)return;
wrap.innerHTML='';
Object.keys(CRAFT_NPCS).forEach(npcId=>{
const n=CRAFT_NPCS[npcId];
const card=document.createElement('div');
card.className='compact-card';
card.innerHTML='<div class="compact-card-head"><span class="compact-card-icon">'+n.icon+'</span><span class="compact-card-name">'+L(n.nameRu,n.nameEn)+'</span></div>'+
'<div style="font-size:0.66rem;color:var(--muted);margin:2px 0 4px">'+L(n.roleRu,n.roleEn)+'</div>'+
'<button class="btn" data-craft-npc="'+npcId+'">'+L('Войти','Enter')+'</button>';
card.querySelector('[data-craft-npc]').onclick=function(){openCraftNpc(npcId)};
wrap.appendChild(card);
});
}
function renderWorkshop(){
const n=getCraftNpcDef(craftNpc);
const title=document.getElementById('workshop-title');
if(title)title.textContent=n.icon+' '+L(n.nameRu,n.nameEn);
const back=document.getElementById('workshop-back-btn');
if(back)back.textContent='← '+L('Ремесленный квартал','Craft Quarter');
const vIcon=document.getElementById('workshop-vendor-icon');
if(vIcon)vIcon.textContent=n.npcIcon;
const vName=document.getElementById('workshop-vendor-name');
if(vName)vName.textContent=L(n.npcRu,n.npcEn);
const viName=document.getElementById('workshop-vendor-info-name');
if(viName)viName.textContent=n.npcIcon+' '+L(n.npcRu,n.npcEn);
const viDesc=document.getElementById('workshop-vendor-info-desc');
if(viDesc)viDesc.textContent=L(n.descRu,n.descEn);
renderMaterialsStrip('workshop-materials');
const recipes=sortRecipesByTypeAndGrade(typeof getCraftNpcRecipes==='function'?getCraftNpcRecipes(craftNpc):(Array.isArray(n.recipes)?n.recipes:[]));
const pool=recipes.map(recipe=>({recipe:recipe,item:getRecipeDisplayItem(recipe)}));
tradeDrillRender(pool,craftFilters,{tabs:'workshop-categories',subtype:'workshop-subtypes',grade:'workshop-grades',crumbs:'workshop-crumbs',grid:'workshop-recipe-grid'},renderWorkshop,function(entry){
const recipe=entry.recipe;
const item=entry.item;
const canCraft=canCraftRecipe(recipe);
const gold=getRecipeGold(recipe);
const btn=document.createElement('button');
btn.type='button';
btn.className='compact-item craft-cell'+(craftRecipeSelected===recipe.id?' selected':'')+(canCraft?' craft-ready':' craft-locked');
btn.setAttribute('data-recipe-id',recipe.id);
btn.setAttribute('data-item-type',getItemTradeType(item));
btn.setAttribute('data-category',getTradeCategory(entry));
btn.setAttribute('data-subtype',getTradeSubtype(entry));
btn.setAttribute('data-grade',item.grade||'');
btn.onclick=function(){craftRecipeSelected=recipe.id;renderWorkshop();if(typeof showItemModal==='function')showItemModal(null,{mode:'craft',recipe:recipe})};
btn.title=itemCellName(item)+' — '+(canCraft?L('доступно','available'):L('не хватает материалов или золота','missing materials or gold'));
btn.setAttribute('aria-label',btn.title);
btn.innerHTML=iconWithGradeHtml(item.icon,item.grade,'ci-icon',{item:item})+'<span class="ci-bottom ci-craft '+(canCraft?'is-ready':'is-locked')+'">'+COIN_ICON+'<span>'+formatCellPrice(gold)+'</span></span>';
return btn;
});
}
function renderMine(){
const info=document.getElementById('mine-skill-info');
const list=document.getElementById('mine-ore-list');
if(!info||!list)return;
const ms=state.miningSkill;
const need=miningXpNeeded(ms.level);
info.innerHTML=L('Навык «Добыча руды»: ','Skill “Mining”: ')+'<strong>'+L('ур. ','Lv. ')+ms.level+'</strong> • '+L('Опыт: ','XP: ')+'<strong>'+ms.xp+' / '+(ms.level>=10?L('МАКС','MAX'):need)+'</strong>';
list.innerHTML='';
if(!ORES.length){
const empty=document.createElement('div');
empty.className='forest-note';
empty.style.textAlign='center';
empty.style.padding='6px';
empty.textContent=L('Руды пока нет.','No ores yet.');
list.appendChild(empty);
}
const cooldown=Date.now()<miningCooldownUntil;
ORES.forEach(ore=>{
const canMine=ms.level>=ore.reqLevel&&!cooldown;
const card=document.createElement('div');
card.className='compact-card';
card.innerHTML=
'<div class="compact-card-head">'+
'<span class="compact-card-icon">'+ore.icon+'</span>'+
'<span class="compact-card-name">'+tr(ore.name)+'</span>'+
'</div>'+
'<button class="btn" '+(canMine?'':'disabled')+' onclick="mineOre(\''+ore.id+'\')">'+(ms.level<ore.reqLevel?L('Нужен ур. ','Requires Lv. ')+ore.reqLevel:(cooldown?L('Добыча...','Mining...'):L('⛏ Добыть','⛏ Dig')))+'</button>';
list.appendChild(card);
});
}

function renderArenaLobby(){
const botListEl=document.getElementById('bot-list');
if(!botListEl)return;
botListEl.innerHTML='';
ARENA_BOTS.forEach(bot=>{
const card=document.createElement('div');
card.className='compact-card';
card.innerHTML=
'<div class="compact-card-head">'+
'<span class="compact-card-icon">'+bot.avatar+'</span>'+
'<span class="compact-card-name">'+tr(bot.name)+'</span>'+
'<span class="compact-card-lvl">Lvl '+bot.level+'</span>'+
'</div>'+
'<button class="btn" onclick="startCombat(\''+bot.id+'\',\'arena\')">'+L('⚔ Напасть','⚔ Attack')+'</button>';
botListEl.appendChild(card);
});
}
function renderHuntGrounds(){
const title=document.getElementById('hunt-title');
if(title)title.textContent='🏹 '+L('Охотничьи угодья','Hunting Grounds');
const note=document.getElementById('hunt-note');
if(note)note.textContent=L('Выберите зону охоты: в карточках указаны диапазон уровней и состав зоны.','Choose a hunting zone: cards show the level range and zone roster.');
const wrap=document.getElementById('hunt-zone-list');
if(!wrap)return;
wrap.innerHTML='';
Object.keys(HUNT_ZONES).forEach(zid=>{
const z=HUNT_ZONES[zid];
const card=document.createElement('div');
const zoneMarker=getZoneQuestMarker(zid);
card.className='compact-card'+(zoneMarker?' has-quest-badge':'');
card.innerHTML='<div class="compact-card-head"><span class="compact-card-icon">'+z.icon+'</span><span class="compact-card-name">'+L(z.nameRu,z.nameEn)+'</span><span class="compact-card-lvl">Lvl '+z.minLevel+'–'+z.maxLevel+'</span></div>'+
'<div style="font-size:0.66rem;color:var(--muted);margin:2px 0 4px">'+L(z.descRu,z.descEn)+'</div>'+
'<button class="btn" data-hunt-zone="'+zid+'">'+L('Войти','Enter')+'</button>';
if(zoneMarker)card.innerHTML+=questMarkerHtml(zoneMarker,'compact-quest-badge');
card.querySelector('[data-hunt-zone]').onclick=function(){openHuntZone(zid)};
wrap.appendChild(card);
});
}
function renderForestLobby(){
const zone=getHuntZone(huntZone)||HUNT_ZONES.forest;
const titleEl=document.getElementById('forest-title');
if(titleEl)titleEl.textContent=zone.icon+' '+L(zone.nameRu,zone.nameEn);
const backEl=document.getElementById('forest-back-btn');
if(backEl)backEl.textContent='← '+L('Охотничьи угодья','Hunting Grounds');
renderZoneNpc(zone);
renderZoneQuests(zone);
const listEl=document.getElementById('forest-enemy-list');
if(!listEl)return;
listEl.innerHTML='';
const now=Date.now();
(zone.enemies||[]).forEach(enemy=>{
let cdSec=0;
if(enemy.isBoss&&state.bossCooldown&&state.bossCooldown[enemy.id]>now){
cdSec=Math.ceil((state.bossCooldown[enemy.id]-now)/1000);
}
const card=document.createElement('div');
card.className='compact-card'+(enemy.isBoss?' boss':'');
let btnHtml=cdSec>0
?'<button class="btn" disabled>⏳ '+cdSec+' '+L('с','s')+'</button>'
:'<button class="btn" onclick="startCombat(\''+enemy.id+'\',\''+zone.id+'\')">'+L('🏹 Охотиться','🏹 Hunt')+'</button>';
const mechHtml=enemy.isBoss&&enemy.mechanic?'<div class="compact-card-note">'+enemy.mechanic.icon+' '+tr(enemy.mechanic.name)+(enemy.mechanic.descRu?': '+L(enemy.mechanic.descRu,enemy.mechanic.descEn):L(': кликайте по кругам, чтобы блокировать и наносить урон',': tap the circles to block and deal damage'))+'</div>':'';
card.innerHTML=
(enemy.isBoss?'<div class="compact-card-boss-tag">'+(enemy.avatar||'👑')+' '+L('БОСС','BOSS')+'</div>':'')+
'<div class="compact-card-head">'+
'<span class="compact-card-icon">'+enemy.avatar+'</span>'+
'<span class="compact-card-name">'+tr(enemy.name)+'</span>'+
'<span class="compact-card-lvl">Lvl '+enemy.level+'</span>'+
'</div>'+
mechHtml+
btnHtml;
listEl.appendChild(card);
});
const noteEl=document.getElementById('forest-note');
if(noteEl)noteEl.textContent=L(zone.descRu,zone.descEn);
}

