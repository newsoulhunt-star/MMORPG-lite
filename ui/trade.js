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
function renderTradeFilterChips(el,options,active,dataAttr,onPick){
 if(!el)return;
 el.innerHTML='';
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
function renderTradeFilterBar(ids,pool,filters,onChange){
 const wrap=document.getElementById(ids.wrap);
 if(wrap)wrap.style.display=pool.length?'':'none';
 if(!pool.length){
  [ids.category,ids.subtype,ids.grade].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML='';});
  return;
 }
 const opts=normalizeTradeFilters(filters,pool);
 const catEl=document.getElementById(ids.category);
 renderTradeFilterChips(catEl,[{value:'all',label:tradeCategoryLabel('all')}].concat(opts.categories.map(c=>({value:c,label:tradeCategoryLabel(c)}))),filters.category,'data-filter-category',function(v){
  filters.category=v;filters.subtype='all';onChange();
 });
 const subEl=document.getElementById(ids.subtype);
 if(subEl){
  const subtypeCat=opts.subtypeCategory;
  const show=!!subtypeCat&&opts.subtypes.length>0;
  subEl.style.display=show?'':'none';
  renderTradeFilterChips(subEl,show?[{value:'all',label:tradeSubtypeLabel(subtypeCat,'all')}].concat(opts.subtypes.map(s=>({value:s,label:tradeSubtypeLabel(subtypeCat,s)}))):[],filters.subtype,'data-filter-subtype',function(v){
   filters.subtype=v;onChange();
  });
 }
 const gradeEl=document.getElementById(ids.grade);
 if(gradeEl){
  const gradeOpts=[{value:'all',label:L('Все','All')}].concat(opts.grades.map(g=>({value:g,label:g,grade:true})));
  renderTradeFilterChips(gradeEl,gradeOpts,filters.grade,'data-filter-grade',function(v){
   filters.grade=v;onChange();
  });
 }
}
/* Компактная цена в нижней плашке ячейки: 57600 → «57 600» */
function formatCellPrice(n){
 const v=Math.max(0,Math.round(Number(n)||0));
 return String(v).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
}
function renderShop(){
 const def=getShopVendorDef(shopVendor);
 if(!def.tabs.some(t=>t.id===shopTab)&&def.tabs.length)shopTab=def.tabs[0].id;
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
 renderTradeFilterBar({wrap:'shop-filters',category:'shop-tabs',subtype:'shop-subtypes',grade:'shop-grades'},pool,shopFilters,renderShop);
 const grid=document.getElementById('shop-grid');
 if(!grid)return;
 grid.innerHTML='';
 filterTradeEntries(pool,shopFilters).forEach(offer=>{
  const btn=document.createElement('button');
  btn.className='compact-item'+(shopSelectedOffer===offer.id?' selected':'');
  btn.setAttribute('data-offer-id',offer.id);
  btn.setAttribute('data-item-type',getItemTradeType(offer));
  btn.setAttribute('data-category',getTradeCategory(offer));
  btn.setAttribute('data-subtype',getTradeSubtype(offer));
  btn.setAttribute('data-grade',getOfferGrade(offer)||'');
  btn.onclick=function(){shopSelectedOffer=offer.id;renderShop();if(typeof showItemModal==='function')showItemModal(null,{mode:'shop',offer:offer})};
  btn.title=offerDisplayName(offer);
  btn.setAttribute('aria-label',offerDisplayName(offer)+' — '+formatCellPrice(offer.price)+' '+L('золота','gold'));
  btn.innerHTML=iconWithGradeHtml(offer.icon,getOfferGrade(offer),'ci-icon')+'<span class="ci-bottom ci-price">'+COIN_ICON+'<span>'+formatCellPrice(offer.price)+'</span></span>';
  grid.appendChild(btn);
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
renderTradeFilterBar({wrap:'workshop-filters',category:'workshop-categories',subtype:'workshop-subtypes',grade:'workshop-grades'},pool,craftFilters,renderWorkshop);
const grid=document.getElementById('workshop-recipe-grid');
if(!grid)return;
grid.innerHTML='';
filterTradeEntries(pool,craftFilters).forEach(entry=>{
const recipe=entry.recipe;
const item=entry.item;
const canCraft=canCraftRecipe(recipe);
const gold=getRecipeGold(recipe);
const btn=document.createElement('button');
btn.className='compact-item craft-cell'+(craftRecipeSelected===recipe.id?' selected':'')+(canCraft?' craft-ready':' craft-locked');
btn.setAttribute('data-recipe-id',recipe.id);
btn.setAttribute('data-item-type',getItemTradeType(item));
btn.setAttribute('data-category',getTradeCategory(entry));
btn.setAttribute('data-subtype',getTradeSubtype(entry));
btn.setAttribute('data-grade',item.grade||'');
btn.onclick=function(){craftRecipeSelected=recipe.id;renderWorkshop();if(typeof showItemModal==='function')showItemModal(null,{mode:'craft',recipe:recipe})};
btn.title=itemCellName(item)+' — '+(canCraft?L('доступно','available'):L('не хватает материалов или золота','missing materials or gold'));
btn.setAttribute('aria-label',btn.title);
btn.innerHTML=iconWithGradeHtml(item.icon,item.grade,'ci-icon')+'<span class="ci-bottom ci-craft '+(canCraft?'is-ready':'is-locked')+'">'+COIN_ICON+'<span>'+formatCellPrice(gold)+'</span></span>';
grid.appendChild(btn);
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
if(noteEl)noteEl.textContent=L(zone.descRu,zone.descEn)+' '+L('Редкий элитный противник (3%): усиленные статы, двойное золото и опыт ×1.5. Штраф фарма ниже уровня: разница 3–5 — ×0.5 опыт/лут, 6+ — 0.','Rare elite enemy (3%): boosted stats, double gold and ×1.5 XP. Low-level farming penalty: 3–5 difference — ×0.5 XP/loot, 6+ — none.');
}

