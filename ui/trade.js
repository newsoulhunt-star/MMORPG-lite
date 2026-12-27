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
 const tabsEl=document.getElementById('shop-tabs');
 if(tabsEl){
  tabsEl.innerHTML='';
  def.tabs.forEach(t=>{
   const btn=document.createElement('button');
   btn.className='inv-subtab'+(shopTab===t.id?' active':'');
   btn.textContent=L(t.ru,t.en);
   btn.onclick=function(){switchShopTab(t.id)};
   tabsEl.appendChild(btn);
  });
 }
 const grid=document.getElementById('shop-grid');
 if(!grid)return;
 grid.innerHTML='';
 getShopOffers(def.id,shopTab).forEach(offer=>{
  const btn=document.createElement('button');
  btn.className='compact-item'+(shopSelectedOffer===offer.id?' selected':'');
  btn.setAttribute('data-offer-id',offer.id);
  btn.setAttribute('data-item-type',getItemTradeType(offer));
  btn.setAttribute('data-grade',getOfferGrade(offer)||'');
  btn.onclick=function(){shopSelectedOffer=offer.id;renderShop();if(typeof showItemModal==='function')showItemModal(null,{mode:'shop',offer:offer})};
  btn.innerHTML=iconWithGradeHtml(offer.icon,getOfferGrade(offer),'ci-icon')+'<span class="ci-name">'+offerDisplayName(offer)+'</span><span class="ci-price">'+offer.price+' '+L('золота','gold')+'</span>';
  grid.appendChild(btn);
 });
 const detail=document.getElementById('shop-detail');
 if(!detail)return;
 const found=typeof findShopOfferById==='function'?findShopOfferById(shopSelectedOffer):SHOP_ITEMS.find(o=>o.id===shopSelectedOffer);
 const offer=found&&getShopOfferVendor(found)===def.id&&getShopOfferTab(found)===shopTab?found:null;
 if(!offer){detail.className='inv-action-panel empty';detail.innerHTML=L('Нажмите на товар.','Tap a product.');return}
 const canBuy=state.credits>=offer.price;
 detail.className='inv-action-panel';
 detail.innerHTML='<div class="item-detail-head">'+iconWithGradeHtml(offer.icon,getOfferGrade(offer),'item-detail-icon')+'<span class="item-detail-title">'+offerDisplayName(offer)+'</span></div>'+
 (offer.type==='item'&&offer.item?itemDescHtml(offer.item):'<div>'+tr(offer.desc||'')+'</div>')+
 '<div>'+L('Цена','Price')+': <strong style="color:var(--accent)">'+offer.price+' '+L('золота','gold')+'</strong></div>'+
 '<div class="inv-action-buttons"><button class="btn" '+(canBuy?'':'disabled')+' onclick="buyShopItem(\''+offer.id+'\')">'+L('Купить','Buy')+'</button></div>';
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
const grid=document.getElementById('workshop-recipe-grid');
if(!grid)return;
grid.innerHTML='';
const recipes=sortRecipesByTypeAndGrade(Array.isArray(n.recipes)?n.recipes:[]);
recipes.forEach(recipe=>{
const item=getRecipeDisplayItem(recipe);
const canCraft=canCraftRecipe(recipe);
const btn=document.createElement('button');
btn.className='compact-item'+(craftRecipeSelected===recipe.id?' selected':'');
btn.setAttribute('data-recipe-id',recipe.id);
btn.setAttribute('data-item-type',getItemTradeType(item));
btn.setAttribute('data-grade',item.grade||'');
btn.onclick=function(){craftRecipeSelected=recipe.id;renderWorkshop();if(typeof showItemModal==='function')showItemModal(null,{mode:'craft',recipe:recipe})};
btn.innerHTML=iconWithGradeHtml(item.icon,item.grade,'ci-icon')+'<span class="ci-name">'+itemDisplayName(item)+'</span>'+(canCraft?'<span class="ci-badge">✓</span>':'');
grid.appendChild(btn);
});
const detail=document.getElementById('workshop-detail');
if(!detail)return;
const r=recipes.find(x=>x.id===craftRecipeSelected);
if(!r){
detail.className='inv-action-panel empty';
detail.innerHTML=recipes.length?L('Нажмите на рецепт.','Tap a recipe.'):'<div>'+L('Рецептов пока нет.','No recipes yet.')+'</div><div style="color:var(--muted);font-size:0.68rem;margin-top:4px">'+L('Ассортимент будет пополняться.','The assortment will be expanded.')+'</div>';
return;
}
const cost=Object.keys(r.cost||{});
const canCraft=canCraftRecipe(r);
const costHtml=cost.map(matId=>{
const need=r.cost[matId];const have=state.materials[matId]||0;const mat=MATERIALS[matId];
const cls=have>=need?'have-enough':'not-enough';
const icon=mat?mat.icon:'❔';
const name=mat?tr(mat.name):matId;
return '<span class="recipe-cost-item '+cls+'">'+icon+' '+name+': '+have+'/'+need+'</span>';
}).join('');
let sourceHtml='';
if(r.sourceItemId){
const src=NG_CATALOG[r.sourceItemId];const have=countRecipeSource(r);
sourceHtml='<span class="recipe-cost-item '+(have>=1?'have-enough':'not-enough')+'">'+(src?iconWithGradeHtml(src.icon,getItemGrade(src),'recipe-cost-icon')+' '+itemDisplayName(src):r.sourceItemId)+': '+have+'/1</span>';
}
const goldCost=getRecipeGold(r);
const goldHtml=goldCost?'<span class="recipe-cost-item '+((state.credits||0)>=goldCost?'have-enough':'not-enough')+'">'+COIN_ICON+' '+L('Золото','Gold')+': '+(state.credits||0)+'/'+goldCost+'</span>':'';
const resultItem=typeof r.result==='string'?NG_CATALOG[r.result]:r.result;
const displayItem=getRecipeDisplayItem(r);
detail.className='inv-action-panel';
detail.innerHTML='<div class="item-detail-head">'+iconWithGradeHtml(displayItem.icon,displayItem.grade,'item-detail-icon')+'<span class="item-detail-title">'+itemDisplayName(displayItem)+'</span></div>'+
'<div>'+tr(r.desc)+'</div>'+
'<div style="color:var(--accent)">'+itemDescHtml(resultItem)+'</div>'+
'<div style="display:flex;gap:3px;flex-wrap:wrap;font-size:0.66rem">'+sourceHtml+costHtml+goldHtml+'</div>'+
'<div class="inv-action-buttons"><button class="btn" '+(canCraft?'':'disabled')+' onclick="craftRecipe(\''+r.id+'\')">'+L('Создать','Craft')+'</button></div>';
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

