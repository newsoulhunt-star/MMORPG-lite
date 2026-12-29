/* ui/codex.js — справочник (кодекс): предметы, монстры и классы. */
let codexTab='items';
let codexFilters={category:'all',subtype:'all',armorType:'all',grade:'all'};
let codexSearch={items:'',mobs:'',classes:''};
let codexCatalogCache=null;
let codexCatalogMap=null;

function resetCodexUi(){
 codexTab='items';
 codexFilters={category:'all',subtype:'all',armorType:'all',grade:'all'};
 codexSearch={items:'',mobs:'',classes:''};
}

function codexEsc(v){
 return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function codexNum(v){
 const n=Number(v);
 if(!isFinite(n))return '0';
 return String(Math.round(n*100)/100);
}

function formatCodexChance(chance,guaranteed){
 if(guaranteed||Number(chance)>=1)return '100%';
 const pct=(Number(chance)||0)*100;
 if(pct>=1)return (Math.round(pct*10)/10)+'%';
 if(pct>=0.01)return (Math.round(pct*100)/100)+'%';
 return (Math.round(pct*10000)/10000)+'%';
}

function formatCodexQty(min,max){
 const a=Math.max(1,Math.floor(Number(min)||1));
 const b=Math.max(a,Math.floor(Number(max)||a));
 return a===b?'×'+a:'×'+a+'–'+b;
}

function getCodexItemCategory(entry){
 const item=entry.item||{};
 if(item.slot==='scroll')return 'scroll';
 if(item.slot==='crystal')return 'crystal';
 if(item.slot==='consumable')return 'consumable';
 if(item.slot==='material'||entry.kind==='material')return 'material';
 const c=typeof getTradeCategory==='function'?getTradeCategory(item):'other';
 if(c==='weapon'||c==='armor'||c==='jewelry')return c;
 return 'material';
}

function getCodexCatalog(){
 if(codexCatalogCache)return codexCatalogCache;
 const list=[];
 const map={};
 const push=(item,kind)=>{
  if(!item||!item.id)return null;
  const id=String(item.id);
  if(map[id])return map[id];
  const entry={id:id,item:item,kind:kind};
  list.push(entry);map[id]=entry;return entry;
 };
 if(typeof NG_ITEMS!=='undefined')NG_ITEMS.forEach(it=>push(it,'ng'));
 if(typeof MYSTIC_ITEMS!=='undefined')MYSTIC_ITEMS.forEach(it=>push(it,'mystic'));
 if(typeof MATERIALS!=='undefined')Object.keys(MATERIALS).forEach(id=>{
  const m=MATERIALS[id];
  if(!m)return;
  const copy=Object.assign({},m,{id:m.id||id,slot:'material'});
  push(copy,'material');
 });
 if(typeof ENCHANT_SCROLLS!=='undefined')Object.keys(ENCHANT_SCROLLS).forEach(id=>push(ENCHANT_SCROLLS[id],'scroll'));
 if(typeof ENCHANT_CRYSTALS!=='undefined')Object.keys(ENCHANT_CRYSTALS).forEach(id=>push(ENCHANT_CRYSTALS[id],'crystal'));
 if(typeof SHOP_ITEMS!=='undefined'&&SHOP_ITEMS[0]&&SHOP_ITEMS[0].item)push(SHOP_ITEMS[0].item,'consumable');
 if(typeof STARTER_ITEMS!=='undefined')STARTER_ITEMS.forEach(it=>push(it,'starter'));
 list.forEach(e=>{
  e.grade=typeof getItemGrade==='function'?getItemGrade(e.item):null;
  e.category=getCodexItemCategory(e);
 });
 codexCatalogCache=list;
 codexCatalogMap=map;
 return list;
}

function getCodexEntry(id){
 if(!codexCatalogMap)getCodexCatalog();
 return (id!=null&&codexCatalogMap[String(id)])||null;
}

function codexItemDisplayName(id){
 const e=getCodexEntry(id);
 if(!e)return String(id==null?'':id);
 if(typeof itemCardLocalizedName==='function')return itemCardLocalizedName(e.item,e.grade);
 return e.item.name||e.item.nameEn||e.id;
}

function codexCategoryLabel(cat){
 const map={all:['Все','All'],weapon:['Оружие','Weapon'],armor:['Броня','Armor'],jewelry:['Аксессуары','Accessories'],scroll:['Свитки','Scrolls'],crystal:['Кристаллы','Crystals'],consumable:['Расходники','Consumables'],material:['Материалы','Materials']};
 const p=map[cat]||[String(cat),String(cat)];
 return L(p[0],p[1]);
}

function codexGradeLabel(grade){
 if(grade==='all')return L('Все','All');
 if(grade==='none')return L('Без грейда','No grade');
 return String(grade);
}

function getCodexGrades(){
 const order=['NG','D','C','B','A','S','MYSTIC'];
 const have={};
 getCodexCatalog().forEach(e=>{if(e.grade)have[e.grade]=true});
 const out=['all'];
 order.forEach(g=>{if(have[g])out.push(g)});
 out.push('none');
 return out;
}

function codexMatchesQuery(parts,q){
 if(!q)return true;
 const hay=parts.filter(x=>x!=null&&x!=='').map(x=>String(x)).join(' ').toLowerCase();
 return hay.indexOf(q)>=0;
}

function codexLocalizedMatch(parts,q){
 if(!q)return true;
 const hay=parts.filter(x=>x!=null&&x!=='').map(x=>typeof tr==='function'?tr(String(x)):String(x)).join(' ').toLowerCase();
 return hay.indexOf(q)>=0;
}

const CODEX_TOP_CATEGORY_ORDER=['weapon','armor','jewelry','consumables','other'];
const CODEX_GRADE_ORDER=['NG','D','C','B','A','S','MYSTIC'];
function getCodexTopCategory(entry){
 const c=entry&&entry.category;
 if(c==='weapon'||c==='armor'||c==='jewelry')return c;
 if(c==='scroll'||c==='crystal'||c==='consumable')return 'consumables';
 return 'other';
}
function codexTopCategoryLabel(cat){
 const map={weapon:['Оружие','Weapon'],armor:['Броня','Armor'],jewelry:['Аксессуары','Accessories'],consumables:['Расходники','Consumables'],other:['Прочее','Other']};
 const p=map[cat]||[String(cat),String(cat)];
 return L(p[0],p[1]);
}
function codexArmorTypeOf(entry){
 const item=(entry&&entry.item)||{};
 const t=typeof getArmorType==='function'?getArmorType(item):null;
 if(t==='heavy')return 'heavy';
 if(t==='magic'||t==='robe'||t==='cloth')return 'magic';
 return 'light';
}
function codexArmorTypeLabel(t){
 if(t==='heavy')return L('Тяжёлая','Heavy');
 if(t==='magic')return L('Роба','Robe');
 return L('Лёгкая','Light');
}
function codexSubtypeOf(entry,top){
 const item=(entry&&entry.item)||{};
 if(top==='weapon')return typeof getTradeSubtype==='function'?getTradeSubtype(item):(item.weaponType||'weapon');
 if(top==='jewelry')return typeof getTradeSubtype==='function'?getTradeSubtype(item):(item.slot||'jewelry');
 return 'all';
}
function codexSubtypeLabel(top,sub){
 if(typeof tradeSubtypeLabel==='function')return tradeSubtypeLabel(top,sub);
 return String(sub);
}
function codexTierLabel(tier){
 if(tier==='low')return L('Начальный набор','Low set');
 if(tier==='mid')return L('Средний набор','Mid set');
 if(tier==='top')return L('Высший набор','Top set');
 return L('Набор','Set');
}
function getCodexCategoryEntries(cat){
 const c=cat||codexFilters.category||'all';
 return getCodexCatalog().filter(e=>c==='all'||getCodexTopCategory(e)===c);
}
function getCodexSubtypeValues(top,entries){
 const seen=[];
 (entries||[]).forEach(e=>{const s=codexSubtypeOf(e,top);if(seen.indexOf(s)<0)seen.push(s)});
 if(typeof sortTradeSubtypes==='function')return sortTradeSubtypes(top,seen);
 return seen;
}
function getCodexArmorTypeValues(entries){
 const have=[];
 (entries||[]).forEach(e=>{const t=codexArmorTypeOf(e);if(have.indexOf(t)<0)have.push(t)});
 const order=['light','heavy','magic'];
 return have.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
}
function getCodexGradesFor(entries){
 const have={};
 (entries||[]).forEach(e=>{if(e.grade)have[e.grade]=true});
 const out=CODEX_GRADE_ORDER.filter(g=>have[g]);
 Object.keys(have).forEach(g=>{if(out.indexOf(g)<0)out.push(g)});
 return out;
}
function getCodexFilteredItems(){
 const cat=codexFilters.category||'all';
 const grade=codexFilters.grade||'all';
 const q=String(codexSearch.items||'').trim().toLowerCase();
 if(q){
  return getCodexCatalog().filter(e=>{
   const loc=typeof itemCardLocalizedName==='function'?itemCardLocalizedName(e.item,e.grade):(e.item.name||'');
   return codexMatchesQuery([e.id,e.item.name,e.item.nameEn,loc],q);
  });
 }
 return getCodexCatalog().filter(e=>{
  if(cat!=='all'&&getCodexTopCategory(e)!==cat)return false;
  if(grade!=='all'){
   if(grade==='none'){if(e.grade)return false}
   else if(e.grade!==grade)return false;
  }
  return true;
 });
}
function codexUniqueLines(lines){
 const seen={},out=[];
 lines.forEach(l=>{if(!seen[l]){seen[l]=1;out.push(l)}});
 return out;
}

function codexCraftLine(recipe,npcId){
 const npc=typeof CRAFT_NPCS!=='undefined'?CRAFT_NPCS[npcId]:null;
 const npcName=npc?L(npc.nameRu,npc.nameEn):String(npcId||'');
 let line=L('Крафт: ','Craft: ')+codexEsc(npcName);
 if(recipe.sourceItemId)line+=' · '+L('основа: ','base: ')+codexEsc(codexItemDisplayName(recipe.sourceItemId));
 const costs=[];
 if(recipe.cost)Object.keys(recipe.cost).forEach(mid=>{
  const qty=recipe.cost[mid];
  costs.push(codexEsc(codexItemDisplayName(mid))+' ×'+codexEsc(String(qty)));
 });
 if(recipe.gold)costs.push(COIN_ICON+' '+codexEsc(String(recipe.gold)));
 if(costs.length)line+=' — '+costs.join(', ');
 return line;
}

function getCodexItemSources(itemId){
 const groups=[];
 /* Лавки: обычные товары, свитки заточки и мистическая лавка */
 const shopLines=[];
 const addOffer=(targetId,vendorId,price)=>{
  if(targetId==null||String(targetId)!==String(itemId))return;
  const v=typeof SHOP_VENDORS!=='undefined'?SHOP_VENDORS[vendorId]:null;
  const vn=v?L(v.nameRu,v.nameEn):L('Торговец','Merchant');
  shopLines.push(codexEsc(vn)+' — '+COIN_ICON+' '+codexEsc(String(price)));
 };
 if(typeof SHOP_ITEMS!=='undefined')SHOP_ITEMS.forEach(o=>{
  if(!o)return;
  const target=o.type==='item'&&o.item?o.item.id:null;
  const vendor=o.vendor||(typeof getShopOfferVendor==='function'?getShopOfferVendor(o):'wonder');
  addOffer(target,vendor,o.price);
 });
 if(typeof ENCHANT_SHOP_OFFERS!=='undefined')ENCHANT_SHOP_OFFERS.forEach(o=>{if(o)addOffer(o.scrollId,o.vendor||'wonder',o.price)});
 if(typeof MYSTIC_SHOP_ITEMS!=='undefined')MYSTIC_SHOP_ITEMS.forEach(o=>{if(o&&o.item)addOffer(o.item.id,o.vendor||'wonder',o.price)});
 const uniqShop=codexUniqueLines(shopLines);
 if(uniqShop.length)groups.push({key:'shop',title:L('🛒 Покупка у торговцев','🛒 Buy from merchants'),lines:uniqShop});
 /* Крафт: рецепты крафтера, алхимика, ювелира и мистические */
 const craftLines=[];
 const addRecipe=(r,npcId)=>{
  if(!r)return;
  const rid=r.result&&typeof r.result==='object'?r.result.id:r.result;
  if(rid==null||String(rid)!==String(itemId))return;
  craftLines.push(codexCraftLine(r,npcId||r.npc||'crafter'));
 };
 if(typeof CRAFTER_RECIPES!=='undefined')CRAFTER_RECIPES.forEach(r=>addRecipe(r,'crafter'));
 if(typeof ALCHEMIST_RECIPES!=='undefined')ALCHEMIST_RECIPES.forEach(r=>addRecipe(r,'alchemist'));
 if(typeof JEWELER_RECIPES!=='undefined')JEWELER_RECIPES.forEach(r=>addRecipe(r,'jeweler'));
 if(typeof MYSTIC_RECIPES!=='undefined')MYSTIC_RECIPES.forEach(r=>addRecipe(r,r.npc));
 const uniqCraft=codexUniqueLines(craftLines);
 if(uniqCraft.length)groups.push({key:'craft',title:L('⚒ Крафт','⚒ Crafting'),lines:uniqCraft});
 /* Дроп с монстров/боссов и Top-дропы будущих зон */
 const dropLines=[];
 if(typeof HUNT_ZONES!=='undefined')Object.keys(HUNT_ZONES).forEach(zid=>{
  const z=HUNT_ZONES[zid];if(!z)return;
  const zname=L(z.nameRu||zid,z.nameEn||z.nameRu||zid);
  (z.enemies||[]).forEach(e=>{
   if(!e)return;
   const all=(e.drops||[]).concat(e.scrollDrops||[]);
   all.forEach(d=>{
    if(!d)return;
    const did=d.itemId||d.matId||d.scrollId;
    if(did==null||String(did)!==String(itemId))return;
    const mname=tr(e.name||e.id);
    const kind=L(e.isBoss?'босс':'моб',e.isBoss?'boss':'mob');
    let line='<span class="codex-drop-ico">'+codexEsc(e.avatar||'')+'</span> '+codexEsc(mname)+' <span class="codex-muted">('+codexEsc(zname)+', '+codexEsc(kind)+')</span> — '+codexEsc(formatCodexChance(d.chance,d.guaranteed))+' '+codexEsc(formatCodexQty(d.min,d.max));
    if(d.guaranteed)line+=' <span class="codex-guaranteed">'+L('гарант.','guaranteed')+'</span>';
    dropLines.push(line);
   });
  });
 });
 if(typeof PLANNED_ZONES!=='undefined')PLANNED_ZONES.forEach(z=>{
  if(!z)return;
  (z.topDrops||[]).forEach(t=>{
   if(!t||t.itemId==null||String(t.itemId)!==String(itemId))return;
   dropLines.push('<span class="codex-muted">'+codexEsc(L('Будущая зона: ','Future zone: '))+'</span>'+codexEsc(L(z.nameRu,z.nameEn))+' — '+codexEsc(formatCodexChance(t.chance))+' ×1');
  });
 });
 if(dropLines.length)groups.push({key:'drops',title:L('🐺 Добыча с монстров и боссов','🐺 Drops from monsters and bosses'),lines:dropLines});
 /* Квестовые награды */
 const questLines=[];
 if(typeof QUESTS!=='undefined'&&QUESTS){
  Object.keys(QUESTS).forEach(qid=>{
   const q=QUESTS[qid];if(!q)return;
   const r=q.reward||{};
   const qname=tr(q.name||qid);
   const addQ=(count,range)=>{
    let qty;
    if(range)qty=formatCodexQty(range[0],range[1]);
    else qty='×'+Math.max(1,Math.floor(Number(count)||1));
    questLines.push(codexEsc(qname)+' — '+codexEsc(qty));
   };
   if(Array.isArray(r.items))r.items.forEach(it=>{if(it&&it.id!=null&&String(it.id)===String(itemId))addQ(it.count)});
   if(r.materials&&typeof r.materials==='object')Object.keys(r.materials).forEach(mid=>{if(String(mid)===String(itemId))addQ(r.materials[mid])});
   if(Array.isArray(r.scrolls))r.scrolls.forEach(s=>{if(s&&s.id!=null&&String(s.id)===String(itemId))addQ(null,[s.min,s.max])});
  });
 }
 const uniqQuest=codexUniqueLines(questLines);
 if(uniqQuest.length)groups.push({key:'quests',title:L('📜 Награда за квесты','📜 Quest rewards'),lines:uniqQuest});
 /* Стартовый набор */
 if(typeof STARTER_ITEMS!=='undefined'&&STARTER_ITEMS.some(s=>s&&s.id!=null&&String(s.id)===String(itemId))){
  groups.push({key:'starter',title:L('🎒 Стартовый набор','🎒 Starter kit'),lines:[L('Выдаётся как стартовый предмет при выборе класса','Granted as a starter item when choosing a class')]});
 }
 /* Кристаллы разрушения B/A */
 if(itemId==='crystal_b'||itemId==='crystal_a'){
  const grade=itemId==='crystal_b'?'B':'A';
  const from=typeof ENCHANT_DESTROY_FROM!=='undefined'?ENCHANT_DESTROY_FROM:4;
  const max=typeof ENCHANT_MAX!=='undefined'?ENCHANT_MAX:10;
  const minQty=2+from-1,maxQty=2+max-1;
  const line1=L('При разрушении предмета грейда ','When a grade-')+grade+L(' на заточке +'+from+'…+'+max+' выпадают кристаллы: '+minQty+'–'+maxQty+' шт. (2 + уровень заточки предмета).',' item is destroyed during enchant at +'+from+'…+'+max+', it yields crystals: '+minQty+'–'+maxQty+' (2 + item enchant level).');
  const line2=L('Риск разрушения появляется только при неудачной заточке на +'+from+' и выше; первые +3 гарантированы.','Destruction can only happen on a failed enchant at +'+from+' or higher; the first +3 are guaranteed.');
  groups.push({key:'destroy',title:L('💎 Разрушение при заточке','💎 Destroyed on enchant'),lines:[line1,line2]});
 }
 return groups;
}

function buildCodexItemSourcesHtml(entry){
 const groups=getCodexItemSources(entry.id);
 let html='<div class="codex-sources"><div class="codex-sources-title">'+L('Как получить','How to obtain')+'</div>';
 if(!groups.length){
  html+='<div class="codex-source-line codex-muted">'+L('Источник не указан','Source not listed')+'</div>';
 }else{
  groups.forEach(g=>{
   html+='<div class="codex-source-group" data-source-group="'+codexEsc(g.key||'')+'"><div class="codex-source-head">'+g.title+'</div>';
   g.lines.forEach(l=>{html+='<div class="codex-source-line">'+l+'</div>'});
   html+='</div>';
  });
 }
 html+='</div>';
 return html;
}

function codexItemButtonHtml(e){
 const grade=e.grade;
 const nm=typeof itemCardLocalizedName==='function'?itemCardLocalizedName(e.item,grade):(e.item.name||e.id);
 const icon=typeof iconWithGradeHtml==='function'?iconWithGradeHtml(e.item.icon||'',grade,'ci-icon'):codexEsc(e.item.icon||'');
 return '<button type="button" class="compact-item codex-item" data-codex-item="'+codexEsc(e.id)+'" data-codex-cat="'+codexEsc(getCodexTopCategory(e))+'" data-codex-grade="'+codexEsc(grade||'none')+'" onclick="openCodexItem(this.dataset.codexItem)" title="'+codexEsc(nm)+'">'+icon+'<span class="codex-item-name">'+codexEsc(nm)+'</span></button>';
}
function buildCodexItemsHtml(list){
 if(!list.length)return '<div class="codex-empty">'+L('Ничего не найдено','Nothing found')+'</div>';
 let html='<div class="compact-grid codex-grid">';
 list.forEach(e=>{html+=codexItemButtonHtml(e)});
 html+='</div>';
 return html;
}
function codexDrillGroupKey(entry,top){
 const item=(entry&&entry.item)||{};
 const grade=entry.grade||'';
 if(grade==='MYSTIC'){
  if(top==='armor')return {key:'mystic_armor',label:L('Мистическая броня','Mystic armor')};
  const slot=item.slot||'';
  if(slot==='gem')return {key:'mystic_gems',label:L('Камни','Gems')};
  if(slot==='talisman')return {key:'mystic_talismans',label:L('Талисманы','Talismans')};
  if(slot==='agathion')return {key:'mystic_agathions',label:L('Агатионы','Agathions')};
  if(['brooch','bracelet','bracelet1','bracelet2','pendant'].indexOf(slot)>=0)return {key:'mystic_containers',label:L('Мистические контейнеры','Mystic containers')};
  return {key:'mystic_other',label:L('Мистические предметы','Mystic items')};
 }
 if(item.setId&&typeof SETS!=='undefined'&&SETS[item.setId]){
  return {key:item.setId,label:tr(SETS[item.setId].name)};
 }
 if(top==='jewelry'){
  const js=typeof getJewelrySetDef==='function'?getJewelrySetDef(item):null;
  if(js)return {key:'jew_'+(item.grade||grade||'')+'_'+(item.tier||''),label:tr(js.name)};
 }
 return {key:(item.setId||('tier_'+(item.tier||grade||'set')+'_'+(top||''))),label:item.setId?String(item.setId):codexTierLabel(item.tier)};
}
function codexDrillGroups(entries,top){
 if(top==='weapon'){
  const byGrade={};
  (entries||[]).forEach(e=>{const g=e.grade||'none';if(!byGrade[g])byGrade[g]=[];byGrade[g].push(e)});
  const order=CODEX_GRADE_ORDER.filter(g=>byGrade[g]).concat(Object.keys(byGrade).filter(g=>CODEX_GRADE_ORDER.indexOf(g)<0));
  return order.map(g=>({key:'grade_'+g,label:g==='none'?codexGradeLabel('none'):g,entries:byGrade[g]}));
 }
 const groups=[],map={};
 (entries||[]).forEach(e=>{
  const info=codexDrillGroupKey(e,top);
  if(!map[info.key]){map[info.key]={key:info.key,label:info.label,entries:[]};groups.push(map[info.key]);}
  map[info.key].entries.push(e);
 });
 return groups;
}
function buildCodexDrillGroupsHtml(groups){
 if(!groups||!groups.length)return '<div class="codex-empty">'+L('Ничего не найдено','Nothing found')+'</div>';
 let html='<div class="codex-drill-groups">';
 groups.forEach(g=>{
  html+='<div class="codex-drill-group" data-codex-group="'+codexEsc(g.key)+'"><div class="codex-drill-group-title">'+codexEsc(g.label)+'</div><div class="compact-grid codex-grid">';
  g.entries.forEach(e=>{html+=codexItemButtonHtml(e)});
  html+='</div></div>';
 });
 html+='</div>';
 return html;
}
function openCodexItem(itemId){
 const entry=getCodexEntry(itemId);
 if(!entry)return;
 const item=entry.item;
 const grade=entry.grade;
 const lang=typeof itemLang==='function'?itemLang():'ru';
 const descLines=typeof itemCardDescLines==='function'?itemCardDescLines(item,lang):[];
 const extraHtml=buildCodexItemSourcesHtml(entry);
 const html=buildItemCardHtml({
  item:item,
  grade:grade,
  tier:typeof itemCardTier==='function'?itemCardTier(item):undefined,
  descLines:descLines,
  buttons:[],
  extraHtml:extraHtml
 });
 showModal('',html,[],{className:'item-card-window',backdropClass:'item-card-backdrop'});
 const body=document.getElementById('modal-body');
 if(body){
  body.querySelectorAll('[data-card-action="close"]').forEach(btn=>{
   btn.addEventListener('click',function(ev){ev.preventDefault();closeModal()});
  });
  body.querySelectorAll('[data-card-toggle="set"]').forEach(btn=>{
   btn.addEventListener('click',function(ev){
    ev.preventDefault();
    const sec=btn.closest('.item-card-set');
    if(!sec)return;
    const collapsed=sec.classList.toggle('collapsed');
    if(typeof itemCardSetCollapsed!=='undefined')itemCardSetCollapsed=collapsed;
    btn.setAttribute('aria-expanded',collapsed?'false':'true');
   });
  });
 }
}

function getCodexArchetypeLabel(id){
 const map={normal:['Обычный','Normal'],tank:['Танк','Tank'],glass:['Хрупкий','Fragile'],caster:['Заклинатель','Caster'],fast:['Быстрый','Fast'],boss:['Босс','Boss']};
 const p=map[id]||[String(id||''),String(id||'')];
 return L(p[0],p[1]);
}

function codexMechanicDesc(m){
 if(m&&(m.descRu||m.descEn))return L(m.descRu||m.descEn,m.descEn||m.descRu);
 return L('кликайте по кругам, чтобы блокировать и наносить урон','tap the circles to block and deal damage');
}

function codexUnitRange(a,b){
 const x=Number(a)||0,y=Number(b)||x;
 return x===y?String(x):x+'–'+y;
}

function buildCodexMobMechanicHtml(m){
 if(!m)return '';
 let html='<div class="codex-mechanic"><div class="codex-mechanic-head">'+(m.icon||'💀')+' '+codexEsc(tr(m.name||''))+'</div>';
 html+='<div class="codex-mechanic-desc">'+codexEsc(codexMechanicDesc(m))+'</div>';
 const bits=[];
 if(m.mode==='rune')bits.push(L('режим: руны','mode: runes')+(m.runes&&m.runes.length?' ('+m.runes.join(' ')+')':''));
 if(m.circlesMin||m.circlesMax)bits.push(L('круги: ','circles: ')+codexUnitRange(m.circlesMin||1,m.circlesMax||m.circlesMin||1));
 if(m.intervalMs)bits.push(L('интервал: ','interval: ')+codexNum(m.intervalMs/1000)+L(' с','s'));
 if(m.timerMsMin||m.timerMsMax)bits.push(L('таймер круга: ','circle timer: ')+codexNum((m.timerMsMin||0)/1000)+'–'+codexNum((m.timerMsMax||m.timerMsMin||0)/1000)+L(' с','s'));
 if(m.damageMult)bits.push(L('урон умения: ','skill damage: ')+'×'+codexNum(m.damageMult));
 if(m.bonusPct)bits.push(L('урон по боссу за круг: ','boss damage per circle: ')+codexNum(m.bonusPct*100)+'% HP');
 if(m.armorReduction)bits.push(L('броня: снижение урона ','armor: damage reduction ')+codexNum(m.armorReduction*100)+'%'+(m.armorBreakMs?' ('+L('пробой на ','break for ')+codexNum(m.armorBreakMs/1000)+L(' с','s')+')':''));
 if(m.missEffect==='heal')bits.push(L('промах: лечение ','miss: heal ')+codexNum((m.healPct||0)*100)+'% HP'+(m.ragePct?', '+L('ярость +','rage +')+codexNum(m.ragePct*100)+'% '+L('атаки','attack'):''));
 else if(m.missEffect==='poison')bits.push(L('промах: яд ','miss: poison ')+codexNum((m.poisonPct||0)*100)+'% '+L('от атаки ','of attack ')+codexNum((m.poisonMs||0)/1000)+L(' с','s'));
 else if(m.missEffect==='summon'){
  const mn=m.minion?(typeof m.minion==='object'?tr(m.minion.name||''):String(m.minion)):'';
  bits.push(L('промах: призыв ','miss: summon ')+codexEsc(mn)+(m.maxAdds?' (≤'+m.maxAdds+')':''));
 }
 if(m.summonOnMiss&&m.missEffect!=='summon'){
  const mn=m.minion?(typeof m.minion==='object'?tr(m.minion.name||''):String(m.minion)):'';
  bits.push(L('промах: призыв ','miss: summon ')+codexEsc(mn)+(m.maxAdds?' (≤'+m.maxAdds+')':''));
 }
 if(m.phase2Pct)bits.push(L('2-я фаза на ','phase 2 at ')+codexNum(m.phase2Pct*100)+'% HP'+(m.phase2IntervalMult?', '+L('интервал ×','interval ×')+codexNum(m.phase2IntervalMult):'')+(m.phase2ExtraCircles?', +'+m.phase2ExtraCircles+L(' круг(а)',' circle(s)'):''));
 if(bits.length)html+='<div class="codex-mechanic-line">'+bits.join(' · ')+'</div>';
 html+='</div>';
 return html;
}

function codexDropLineHtml(d){
 if(!d)return '';
 const did=d.itemId||d.matId||d.scrollId;
 const de=getCodexEntry(did);
 const icon=de&&de.item&&de.item.icon?de.item.icon:'';
 const nm=de?codexItemDisplayName(did):String(did==null?'':did);
 const chance=formatCodexChance(d.chance,d.guaranteed);
 return '<div class="codex-drop-line"><span class="codex-drop-ico">'+codexEsc(icon)+'</span><span class="codex-drop-name">'+codexEsc(nm)+'</span><span class="codex-drop-chance">'+codexEsc(chance)+' '+codexEsc(formatCodexQty(d.min,d.max))+(d.guaranteed?' · '+L('гарант.','guaranteed'):'')+'</span></div>';
}

function buildCodexEnemyCardHtml(e){
 if(!e)return '';
 const c=buildCombatantFromTemplate(e,0);
 const elite=buildCombatantFromTemplate(e,0,{elite:true});
 const name=tr(e.name||e.id||'');
 const cls=tr(e.classLabel||'');
 let html='<div class="compact-card codex-mob-card'+(e.isBoss?' boss':'')+'" data-codex-mob="'+codexEsc(e.id)+'">';
 html+='<div class="compact-card-head"><span class="compact-card-icon">'+codexEsc(e.avatar||'👾')+'</span><span class="compact-card-name">'+codexEsc(name)+'</span><span class="compact-card-lvl">'+L('Ур. ','Lv. ')+(e.level||1)+'</span></div>';
 if(e.isBoss)html+='<div class="compact-card-boss-tag">'+L('БОСС','BOSS')+(e.bossGrade?' · '+codexEsc(e.bossGrade):'')+'</div>';
 html+='<div class="codex-mob-meta">'+codexEsc(cls)+(e.archetype?' · '+L('архетип: ','archetype: ')+codexEsc(getCodexArchetypeLabel(e.archetype)):'')+'</div>';
 const stats=[
  ['HP',codexNum(c.maxHp)],
  [L('Ф. атака','P. Attack'),codexNum(c.pAtk)],
  [L('Ф. защита','P. Defense'),codexNum(c.pDef)],
  [L('Крит','Crit'),codexNum((c.critRate||0)/10)+'%'],
  [L('Сопр. криту','Crit resist'),codexNum(c.critResist||0)],
  [L('Интервал','Interval'),codexNum((c.attackIntervalMs||0)/1000)+L(' с','s')],
  ['XP',codexNum(c.xp)],
  [L('Золото','Gold'),codexNum(c.rewardCredits)]
 ];
 html+='<div class="codex-enemy-stats">'+stats.map(s=>'<span class="codex-stat">'+codexEsc(s[0])+': <strong>'+codexEsc(String(s[1]))+'</strong></span>').join('')+'</div>';
 const chance=Math.round((typeof ELITE_CHANCE!=='undefined'?ELITE_CHANCE:0.03)*100);
 const eliteXpMult=codexNum(typeof ELITE_XP_MULT!=='undefined'?ELITE_XP_MULT:1.5);
 const eliteGoldMult=codexNum(typeof ELITE_CREDIT_MULT!=='undefined'?ELITE_CREDIT_MULT:2);
 html+='<div class="compact-card-note codex-elite-note">'+L('Элита (шанс ','Elite (chance ')+chance+'%): HP '+codexNum(elite.maxHp)+' · '+L('Ф. атака','P. Attack')+' '+codexNum(elite.pAtk)+' · XP '+codexNum(elite.xp)+' (×'+eliteXpMult+') · '+L('золото','gold')+' '+codexNum(elite.rewardCredits)+' (×'+eliteGoldMult+')</div>';
 if(e.isBoss&&e.mechanic)html+=buildCodexMobMechanicHtml(e.mechanic);
 const drops=(e.drops||[]).concat(e.scrollDrops||[]);
 if(drops.length){
  html+='<div class="codex-drops"><div class="codex-drops-title">'+L('Лут','Loot')+'</div>'+drops.map(codexDropLineHtml).join('')+'</div>';
 }
 html+='</div>';
 return html;
}

function buildCodexArenaCardHtml(b){
 if(!b)return '';
 const stats=[
  ['HP',codexNum(b.hp)],
  [L('Ф. атака','P. Attack'),codexNum(b.pAtk)],
  [L('Ф. защита','P. Defense'),codexNum(b.pDef)],
  [L('Крит','Crit'),codexNum(b.critChance)+'%'],
  [L('Сопр. криту','Crit resist'),codexNum(b.critResist)],
  [L('Интервал','Interval'),codexNum((b.attackIntervalMs||0)/1000)+L(' с','s')],
  ['XP',codexNum(b.xp)],
  [L('Золото','Gold'),codexNum(b.rewardCredits)]
 ];
 let html='<div class="compact-card codex-mob-card codex-arena-card" data-codex-mob="'+codexEsc(b.id)+'">';
 html+='<div class="compact-card-head"><span class="compact-card-icon">'+codexEsc(b.avatar||'🤖')+'</span><span class="compact-card-name">'+codexEsc(tr(b.name||b.id||''))+'</span><span class="compact-card-lvl">'+L('Ур. ','Lv. ')+(b.level||1)+'</span></div>';
 html+='<div class="codex-mob-meta">'+codexEsc(tr(b.classLabel||''))+'</div>';
 html+='<div class="codex-enemy-stats">'+stats.map(s=>'<span class="codex-stat">'+codexEsc(s[0])+': <strong>'+codexEsc(String(s[1]))+'</strong></span>').join('')+'</div>';
 html+='<div class="compact-card-note codex-elite-note">'+L('Дропа нет','No drops')+'</div>';
 html+='</div>';
 return html;
}

function buildCodexMobsHtml(){
 const q=String(codexSearch.mobs||'').trim().toLowerCase();
 let html='';
 let count=0;
 if(typeof HUNT_ZONES!=='undefined')Object.keys(HUNT_ZONES).forEach(zid=>{
  const z=HUNT_ZONES[zid];if(!z)return;
  const zname=L(z.nameRu||zid,z.nameEn||z.nameRu||zid);
  const zoneMatch=!q||zname.toLowerCase().indexOf(q)>=0;
  const enemies=(z.enemies||[]).filter(e=>{
   if(!e)return false;
   if(zoneMatch)return true;
   return codexLocalizedMatch([e.id,e.name,e.classLabel],q);
  });
  if(!enemies.length)return;
  count+=enemies.length;
  const grade=typeof ZONE_GRADES!=='undefined'?ZONE_GRADES[zid]:'';
  html+='<div class="codex-zone" data-codex-zone="'+codexEsc(zid)+'">';
  html+='<div class="codex-zone-head"><span class="codex-zone-icon">'+codexEsc(z.icon||'')+'</span><span class="codex-zone-name">'+codexEsc(zname)+'</span><span class="codex-zone-meta">'+L('Ур. ','Lv. ')+(z.minLevel||1)+'–'+(z.maxLevel||1)+(grade?' · '+codexEsc(grade):'')+'</span></div>';
  html+='<div class="codex-zone-desc">'+codexEsc(L(z.descRu||'',z.descEn||''))+'</div>';
  if(z.eliteTrophies&&z.eliteTrophies.length){
   const trophies=z.eliteTrophies.map(id=>codexEsc(codexItemDisplayName(id))).join(', ');
   html+='<div class="codex-zone-desc">'+L('Трофеи элит: ','Elite trophies: ')+trophies+'</div>';
  }
  html+='<div class="compact-cards">'+enemies.map(buildCodexEnemyCardHtml).join('')+'</div>';
  html+='</div>';
 });
 const arena=typeof ARENA_BOTS!=='undefined'?ARENA_BOTS.filter(b=>b&&(!q||codexLocalizedMatch([b.id,b.name,b.classLabel],q))):[];
 if(arena.length){
  count+=arena.length;
  html+='<div class="codex-zone codex-arena" data-codex-zone="arena">';
  html+='<div class="codex-zone-head"><span class="codex-zone-icon">🏟</span><span class="codex-zone-name">'+L('Арена','Arena')+'</span><span class="codex-zone-meta">'+L('1v1 / 2v2','1v1 / 2v2')+'</span></div>';
  html+='<div class="compact-cards">'+arena.map(buildCodexArenaCardHtml).join('')+'</div>';
  html+='</div>';
 }
 const planned=typeof PLANNED_ZONES!=='undefined'?PLANNED_ZONES.filter(z=>z&&(!q||L(z.nameRu||z.id,z.nameEn||z.nameRu||'').toLowerCase().indexOf(q)>=0)):[];
 if(planned.length){
  html+='<div class="codex-zone codex-future-zone">';
  html+='<div class="codex-zone-head"><span class="codex-zone-icon">🌌</span><span class="codex-zone-name">'+L('Будущие зоны (50–60)','Future zones (50–60)')+'</span></div>';
  planned.forEach(z=>{
   html+='<div class="codex-future-card" data-codex-future="'+codexEsc(z.id)+'">';
   html+='<div class="codex-zone-head"><span class="codex-zone-icon">'+codexEsc(z.icon||'')+'</span><span class="codex-zone-name">'+codexEsc(L(z.nameRu,z.nameEn))+'</span><span class="codex-zone-meta">'+L('Ур. ','Lv. ')+(z.minLevel||1)+'–'+(z.maxLevel||1)+(z.grade?' · '+codexEsc(z.grade):'')+' · '+L('будущая','future')+'</span></div>';
   html+='<div class="codex-zone-desc">'+L('Бои и монстры появятся позже. Известные Top-дропы:','Battles and monsters will arrive later. Known top drops:')+'</div>';
   html+='<div class="codex-drops">'+(z.topDrops||[]).map(t=>codexDropLineHtml({itemId:t.itemId,chance:t.chance,min:1,max:1})).join('')+'</div>';
   html+='</div>';
  });
  html+='</div>';
 }
 if(!html)html='<div class="codex-empty">'+L('Ничего не найдено','Nothing found')+'</div>';
 return {html:html,count:count};
}

function codexActiveSkillHtml(sk){
 if(!sk)return '';
 let eff='';
 if(typeof getActiveEffectText==='function'){try{eff=getActiveEffectText(sk,1)}catch(e){eff=''}}
 const desc=sk.desc?tr(sk.desc):'';
 if(!eff)eff=desc;
 const bits=[];
 if(sk.cd)bits.push(L('КД: ','CD: ')+sk.cd+L(' с','s'));
 if(sk.timeMult)bits.push(L('время: ','cast time: ')+'×'+codexNum(sk.timeMult));
 let html='<div class="codex-skill"><div class="codex-skill-head">'+(sk.icon||'')+' '+codexEsc(tr(sk.name||''))+(sk.isBasic?' <span class="codex-tag">'+L('базовая','basic')+'</span>':'')+'</div>';
 if(eff)html+='<div class="codex-skill-effect">'+codexEsc(eff)+'</div>';
 if(desc&&desc!==eff)html+='<div class="codex-skill-desc">'+codexEsc(desc)+'</div>';
 if(bits.length)html+='<div class="codex-skill-meta">'+codexEsc(bits.join(' · '))+'</div>';
 html+='</div>';
 return html;
}

function codexPassiveSkillHtml(sk){
 if(!sk)return '';
 let eff='';
 if(typeof getPassiveEffectText==='function'){try{eff=getPassiveEffectText(sk,1)}catch(e){eff=''}}
 const desc=sk.desc?tr(sk.desc):'';
 if(!eff)eff=desc;
 let html='<div class="codex-skill"><div class="codex-skill-head">'+(sk.icon||'')+' '+codexEsc(tr(sk.name||''))+'</div>';
 if(eff)html+='<div class="codex-skill-effect">'+codexEsc(eff)+'</div>';
 if(desc&&desc!==eff)html+='<div class="codex-skill-desc">'+codexEsc(desc)+'</div>';
 html+='</div>';
 return html;
}

function codexAbilityHtml(def,tagRu,tagEn){
 if(!def||!def.name)return '';
 const bits=[];
 if(def.baseMult)bits.push(L('урон: ','damage: ')+'×'+codexNum(def.baseMult)+(def.perLvl?', +'+codexNum(def.perLvl*100)+'%/'+L('ур.','lvl'):''));
 if(def.cdMs)bits.push(L('КД: ','CD: ')+codexNum(def.cdMs/1000)+L(' с','s'));
 if(def.durationMs)bits.push(L('длительность: ','duration: ')+codexNum(def.durationMs/1000)+L(' с','s'));
 if(def.reduction)bits.push(L('снижение урона: ','damage reduction: ')+codexNum(def.reduction*100)+'%');
 if(def.healPct)bits.push(L('лечение: ','heal: ')+codexNum(def.healPct*100)+'% HP');
 let html='<div class="codex-class-ability"><div class="codex-skill-head">'+(def.icon||'')+' '+codexEsc(tr(def.name||''))+' <span class="codex-tag">'+L(tagRu,tagEn)+'</span></div>';
 if(def.desc)html+='<div class="codex-skill-desc">'+codexEsc(tr(def.desc))+'</div>';
 if(bits.length)html+='<div class="codex-skill-meta">'+codexEsc(bits.join(' · '))+'</div>';
 html+='</div>';
 return html;
}

function buildCodexClassCardHtml(c){
 let html='<div class="codex-class-card" data-codex-class="'+codexEsc(c.id)+'">';
 html+='<div class="codex-class-head"><span class="codex-class-icon">'+(c.icon||'')+'</span><span class="codex-class-name">'+codexEsc(tr(c.name||''))+'</span>';
 if(c.role)html+='<span class="codex-class-role">'+codexEsc(tr(c.role))+'</span>';
 html+='</div>';
 if(c.desc)html+='<div class="codex-class-desc">'+codexEsc(tr(c.desc))+'</div>';
 if(c.baseClass&&typeof CLASSES!=='undefined'&&CLASSES[c.baseClass])html+='<div class="codex-class-meta">'+L('Базовый класс: ','Base class: ')+codexEsc(tr(CLASSES[c.baseClass].name))+'</div>';
 if(c.requiresProfession&&typeof PROFESSIONS!=='undefined'&&PROFESSIONS[c.requiresProfession])html+='<div class="codex-class-meta">'+L('Требует профессию: ','Requires profession: ')+codexEsc(tr(PROFESSIONS[c.requiresProfession].name))+' · '+L('ур. ','Lv. ')+(c.unlockLevel||1)+'</div>';
 if(c.gauge)html+='<div class="codex-class-meta">'+L('Шкала: ','Gauge: ')+(c.gauge.icon||'')+' '+codexEsc(tr(c.gauge.name||''))+' (0–'+c.gauge.max+')</div>';
 if(c.ult)html+=codexAbilityHtml(c.ult,'ульта','ult');
 if(c.defense)html+=codexAbilityHtml(c.defense,'защита','defense');
 const active=c.active||[],passive=c.passive||[];
 if(active.length)html+='<div class="codex-skill-group"><div class="codex-skill-group-title">'+L('Активные умения','Active skills')+'</div>'+active.map(codexActiveSkillHtml).join('')+'</div>';
 if(passive.length)html+='<div class="codex-skill-group"><div class="codex-skill-group-title">'+L('Пассивные умения','Passive skills')+'</div>'+passive.map(codexPassiveSkillHtml).join('')+'</div>';
 if(c.talents&&c.talents.length){
  html+='<details class="codex-talents"><summary>'+L('Таланты','Talents')+' ('+c.talents.length+')</summary><div class="codex-talent-list">';
  c.talents.forEach(t=>{
   html+='<div class="codex-talent"><div class="codex-talent-head">'+(t.icon||'')+' '+codexEsc(tr(t.name||''))+' <span class="codex-talent-lvl">'+L('ур. ','Lv. ')+(t.unlockLevel||1)+'</span></div><div class="codex-talent-desc">'+codexEsc(tr(t.desc||''))+'</div></div>';
  });
  html+='</div></details>';
 }
 html+='</div>';
 return html;
}

function codexClassMatches(c,q){
 if(!q)return true;
 const parts=[c.id,c.name,c.role,c.desc];
 if(c.ult)parts.push(c.ult.name,c.ult.desc);
 if(c.defense)parts.push(c.defense.name,c.defense.desc);
 (c.active||[]).forEach(s=>parts.push(s.name,s.desc));
 (c.passive||[]).forEach(s=>parts.push(s.name,s.desc));
 (c.talents||[]).forEach(t=>parts.push(t.name));
 return codexLocalizedMatch(parts,q);
}

function buildCodexClassesHtml(){
 const q=String(codexSearch.classes||'').trim().toLowerCase();
 let count=0;
 const base=[],profs=[],second=[];
 if(typeof CLASSES!=='undefined')Object.keys(CLASSES).forEach(id=>{
  const c=CLASSES[id];
  if(c&&codexClassMatches(c,q)){base.push(buildCodexClassCardHtml(c));count++}
 });
 if(typeof PROFESSIONS!=='undefined')Object.keys(PROFESSIONS).forEach(id=>{
  const p=PROFESSIONS[id];
  if(p&&codexClassMatches(p,q)){profs.push(buildCodexClassCardHtml(p));count++}
 });
 if(typeof SECOND_PROFESSIONS!=='undefined')Object.keys(SECOND_PROFESSIONS).forEach(id=>{
  const s=SECOND_PROFESSIONS[id];
  if(s&&codexClassMatches(s,q)){second.push(buildCodexClassCardHtml(s));count++}
 });
 let html='';
 if(base.length)html+='<div class="codex-section"><div class="codex-section-title">'+L('Базовые классы','Base classes')+'</div><div class="codex-class-list">'+base.join('')+'</div></div>';
 if(profs.length)html+='<div class="codex-section"><div class="codex-section-title">'+L('Первые профессии (10 ур.)','First professions (Lv. 10)')+'</div><div class="codex-class-list">'+profs.join('')+'</div></div>';
 if(second.length)html+='<div class="codex-section"><div class="codex-section-title">'+L('Вторые профессии (25 ур.)','Second professions (Lv. 25)')+'</div><div class="codex-class-list">'+second.join('')+'</div></div>';
 if(!html)html='<div class="codex-empty">'+L('Ничего не найдено','Nothing found')+'</div>';
 return {html:html,count:count};
}

function renderCodexTabs(){
 const tabs=[['items','🎒','Предметы','Items'],['mobs','🐺','Монстры','Monsters'],['classes','⚔','Классы','Classes']];
 tabs.forEach(t=>{
  const btn=document.getElementById('codex-tab-btn-'+t[0]);
  if(!btn)return;
  btn.classList.toggle('active',codexTab===t[0]);
  btn.innerHTML='<span class="tab-icon">'+t[1]+'</span><span>'+codexEsc(L(t[2],t[3]))+'</span>';
 });
 const back=document.getElementById('codex-back-btn');
 if(back)back.innerHTML='← '+codexEsc(L('Назад','Back'));
 const title=document.getElementById('codex-title');
 if(title)title.textContent=L('Справочник','Codex');
}

function buildCodexControlsHtml(){
 let html='';
 const tab=codexTab;
 const searchVal=codexSearch[tab]||'';
 const placeholder=tab==='items'?L('Поиск предметов…','Search items…'):(tab==='mobs'?L('Поиск монстров…','Search monsters…'):L('Поиск классов…','Search classes…'));
 html+='<div class="codex-search-row"><input class="codex-search" id="codex-search" type="search" autocomplete="off" oninput="applyCodexSearch(this.value)" placeholder="'+codexEsc(placeholder)+'" aria-label="'+codexEsc(placeholder)+'" value="'+codexEsc(searchVal)+'"><span class="codex-count" id="codex-count"></span></div>';
 if(tab==='items'){
  const q=String(searchVal||'').trim().toLowerCase();
  const catalog=getCodexCatalog();
  const cats=CODEX_TOP_CATEGORY_ORDER.filter(c=>catalog.some(e=>getCodexTopCategory(e)===c));
  if(codexFilters.category==='all'&&cats.indexOf('all')>=0)cats.unshift('all');
  if(codexFilters.category!=='all'&&cats.indexOf(codexFilters.category)<0){codexFilters.category='all';codexFilters.subtype='all';codexFilters.armorType='all';codexFilters.grade='all';}
  const top=codexFilters.category;
  if(top!=='all'&&!q){
   const parts=[codexTopCategoryLabel(top)];
   if(top==='weapon'&&codexFilters.subtype!=='all')parts.push(codexSubtypeLabel('weapon',codexFilters.subtype));
   if(top==='armor'&&codexFilters.armorType!=='all')parts.push(codexArmorTypeLabel(codexFilters.armorType));
   if(top==='jewelry'&&codexFilters.subtype!=='all')parts.push(codexSubtypeLabel('jewelry',codexFilters.subtype));
   if((top==='armor'||top==='jewelry')&&codexFilters.grade!=='all')parts.push(codexGradeLabel(codexFilters.grade));
   html+='<div class="codex-crumbs" id="codex-crumbs"><button type="button" class="filter-chip drill-back" data-codex-back="1" onclick="codexDrillBack()">← '+L('Назад','Back')+'</button><span class="drill-path">'+parts.map(x=>codexEsc(x)).join(' → ')+'</span></div>';
  }
  html+='<div class="trade-filter-row" id="codex-cats">';
  cats.forEach(cat=>{
   html+='<button type="button" class="filter-chip'+(codexFilters.category===cat?' active':'')+'" data-codex-cat="'+cat+'" data-filter-category="'+cat+'" onclick="setCodexCategory(\''+cat+'\')">'+codexEsc(codexTopCategoryLabel(cat))+'</button>';
  });
  html+='</div>';
  if(top!=='all'&&!q){
   const catEntries=getCodexCategoryEntries(top);
   if(top==='weapon'){
    const subtypes=getCodexSubtypeValues('weapon',catEntries);
    html+='<div class="trade-filter-row" id="codex-subtypes">';
    subtypes.forEach(sub=>{
     html+='<button type="button" class="filter-chip'+(codexFilters.subtype===sub?' active':'')+'" data-codex-subtype="'+codexEsc(sub)+'" data-filter-subtype="'+codexEsc(sub)+'" onclick="setCodexSubtype(\''+codexEsc(sub)+'\')">'+codexEsc(codexSubtypeLabel('weapon',sub))+'</button>';
    });
    html+='</div>';
   }else if(top==='armor'){
    const types=getCodexArmorTypeValues(catEntries);
    html+='<div class="trade-filter-row" id="codex-subtypes">';
    types.forEach(t=>{
     html+='<button type="button" class="filter-chip'+(codexFilters.armorType===t?' active':'')+'" data-codex-armor-type="'+t+'" data-filter-subtype="'+t+'" onclick="setCodexArmorType(\''+t+'\')">'+codexEsc(codexArmorTypeLabel(t))+'</button>';
    });
    html+='</div>';
    if(codexFilters.armorType!=='all'){
     const typeEntries=catEntries.filter(e=>codexArmorTypeOf(e)===codexFilters.armorType);
     const grades=getCodexGradesFor(typeEntries);
     html+='<div class="trade-filter-row trade-grade-row" id="codex-grades">';
     grades.forEach(g=>{
      const cls=(g==='none')?'':' grade-'+g.toLowerCase();
      html+='<button type="button" class="filter-chip grade-chip'+cls+(codexFilters.grade===g?' active':'')+'" data-codex-grade="'+g+'" data-filter-grade="'+g+'" onclick="setCodexGrade(\''+g+'\')">'+codexEsc(codexGradeLabel(g))+'</button>';
     });
     html+='</div>';
    }
   }else if(top==='jewelry'){
    const subtypes=getCodexSubtypeValues('jewelry',catEntries);
    html+='<div class="trade-filter-row" id="codex-subtypes">';
    subtypes.forEach(sub=>{
     html+='<button type="button" class="filter-chip'+(codexFilters.subtype===sub?' active':'')+'" data-codex-subtype="'+codexEsc(sub)+'" data-filter-subtype="'+codexEsc(sub)+'" onclick="setCodexSubtype(\''+codexEsc(sub)+'\')">'+codexEsc(codexSubtypeLabel('jewelry',sub))+'</button>';
    });
    html+='</div>';
    if(codexFilters.subtype!=='all'){
     const subEntries=catEntries.filter(e=>codexSubtypeOf(e,'jewelry')===codexFilters.subtype);
     const grades=getCodexGradesFor(subEntries);
     html+='<div class="trade-filter-row trade-grade-row" id="codex-grades">';
     grades.forEach(g=>{
      const cls=(g==='none')?'':' grade-'+g.toLowerCase();
      html+='<button type="button" class="filter-chip grade-chip'+cls+(codexFilters.grade===g?' active':'')+'" data-codex-grade="'+g+'" data-filter-grade="'+g+'" onclick="setCodexGrade(\''+g+'\')">'+codexEsc(codexGradeLabel(g))+'</button>';
     });
     html+='</div>';
    }
   }
  }
 }
 return html;
}

function setCodexCategory(cat){
 codexFilters.category=cat||'all';
 codexFilters.subtype='all';codexFilters.armorType='all';codexFilters.grade='all';
 renderCodex();
}
function setCodexSubtype(sub){
 codexFilters.subtype=sub||'all';
 codexFilters.grade='all';
 renderCodex();
}
function setCodexArmorType(t){
 codexFilters.armorType=t||'all';
 codexFilters.grade='all';
 codexFilters.subtype='all';
 renderCodex();
}
function setCodexGrade(grade){
 codexFilters.grade=grade||'all';
 renderCodex();
}
function codexDrillBack(){
 const top=codexFilters.category;
 if(top==='all')return;
 if(top==='armor'){
  if(codexFilters.grade!=='all'){codexFilters.grade='all';renderCodex();return;}
  if(codexFilters.armorType!=='all'){codexFilters.armorType='all';renderCodex();return;}
 }else if(top==='jewelry'){
  if(codexFilters.grade!=='all'){codexFilters.grade='all';renderCodex();return;}
  if(codexFilters.subtype!=='all'){codexFilters.subtype='all';renderCodex();return;}
 }else if(top==='weapon'){
  if(codexFilters.subtype!=='all'){codexFilters.subtype='all';renderCodex();return;}
 }
 codexFilters.category='all';codexFilters.subtype='all';codexFilters.armorType='all';codexFilters.grade='all';
 renderCodex();
}
function applyCodexSearch(val){
 codexSearch[codexTab]=String(val==null?'':val);
 renderCodexContent();
}

function renderCodexContent(){
 const content=document.getElementById('codex-content');
 if(!content)return;
 const countEl=document.getElementById('codex-count');
 if(codexTab==='items'){
  const q=String(codexSearch.items||'').trim();
  const total=getCodexCatalog().length;
  if(q){
   const list=getCodexFilteredItems();
   if(countEl)countEl.textContent=L('Найдено: ','Found: ')+list.length+' / '+total;
   content.innerHTML=buildCodexItemsHtml(list);
   return;
  }
  const cat=codexFilters.category||'all';
  if(cat==='all'){
   if(countEl)countEl.textContent=L('Всего: ','Total: ')+total;
   content.innerHTML='<div class="codex-empty">'+L('Выберите категорию','Choose a category')+'</div>';
   return;
  }
  const catEntries=getCodexCategoryEntries(cat);
  if(cat==='consumables'||cat==='other'){
   if(countEl)countEl.textContent=L('Найдено: ','Found: ')+catEntries.length+' / '+total;
   content.innerHTML=buildCodexItemsHtml(catEntries);
   return;
  }
  if(cat==='weapon'){
   if(codexFilters.subtype==='all'){
    if(countEl)countEl.textContent=catEntries.length+'';
    content.innerHTML='<div class="codex-empty">'+L('Выберите подкатегорию','Choose a subcategory')+'</div>';
    return;
   }
   const entries=catEntries.filter(e=>codexSubtypeOf(e,'weapon')===codexFilters.subtype);
   if(countEl)countEl.textContent=L('Найдено: ','Found: ')+entries.length+' / '+total;
   content.innerHTML=buildCodexDrillGroupsHtml(codexDrillGroups(entries,'weapon'));
   return;
  }
  if(cat==='armor'){
   if(codexFilters.armorType==='all'){
    if(countEl)countEl.textContent=catEntries.length+'';
    content.innerHTML='<div class="codex-empty">'+L('Выберите тип брони','Choose an armor type')+'</div>';
    return;
   }
   const typeEntries=catEntries.filter(e=>codexArmorTypeOf(e)===codexFilters.armorType);
   if(codexFilters.grade==='all'){
    if(countEl)countEl.textContent=typeEntries.length+'';
    content.innerHTML='<div class="codex-empty">'+L('Выберите грейд','Choose a grade')+'</div>';
    return;
   }
   const entries=typeEntries.filter(e=>(e.grade||'none')===codexFilters.grade);
   if(countEl)countEl.textContent=L('Найдено: ','Found: ')+entries.length+' / '+total;
   content.innerHTML=buildCodexDrillGroupsHtml(codexDrillGroups(entries,'armor'));
   return;
  }
  if(cat==='jewelry'){
   if(codexFilters.subtype==='all'){
    if(countEl)countEl.textContent=catEntries.length+'';
    content.innerHTML='<div class="codex-empty">'+L('Выберите подкатегорию','Choose a subcategory')+'</div>';
    return;
   }
   const subEntries=catEntries.filter(e=>codexSubtypeOf(e,'jewelry')===codexFilters.subtype);
   if(codexFilters.grade==='all'){
    if(countEl)countEl.textContent=subEntries.length+'';
    content.innerHTML='<div class="codex-empty">'+L('Выберите грейд','Choose a grade')+'</div>';
    return;
   }
   const entries=subEntries.filter(e=>(e.grade||'none')===codexFilters.grade);
   if(countEl)countEl.textContent=L('Найдено: ','Found: ')+entries.length+' / '+total;
   content.innerHTML=buildCodexDrillGroupsHtml(codexDrillGroups(entries,'jewelry'));
   return;
  }
  if(countEl)countEl.textContent=catEntries.length+'';
  content.innerHTML=buildCodexItemsHtml(catEntries);
 }else if(codexTab==='mobs'){
  const res=buildCodexMobsHtml();
  if(countEl)countEl.textContent=L('Монстров: ','Monsters: ')+res.count;
  content.innerHTML=res.html;
 }else{
  const res=buildCodexClassesHtml();
  if(countEl)countEl.textContent=L('Классов: ','Classes: ')+res.count;
  content.innerHTML=res.html;
 }
}

function renderCodex(){
 if(['items','mobs','classes'].indexOf(codexTab)<0)codexTab='items';
 renderCodexTabs();
 const controls=document.getElementById('codex-controls');
 if(controls)controls.innerHTML=buildCodexControlsHtml();
 renderCodexContent();
}

function switchCodexTab(tab){
 if(['items','mobs','classes'].indexOf(tab)<0)tab='items';
 codexTab=tab;
 renderCodex();
}
