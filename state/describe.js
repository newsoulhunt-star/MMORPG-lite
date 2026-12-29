/* state/describe.js — авто-описания предметов и тултипы заточки. */
/* Авто-описания предметов: строки строятся строго из фактических статов (без скрытых бонусов) */
function itemLang(lang){return (lang||(typeof uiLang!=='undefined'?uiLang:'ru'))==='en'?'en':'ru'}
function itemNum(v){return String(Math.round(v*100)/100)}
function itemPct(v){return itemNum(v*100)+'%'}
function itemStatLine(key,v,lang){
 const en=lang==='en';
 switch(key){
 case 'pAtk':return (en?'P. Attack: +':'Ф. атака: +')+itemNum(v);
 case 'mAtk':return (en?'M. Attack: +':'М. атака: +')+itemNum(v);
 case 'pDef':return (en?'P. Defense: +':'Ф. защита: +')+itemNum(v);
 case 'mDef':return (en?'M. Defense: +':'М. защита: +')+itemNum(v);
 case 'hp':return 'HP: +'+itemNum(v);
 case 'str':return (en?'STR: +':'СИЛ: +')+itemNum(v);
 case 'agi':return (en?'AGI: +':'ЛВК: +')+itemNum(v);
 case 'end':return (en?'END: +':'ВЫН: +')+itemNum(v);
 case 'int':return (en?'INT: +':'ИНТ: +')+itemNum(v);
 case 'wis':return (en?'WIS: +':'МДР: +')+itemNum(v);
 case 'spr':return (en?'SPR: +':'ДУХ: +')+itemNum(v);
 case 'luk':return (en?'LUK: +':'УДЧ: +')+itemNum(v);
 case 'critRating':return (en?'Crit Rating: +':'Рейтинг крита: +')+itemNum(v)+' (+'+itemNum(v/10)+'%)';
 case 'critPower':return (en?'Crit Power: +':'Сила крита: +')+itemNum(v);
 case 'critPowerPct':return (en?'Crit Power: +':'Сила крита: +')+itemPct(v);
 case 'critResist':return (en?'Crit Resist: +':'Сопротивление криту: +')+itemNum(v)+'%';
 case 'pPen':return (en?'P. Penetration: +':'Ф. пробивание: +')+itemNum(v)+'%';
 case 'mPen':return (en?'M. Penetration: +':'М. пробивание: +')+itemNum(v)+'%';
 case 'lifesteal':return (en?'Lifesteal: +':'Вампиризм: +')+itemPct(v);
 case 'dmgTakenReduction':return (en?'Damage Reduction: +':'Снижение урона: +')+itemPct(v);
 case 'physSkillPower':return (en?'Phys. Skill Power: +':'Мощность физ. умений: +')+itemPct(v);
 case 'magSkillPower':return (en?'Magic Skill Power: +':'Мощность маг. умений: +')+itemPct(v);
 case 'physCdRed':return (en?'Phys. Cooldown Reduction: +':'Снижение КД физ. умений: +')+itemPct(v);
 case 'magCdRed':return (en?'Magic Cooldown Reduction: +':'Снижение КД маг. умений: +')+itemPct(v);
 case 'healingEff':return (en?'Healing Effect: +':'Эффект лечения: +')+itemPct(v);
 case 'debuffResist':return (en?'Debuff Resist: +':'Сопрот. дебаффам: +')+itemPct(v);
 case 'maxMp':return (en?'Max MP: +':'Макс. MP: +')+itemNum(v);
 case 'baseMaxMp':return (en?'Max MP: +':'Макс. MP: +')+itemNum(v);
 case 'pveDmgPct':return (en?'PvE Damage: +':'Урон PvE: +')+itemPct(v);
 case 'pveDmgTakenReduction':return (en?'PvE Damage Taken: −':'Получаемый урон PvE: −')+itemPct(v);
 case 'critDmgTakenReduction':return (en?'Crit Damage Taken: −':'Получаемый крит-урон: −')+itemPct(v);
 case 'evasion':return (en?'Evasion: +':'Уклонение: +')+itemPct(v);
 case 'mDefPct':return (en?'M. Defense: +':'М. защита: +')+itemPct(v);
 case 'buffDuration':return (en?'Buff Duration: +':'Длительность баффов: +')+itemPct(v);
 case 'buffDurationFlat':return (en?'Buff Duration: +':'Длительность баффов: +')+itemNum(v)+(en?' s':' с');
 case 'buffEffect':return (en?'Buff Effect: +':'Эффект баффов: +')+itemPct(v);
 case 'dropChance':return (en?'Drop Chance: +':'Шанс дропа: +')+itemPct(v);
 case 'enchantChance':return (en?'Enchant Chance: +':'Шанс заточки: +')+itemPct(v);
 case 'doubleAttackChance':return (en?'Double Attack Chance: +':'Шанс дабл-атаки: +')+itemPct(v);
 case 'doubleCastChance':return (en?'Double Cast Chance: +':'Шанс двойного каста: +')+itemPct(v);
 case 'dotPower':return (en?'DoT Damage: +':'Урон периодических эффектов: +')+itemPct(v);
 case 'gaugeGainMult':return (en?'Gauge Gain: +':'Заряд шкалы: +')+itemPct(v);
 case 'speedMult':return (en?'Weapon speed: ×':'Скорость оружия: ×')+v.toFixed(2);
 case 'heal':return en?('Restores '+itemNum(v)+' HP.'):('Восстанавливает '+itemNum(v)+' HP.');
 case 'sockets':return (en?'Talisman sockets: ':'Гнёзд под талисманы: ')+itemNum(v);
 case 'pAtkPct':return (en?'P. Attack: +':'Ф. атака: +')+itemPct(v);
 case 'pDefPct':return (en?'P. Defense: +':'Ф. защита: +')+itemPct(v);
 case 'mAtkPct':return (en?'M. Attack: +':'М. атака: +')+itemPct(v);
 case 'atkSpdPct':return (en?'Attack Speed: +':'Скорость атаки: +')+itemPct(v);
 case 'castSpdPct':return (en?'Cast Speed: +':'Скорость каста: +')+itemPct(v);
 case 'bonusXp':return (en?'Bonus XP: +':'Опыт: +')+itemPct(v);
 case 'potionHealFlat':return (en?'Potion Healing: +':'Лечение зелий: +')+itemNum(v);
 case 'cdReductionPct':return (en?'Cooldown Reduction: +':'Перезарядка: −')+itemPct(v);
 case 'allStats':return (en?'All Stats: +':'Все статы: +')+itemNum(v);
 case 'hpRegenFlat':return (en?'HP Regen: +':'Реген HP: +')+itemNum(v)+(en?'/s':'/с');
 case 'critChancePct':return (en?'Crit Chance: +':'Шанс крита: +')+itemPct(v);
 }
 return '';
}
const ITEM_DESC_ORDER=['pAtk','mAtk','pDef','mDef','hp','maxMp','str','agi','end','int','wis','spr','luk','critRating','critPower','critPowerPct','critResist','pPen','mPen','lifesteal','dmgTakenReduction','pveDmgTakenReduction','critDmgTakenReduction','evasion','physSkillPower','magSkillPower','physCdRed','magCdRed','healingEff','buffDuration','buffDurationFlat','buffEffect','debuffResist','dropChance','enchantChance','doubleAttackChance','doubleCastChance','dotPower','gaugeGainMult','speedMult','heal','sockets','pAtkPct','pDefPct','mDefPct','mAtkPct','atkSpdPct','castSpdPct','pveDmgPct','bonusXp','potionHealFlat','cdReductionPct','allStats','hpRegenFlat','critChancePct'];
function itemBonusLines(stats,lang){
 const out=[];
 ITEM_DESC_ORDER.forEach(k=>{if(typeof stats[k]==='number'&&stats[k]){const line=itemStatLine(k,stats[k],lang);if(line)out.push(line)}});
 return out;
}
function enchantBonusText(bonus,lang){
 if(!bonus||!Object.keys(bonus).length)return '';
 return itemBonusLines(bonus,lang).join(', ');
}
/* Строки тултипа заточки: активные бонусы текущего уровня и серый предпросмотр +4…+10 */
function describeEnchantLines(item,lang){
 const l=itemLang(lang);
 const kind=getEnchantKind(item);
 if(!kind)return [];
 const out=[];
 const lvl=getEnchantLevel(item);
 if(lvl>0)out.push({future:false,text:(l==='en'?'Enchant: +':'Заточка: +')+lvl+' / +'+ENCHANT_MAX});
 const flat=getEnchantFlatStats(item);
 itemBonusLines(flat,l).forEach(line=>out.push({future:false,text:(l==='en'?'Enchant bonus: ':'Бонус заточки: ')+line}));
 const tier=getEnchantBonusTier(item);
 if(tier){
  for(let t=4;t<=ENCHANT_MAX;t++){
   const b=tier[t];
   if(!b)continue;
   const text=enchantBonusText(b,l);
   if(!text)continue;
   const future=t>lvl;
   out.push({future:future,text:(future
    ?(l==='en'?'Future +':'Будущий +')
    :(l==='en'?'Threshold +':'Порог +'))+t+': '+text});
  }
 }
 return out;
}
function itemCoreLines(item,lang){
 const l=itemLang(lang);
 const stats=getItemStats(item);
  const lines=itemBonusLines(stats,l);
  const grade=getItemGrade(item);
  if(grade){
   if(grade==='SPECIAL'){
    const req=typeof itemCardReqLevel==='function'?itemCardReqLevel(item):0;
    lines.push(l==='en'?'Special Equipment'+(req>0?' (requires level '+req+')':''):'Особое снаряжение'+(req>0?' (требуется уровень '+req+')':''));
   }else{
    const req=GRADE_LEVELS[grade]||0;
    lines.push(l==='en'?'Grade: '+grade+(req>0?' (requires level '+req+')':' (no level requirement)'):'Грейд: '+grade+(req>0?' (требуется уровень '+req+')':' (без ограничения по уровню)'));
   }
  }
  const wt=getWeaponTypeDef(item);
  if(wt){
   const cm=typeof wt.critMult==='number'?wt.critMult:1;
   const sm=getWeaponTypeSpeedMult(item);
   lines.push((l==='en'?'Weapon type: ':'Тип оружия: ')+(l==='en'?wt.nameEn:wt.name)+' — '+(l==='en'?'crit chance ×':'шанс крита ×')+cm.toFixed(2)+(l==='en'?', attack speed ×':', скорость атаки ×')+sm.toFixed(2));
  }
  if(stats.twoHanded)lines.push(l==='en'?'Two-handed — blocks the Shield / Off-hand slot':'Двуручное — блокирует слот «Щит / левая рука»');
  const at=getArmorTypeDef(item);
  if(at)lines.push((l==='en'?'Armor type: ':'Тип доспеха: ')+(l==='en'?at.nameEn:at.name));
 if(item&&item.quality==='exceptional')lines.push(l==='en'?'Exceptional item: stats +20%.':'Исключительный предмет: характеристики +20%.');
 if(item&&item.setId&&SETS[item.setId]){
  const p=getSetProgress(item.setId);
  const set=p.set;
  lines.push((l==='en'?'Set “':'Сет «')+(l==='en'?set.nameEn:set.name)+'»: '+p.have+'/'+p.total);
  set.items.forEach(id=>{
   const piece=NG_CATALOG[id];
   lines.push((p.owned[id]?'✓ ':'• ')+(l==='en'?(piece?piece.nameEn:id):(piece?piece.name:id)));
  });
  const bonuses=itemBonusLines(set.bonuses||{},l);
  if(!bonuses.length)lines.push(l==='en'?'Set bonus: no transferable bonuses':'Бонус сета: нет переносимых бонусов');
  else bonuses.forEach(b=>lines.push((l==='en'?'Set bonus: ':'Бонус сета: ')+b+(p.active?(l==='en'?' [active]':' [активен]'):(l==='en'?' [requires full set]':' [нужен полный сет]'))));
 }
  return lines;
}
function describeItemLines(item,lang){
 const lines=itemCoreLines(item,lang);
 describeEnchantLines(item,lang).forEach(e=>lines.push(e.text));
 return lines;
}
function escapeItemHtml(line){return String(line).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function itemDescHtml(item,lang){
 let html=itemCoreLines(item,lang).map(line=>'<div>'+escapeItemHtml(line)+'</div>').join('');
 describeEnchantLines(item,lang).forEach(e=>{
  html+='<div'+(e.future?' class="enchant-future"':'')+'>'+escapeItemHtml(e.text)+'</div>';
 });
 return html;
}
function getItemSellPrice(item){
 if(item&&typeof isStackDefId==='function'&&isStackDefId(item.id)){
  const d=getStackDef(item.id);
  return Math.max(1,Math.floor(Number(item.sellPrice)||(d&&d.sellPrice)||5));
 }
 const s=getItemStats(item);
 let sum=(s.pAtk||0)*2+(s.mAtk||0)*2+(s.pDef||0)*2+(s.mDef||0)*2+(s.hp||0)*1.5+(s.critRating||0)+(s.critPower||0)+(s.critResist||0)*2+(s.pPen||0)*2+(s.mPen||0)*2;
 sum+=((s.lifesteal||0)+(s.dmgTakenReduction||0)+(s.physSkillPower||0)+(s.magSkillPower||0)+(s.physCdRed||0)+(s.magCdRed||0)+(s.healingEff||0)+(s.buffDuration||0)+(s.buffEffect||0)+(s.dropChance||0)+(s.enchantChance||0)+(s.doubleAttackChance||0)+(s.doubleCastChance||0)+(s.dotPower||0)+(s.gaugeGainMult||0))*40;
 sum+=(s.buffDurationFlat||0)*10+(s.heal||0)*1.2+(s.sockets||0)*25+(s.bonusXp||0)*500+(s.potionHealFlat||0)*2+(s.cdReductionPct||0)*500+(s.hpRegenFlat||0)*20+(s.critChancePct||0)*500+(s.allStats||0)*40;
 return Math.max(5,Math.floor(sum));
}
function makeExceptionalItem(item){
 const out=JSON.parse(JSON.stringify(item));
 const stats=getItemStats(out);
 const baseId=getItemBaseId(out);
 const scaleKeys=['pAtk','mAtk','pDef','mDef','hp'].concat(ITEM_PRIMARY_KEYS,ITEM_PCT_KEYS,['critRating','critPower','critResist','pPen','mPen','lifesteal','dmgTakenReduction','physSkillPower','magSkillPower','physCdRed','magCdRed','healingEff','buffDuration','buffDurationFlat','buffEffect','dropChance','enchantChance','doubleAttackChance','doubleCastChance','dotPower','gaugeGainMult','bonusXp','potionHealFlat','cdReductionPct','allStats','hpRegenFlat','critChancePct']);
 ITEM_STAT_KEYS.forEach(k=>{delete out[k]});
 ITEM_LEGACY_KEYS.forEach(k=>{delete out[k]});
 scaleKeys.forEach(k=>{if(typeof stats[k]==='number'&&stats[k])stats[k]=Math.max(0.01,Math.round(stats[k]*1.2*100)/100)});
 Object.assign(out,stats);
 out.id=baseId+'_exc';out.baseId=baseId;out.quality='exceptional';
 out.name='✦ '+String(out.name||'').replace(/^✦ /,'').replace(/ \(искл\.\)$/,'')+' (искл.)';
 if(out.nameEn)out.nameEn='✦ '+String(out.nameEn).replace(/^✦ /,'').replace(/ \(exc\.\)$/,'')+' (exc.)';
 return out;
}

/* ============ КАРТОЧКА ПРЕДМЕТА (Lineage 2-style) ============ */
function itemCardEscapeAttr(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function itemCardTier(item){
 if(!item||typeof item!=='object')return 'low';
 if(typeof isMysticItem==='function'&&isMysticItem(item))return 'special';
 if(typeof getItemTier==='function'&&item.tier==null){const t=getItemTier(item);if(t)return t}
 if(typeof CATALOG_TIERS!=='undefined'&&CATALOG_TIERS.indexOf(item.tier)>=0)return item.tier;
 const baseId=(typeof getItemBaseId==='function'?getItemBaseId(item):'')||item.id;
 if(baseId&&typeof NG_CATALOG!=='undefined'&&NG_CATALOG[baseId]&&typeof CATALOG_TIERS!=='undefined'&&CATALOG_TIERS.indexOf(NG_CATALOG[baseId].tier)>=0)return NG_CATALOG[baseId].tier;
 if(item.id&&typeof NG_CATALOG!=='undefined'&&NG_CATALOG[item.id]&&typeof CATALOG_TIERS!=='undefined'&&CATALOG_TIERS.indexOf(NG_CATALOG[item.id].tier)>=0)return NG_CATALOG[item.id].tier;
 return 'low';
}
function itemCardLocalizedName(item,grade){
 const raw=(item&&(item.name||item.nameEn))||'';
 const enName=item&&item.nameEn;
 const lang=itemLang();
 let nm;
 if(lang==='en')nm=enName||(typeof tr==='function'?tr(raw):raw)||raw;
 else nm=(typeof tr==='function'?tr(raw):raw)||raw;
 return nm;
}
function itemCardSlotLabel(item,lang){
 const slot=item&&item.slot;const en=itemLang(lang)==='en';
 if(slot==='ring'||slot==='ring1'||slot==='ring2')return en?'Ring':'Кольцо';
 if(slot==='earring'||slot==='earring1'||slot==='earring2')return en?'Earring':'Серьга';
 if(slot==='amulet')return en?'Amulet':'Амулет';
 const map={
  helmet:['Шлем','Helmet'],mask:['Маска','Mask'],crown:['Венец','Crown'],
  armor:['Нагрудник','Chestplate'],pants:['Нижние доспехи','Leg Armor'],gloves:['Перчатки','Gloves'],
  boots:['Ботинки','Boots'],belt:['Пояс','Belt'],cloak:['Плащ','Cloak'],shoulders:['Наплечники','Shoulders'],
  weapon1:['Оружие I','Weapon I'],weapon2:['Щит / левая рука','Shield / Off-hand'],bracelet:['Браслет','Bracelet'],bracelet1:['Браслет 1','Bracelet 1'],bracelet2:['Браслет 2','Bracelet 2'],pendant:['Подвеска','Pendant'],brooch:['Брошка','Brooch'],gem:['Камень','Gem'],agathion:['Агатион','Agathion'],
  consumable:['Расходник','Consumable'],talisman:['Талисман','Talisman'],scroll:['Свиток заточки','Enchant scroll'],
  crystal:['Кристалл','Crystal'],weapon:['Оружие','Weapon'],material:['Материал','Material'],quest:['Квестовый предмет','Quest item']
 };
 const m=map[slot];
 if(m)return en?m[1]:m[0];
 return slot?String(slot):(en?'Item':'Предмет');
}
function itemCardTypeLine(item,lang){
 if(!item||typeof item!=='object')return '';
 const en=itemLang(lang)==='en';
 const slot=item.slot;
 if(slot==='consumable')return en?'Consumable':'Расходник';
 if(slot==='talisman')return en?'Talisman':'Талисман';
 if(slot==='material')return en?'Material':'Материал';
 if(slot==='quest')return en?'Quest item':'Квестовый предмет';
 if(slot==='scroll'){
  const def=typeof getStackDef==='function'?getStackDef(item.id):null;
  const st=def&&def.scrollType;
  let sub='';
  if(st==='mystic')return en?'Special Equipment Modification Scroll':'Свиток модификации особого снаряжения';
  if(st==='weapon')sub=en?'Weapon':'Оружие';
  else if(st==='armor')sub=en?'Armor':'Броня';
  return (en?'Enchant scroll':'Свиток заточки')+(sub?' / '+sub:'');
 }
 if(slot==='crystal')return en?'Crystal':'Кристалл';
 const isEq=typeof isEquipmentItem==='function'&&isEquipmentItem(item);
 if(isEq){
  if(typeof isShieldItem==='function'&&isShieldItem(item))return (en?'Shield':'Щит')+' / '+(en?'Off-hand':'Левая рука');
  const kind=typeof getEnchantKind==='function'?getEnchantKind(item):null;
  if(kind==='weapon'){
   const wt=typeof getWeaponTypeDef==='function'?getWeaponTypeDef(item):null;
   const tn=wt?(en?(wt.nameEn||wt.name):wt.name):(en?'Weapon':'Оружие');
   return tn+' / '+(item.twoHanded===true?(en?'Two-handed':'Двуручное'):(en?'One-handed':'Одноручное'));
  }
  if(kind==='armor'){
   const at=typeof getArmorTypeDef==='function'?getArmorTypeDef(item):null;
   let an=en?'Armor':'Броня';
   if(at&&at.type==='heavy')an=en?'Heavy Armor':'Тяжёлая броня';
   else if(at&&at.type==='light')an=en?'Light Armor':'Лёгкая броня';
   else if(at&&at.type==='magic')an=en?'Magic Armor':'Магическая броня';
   return an+' / '+itemCardSlotLabel(item,lang);
  }
  if(kind==='jewelry')return (en?'Jewelry':'Бижутерия')+' / '+itemCardSlotLabel(item,lang);
 }
 const wt=typeof getWeaponTypeDef==='function'?getWeaponTypeDef(item):null;
 if(wt)return (en?(wt.nameEn||wt.name):wt.name)+' / '+(item.twoHanded===true?(en?'Two-handed':'Двуручное'):(en?'One-handed':'Одноручное'));
 return itemCardSlotLabel(item,lang);
}
function itemCardReqLevel(item){
 const g=typeof getItemGrade==='function'?getItemGrade(item):null;
 const isEq=typeof isEquipmentItem==='function'&&isEquipmentItem(item);
 if(!g&&!isEq)return null;
 const custom=item&&typeof item.reqLevel==='number'&&item.reqLevel>0?item.reqLevel:0;
 if(custom)return custom;
 const req=g&&typeof GRADE_LEVELS!=='undefined'&&GRADE_LEVELS[g]!=null?GRADE_LEVELS[g]:0;
 return req>0?req:1;
}
function itemCardEnchantBadgeClass(lvl){return lvl<=3?'ench-low':(lvl<=7?'ench-mid':'ench-high')}
function itemCardMainStats(item,lang){
 const l=itemLang(lang);const en=l==='en';
 const kind=typeof getEnchantKind==='function'?getEnchantKind(item):null;
 if(!kind)return [];
 const base=typeof getItemStats==='function'?getItemStats(item):{};
 const flat=typeof getEnchantFlatStats==='function'?getEnchantFlatStats(item):{};
 const labels={pAtk:en?'P. Attack':'Ф. атака',mAtk:en?'M. Attack':'М. атака',pDef:en?'P. Defense':'Ф. защита',mDef:en?'M. Defense':'М. защита',hp:en?'Max HP':'Макс. HP'};
 const allKeys=['pAtk','mAtk','pDef','mDef','hp'];
 const keys=allKeys.filter(k=>(Number(base[k])||0)||(Number(flat[k])||0));
 if(!keys.length)keys.push(kind==='weapon'?'pAtk':(kind==='armor'?'pDef':'mDef'));
 const out=[];
 keys.forEach(k=>{
  const baseVal=Math.round((Number(base[k])||0)*100)/100;
  const gainVal=Math.round((Number(flat[k])||0)*100)/100;
  const total=Math.round((baseVal+gainVal)*100)/100;
  if(!baseVal&&!total)return;
  out.push({key:k,label:labels[k],value:total,base:baseVal,gain:gainVal});
 });
 return out;
}
function itemCardSecondaryStats(item,lang){
 const l=itemLang(lang);
 const kind=typeof getEnchantKind==='function'?getEnchantKind(item):null;
 if(!kind)return [];
 const base=(typeof isMysticItem==='function'&&isMysticItem(item)&&typeof getEffectiveItemStats==='function')?getEffectiveItemStats(item):(typeof getItemStats==='function'?getItemStats(item):{});
 const mainKeys=['pAtk','mAtk','pDef','mDef','hp'];
 const rawBase=typeof getItemStats==='function'?getItemStats(item):{};
 const out=[];
 ITEM_DESC_ORDER.forEach(k=>{
  if(mainKeys.indexOf(k)>=0)return;
  if(typeof base[k]==='number'&&base[k]){
   const line=itemStatLine(k,base[k],l);
   if(line)out.push(line);
  }
 });
 return out;
}
function itemCardWeaponMultLines(item,lang){
 const kind=typeof getEnchantKind==='function'?getEnchantKind(item):null;
 if(kind!=='weapon')return [];
 if(typeof getWeaponTypeDef!=='function'||typeof getWeaponCritMult!=='function'||typeof getWeaponTypeSpeedMult!=='function')return [];
 const def=getWeaponTypeDef(item);
 if(!def)return [];
 const en=itemLang(lang)==='en';
 const typeName=en?(def.nameEn||def.name):def.name;
 const rows=[];
 rows.push({label:(en?'Crit chance':'Шанс крита')+' ('+typeName+')',value:'×'+getWeaponCritMult(item).toFixed(2)});
 rows.push({label:(en?'Attack speed':'Скорость атаки')+' ('+typeName+')',value:'×'+getWeaponTypeSpeedMult(item).toFixed(2)});
 return rows;
}
function itemCardDescLines(item,lang){
 const l=itemLang(lang);const en=l==='en';
 const out=[];
 if(!item||typeof item!=='object')return out;
 if(typeof isStackDefId==='function'&&isStackDefId(item.id)){
  const d=getStackDef(item.id);
  if(d){const t=en?(d.descEn||d.desc):(d.desc||d.descEn);if(t)out.push(t)}
  return out;
 }
 if(item.slot==='material'||item.slot==='quest'){
  const t=en?(item.descEn||item.desc):(item.desc||item.descEn);
  if(t)out.push(t);
  return out;
 }
 if(typeof isEquipmentItem==='function'&&isEquipmentItem(item)){
  const baseStats=typeof getItemStats==='function'?getItemStats(item):{};
  const dupStatLines=new Set(itemBonusLines(baseStats,l));
  const lines=itemCoreLines(item,l);
  let inSet=false;
  lines.forEach(line=>{
   if(/^(Сет «|Set “)/.test(line)){inSet=true;return}
   if(inSet)return;
   if(dupStatLines.has(line))return;
   if(/^(Грейд:|Grade:|Заточка:|Enchant:|Бонус заточки:|Enchant bonus:|Тип оружия:|Weapon type:|Тип доспеха:|Armor type:)/.test(line))return;
   out.push(line);
  });
  const t=en?(item.descEn||item.desc):(item.desc||item.descEn);
  if(t&&out.indexOf(t)<0)out.push(t);
  return out;
 }
 const stats=typeof getItemStats==='function'?getItemStats(item):{};
 itemBonusLines(stats,l).forEach(line=>out.push(line));
 const t=en?(item.descEn||item.desc):(item.desc||item.descEn);
 if(t&&out.indexOf(t)<0)out.push(t);
 return out;
}
function itemCardEnchantSectionHtml(item,lang){
 const l=itemLang(lang);const en=l==='en';
 if(typeof getEnchantBonusTier!=='function'||!item||typeof isEquipmentItem!=='function'||!isEquipmentItem(item))return '';
 const rowsTable=typeof getMysticTableRows==='function'?getMysticTableRows(item):null;
 if(rowsTable){
  const lvl=typeof getEnchantLevel==='function'?getEnchantLevel(item):0;
  const rows=[];
  if(isMysticContainerSlot(item.slot)){
   const cap=getContainerSocketCapacity(item);
   rows.push('<div class="item-card-ench-row active"><span class="ic-ench-lvl">'+(en?'Cells: ':'Ячеек: ')+cap+' / 7</span><span>'+escapeItemHtml(en?'Gem/talisman/agathion capacity at current enchant':'Ёмкость вставок на текущей заточке')+'</span></div>');
  }
  for(let t=1;t<=ENCHANT_MAX;t++){
   const r=rowsTable[t];if(!r)continue;
   const lines=itemBonusLines(r,l);
   const text=lines.join(', ');if(!text)continue;
   const active=t<=lvl;
   rows.push('<div class="item-card-ench-row'+(active?' active':' future')+'"><span class="ic-ench-lvl">+'+t+'</span><span>'+escapeItemHtml(text)+'</span></div>');
  }
  return '<div class="item-card-section item-card-enchant">'+
   '<div class="item-card-section-title"><span>'+(en?'Enchant Effects':'Эффект модификации')+'</span>'+(lvl>0?'<span class="ic-ench-cur">+'+lvl+' / +'+ENCHANT_MAX+'</span>':'')+'</div>'+
   '<div class="item-card-ench-list">'+rows.join('')+'</div>'+
   '</div>';
 }
 const tier=getEnchantBonusTier(item);
 if(!tier)return '';
 const lvl=typeof getEnchantLevel==='function'?getEnchantLevel(item):0;
 const rows=[];
 for(let t=4;t<=ENCHANT_MAX;t++){
  const b=tier[t];if(!b)continue;
  const text=enchantBonusText(b,l);
  if(!text)continue;
  const active=t<=lvl;
  rows.push('<div class="item-card-ench-row'+(active?' active':' future')+'"><span class="ic-ench-lvl">+'+t+'</span><span>'+escapeItemHtml(text)+'</span></div>');
 }
 if(!rows.length)return '';
 return '<div class="item-card-section item-card-enchant">'+
  '<div class="item-card-section-title"><span>'+(en?'Enchant Effects':'Эффект модификации')+'</span>'+(lvl>0?'<span class="ic-ench-cur">+'+lvl+' / +'+ENCHANT_MAX+'</span>':'')+'</div>'+
  '<div class="item-card-ench-list">'+rows.join('')+'</div>'+
  '</div>';
}
let itemCardSetCollapsed=false;
function itemCardSetSectionHtml(item,lang){
 const l=itemLang(lang);const en=l==='en';
 if(!item||!item.setId||typeof SETS==='undefined'||!SETS[item.setId])return '';
 if(typeof getSetProgress!=='function')return '';
 const p=getSetProgress(item.setId);
 if(!p||!p.set)return '';
 const set=p.set;
 const setName=en?(set.nameEn||set.name):(set.name||set.nameEn||'');
 const collapsed=typeof itemCardSetCollapsed!=='undefined'&&itemCardSetCollapsed;
 let html='<div class="item-card-section item-card-set'+(collapsed?' collapsed':'')+'">';
 html+='<button type="button" class="item-card-section-title item-card-set-toggle" data-card-toggle="set" aria-expanded="'+(collapsed?'false':'true')+'"><span>'+(en?'Set Bonus':'Бонус комплекта')+' ('+p.have+'/'+p.total+')</span><span class="ic-set-name">'+escapeItemHtml(setName)+'</span></button>';
 html+='<div class="item-card-set-pieces">';
 set.items.forEach(id=>{
  const piece=typeof NG_CATALOG!=='undefined'?NG_CATALOG[id]:null;
  const nm=piece?(en?(piece.nameEn||piece.name):(piece.name||piece.nameEn)):id;
  const owned=!!(p.owned&&p.owned[id]);
  html+='<div class="item-card-set-piece '+(owned?'owned':'missing')+'"><span class="ic-set-mark">'+(owned?'✓':'○')+'</span><span>'+escapeItemHtml(nm)+'</span></div>';
 });
 html+='</div>';
 const bonuses=itemBonusLines(set.bonuses||{},l);
 const bonusText=bonuses.length?bonuses.join(', '):(en?'No transferable bonuses':'Нет переносимых бонусов');
 html+='<div class="item-card-set-bonus'+(p.active?' active':'')+'"><span class="ic-set-bonus-label">'+(en?'Full set: ':'Полный сет: ')+'</span>'+escapeItemHtml(bonusText)+'</div>';
 html+='</div>';
 return html;
}
function buildItemCardHtml(data){
 data=data||{};
 itemCardSetCollapsed=false;
 const item=data.item||{};
 const lang=itemLang();
 const en=lang==='en';
 const grade=data.grade!==undefined?data.grade:(typeof getItemGrade==='function'?getItemGrade(item):null);
 const tier=data.tier||itemCardTier(item);
 const enchantLvl=data.enchant!=null?data.enchant:(typeof getEnchantLevel==='function'?getEnchantLevel(item):0);
 const name=data.name!=null?data.name:itemCardLocalizedName(item,grade);
 const typeLine=data.typeLine!=null?data.typeLine:itemCardTypeLine(item,lang);
 const reqLevel=data.reqLevel!==undefined?data.reqLevel:itemCardReqLevel(item);
 const mainStats=itemCardMainStats(item,lang);
 const weaponMults=itemCardWeaponMultLines(item,lang);
 const secondary=itemCardSecondaryStats(item,lang);
 const descLines=data.descLines||itemCardDescLines(item,lang);
 const buttons=Array.isArray(data.buttons)?data.buttons:[];
 const reason=buttons.map(b=>b.disabled&&b.reason?b.reason:'').filter(Boolean)[0]||data.reason||'';
 let html='<div class="item-card tier-'+escapeItemHtml(tier)+'">';
 /* фиксированная шапка */
 html+='<div class="item-card-head skill-modal-head">';
 html+='<div class="item-card-icon-box">'+iconWithGradeHtml(item.icon||'',null,'item-card-icon',{item:item,badge:false})+'</div>';
 html+='<div class="item-card-head-main">';
 html+='<div class="item-card-name skill-modal-title">'+
  (enchantLvl>0?'<span class="item-card-ench '+itemCardEnchantBadgeClass(enchantLvl)+'">+'+enchantLvl+'</span> ':'')+
  escapeItemHtml(name)+'</div>';
 let sub=escapeItemHtml(typeLine||'');
 if(reqLevel!=null)sub+=(sub?' <span class="item-card-sub-sep">•</span> ':'')+'<span class="item-card-req">'+escapeItemHtml((en?'Lv. ':'Ур. ')+reqLevel+'+')+'</span>';
 if(data.subtitle)sub+=(sub?' <span class="item-card-sub-sep">•</span> ':'')+escapeItemHtml(data.subtitle);
 if(!sub)sub='&nbsp;';
 html+='<div class="item-card-sub skill-modal-sub">'+sub+'</div>';
 html+='</div>';
 html+='<div class="item-card-head-side">';
 if(grade&&grade!=='SPECIAL')html+='<span class="item-card-head-grade grade-'+String(grade).toLowerCase()+'">['+escapeItemHtml(grade)+']</span>';
 html+='<button type="button" class="item-card-close" data-card-action="close" aria-label="'+itemCardEscapeAttr(en?'Close':'Закрыть')+'">✕</button>';
 html+='</div></div>';
 /* прокручиваемое тело */
 html+='<div class="item-card-body">';
 if(mainStats.length){
  html+='<div class="item-card-main-stats">';
  mainStats.forEach(s=>{
   html+='<div class="item-card-main-stat" data-stat="'+s.key+'"><span class="icms-label">'+escapeItemHtml(s.label)+':</span> <span class="icms-value">'+itemNum(s.value)+'</span>';
   if(s.gain)html+=' <span class="icms-break">('+itemNum(s.base)+' +'+itemNum(s.gain)+')</span>';
   html+='</div>';
  });
  html+='</div>';
 }
 if(weaponMults.length){
  html+='<div class="item-card-weapon-mults">';
  weaponMults.forEach(row=>{
   html+='<div class="item-card-weapon-mult"><span class="icwm-label">'+escapeItemHtml(row.label)+':</span><span class="icwm-value">'+escapeItemHtml(row.value)+'</span></div>';
  });
  html+='</div>';
 }
 if(secondary.length){
  html+='<div class="item-card-substats">';
  secondary.forEach(line=>{
   const idx=line.indexOf(': ');
   const label=idx>=0?line.slice(0,idx+1):line;
   const val=idx>=0?line.slice(idx+2):'';
   html+='<div class="item-card-substat"><span class="ics-label">'+escapeItemHtml(label)+'</span>'+(val?'<span class="ics-value">'+escapeItemHtml(val)+'</span>':'')+'</div>';
  });
  html+='</div>';
 }
 if(descLines&&descLines.length){
  html+='<div class="item-card-desc">'+descLines.map(line=>'<div>'+escapeItemHtml(line)+'</div>').join('')+'</div>';
 }
 if(data.extraHtml)html+=data.extraHtml;
 html+=itemCardEnchantSectionHtml(item,lang);
 html+=itemCardSetSectionHtml(item,lang);
 html+='</div>';
 /* фиксированный подвал */
 html+='<div class="item-card-foot">';
 if(data.priceLabel!=null&&data.priceValue!=null){
  html+='<div class="item-card-price"><span>'+escapeItemHtml(data.priceLabel)+'</span><span class="item-card-price-val">'+COIN_ICON+' '+escapeItemHtml(String(data.priceValue))+'</span></div>';
 }
 if(reason)html+='<div class="item-card-reason">'+escapeItemHtml(reason)+'</div>';
 if(buttons.length){
  html+='<div class="item-card-buttons">';
  buttons.forEach(b=>{
   html+='<button type="button" class="item-card-btn '+(b.primary?'primary':'secondary')+'" data-card-action="'+itemCardEscapeAttr(b.action||'')+'"'+(b.disabled?' disabled':'')+(b.reason?' title="'+itemCardEscapeAttr(b.reason)+'"':'')+'>'+escapeItemHtml(b.label)+'</button>';
  });
  html+='</div>';
 }
 html+='</div>';
 html+='</div>';
 return html;
}
