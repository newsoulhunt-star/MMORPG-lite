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
 }
 return '';
}
const ITEM_DESC_ORDER=['pAtk','mAtk','pDef','mDef','hp','maxMp','str','agi','end','int','wis','spr','luk','critRating','critPower','critPowerPct','critResist','pPen','mPen','lifesteal','dmgTakenReduction','pveDmgTakenReduction','critDmgTakenReduction','evasion','physSkillPower','magSkillPower','physCdRed','magCdRed','healingEff','buffDuration','buffDurationFlat','buffEffect','debuffResist','dropChance','enchantChance','doubleAttackChance','doubleCastChance','dotPower','gaugeGainMult','speedMult','heal','sockets','pAtkPct','pDefPct','mDefPct','mAtkPct','atkSpdPct','castSpdPct','pveDmgPct'];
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
 out.push({future:false,text:(l==='en'?'Enchant: +':'Заточка: +')+lvl+' / +'+ENCHANT_MAX});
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
   const req=GRADE_LEVELS[grade]||0;
   lines.push(l==='en'?'Grade: '+grade+(req>0?' (requires level '+req+')':' (no level requirement)'):'Грейд: '+grade+(req>0?' (требуется уровень '+req+')':' (без ограничения по уровню)'));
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
 sum+=(s.buffDurationFlat||0)*10+(s.heal||0)*1.2+(s.sockets||0)*25;
 return Math.max(5,Math.floor(sum));
}
function makeExceptionalItem(item){
 const out=JSON.parse(JSON.stringify(item));
 const stats=getItemStats(out);
 const baseId=getItemBaseId(out);
 const scaleKeys=['pAtk','mAtk','pDef','mDef','hp'].concat(ITEM_PRIMARY_KEYS,ITEM_PCT_KEYS,['critRating','critPower','critResist','pPen','mPen','lifesteal','dmgTakenReduction','physSkillPower','magSkillPower','physCdRed','magCdRed','healingEff','buffDuration','buffDurationFlat','buffEffect','dropChance','enchantChance','doubleAttackChance','doubleCastChance','dotPower','gaugeGainMult']);
 ITEM_STAT_KEYS.forEach(k=>{delete out[k]});
 ITEM_LEGACY_KEYS.forEach(k=>{delete out[k]});
 scaleKeys.forEach(k=>{if(typeof stats[k]==='number'&&stats[k])stats[k]=Math.max(0.01,Math.round(stats[k]*1.2*100)/100)});
 Object.assign(out,stats);
 out.id=baseId+'_exc';out.baseId=baseId;out.quality='exceptional';
 out.name='✦ '+String(out.name||'').replace(/^✦ /,'').replace(/ \(искл\.\)$/,'')+' (искл.)';
 if(out.nameEn)out.nameEn='✦ '+String(out.nameEn).replace(/^✦ /,'').replace(/ \(exc\.\)$/,'')+' (exc.)';
 return out;
}
