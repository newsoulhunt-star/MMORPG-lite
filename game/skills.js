/* game/skills.js — активные/пассивные умения и изучение за золото. */
/* ============ CLASS / SKILLS ============ */
function getActiveSkill(skillId){
const cls=getClassDef();
if(!cls)return null;
return cls.active.find(s=>s.id===skillId)||null;
}
function getActiveEffectText(sk,lv){
if(lv<1)lv=1;
const b=lv-1;
switch(sk.type){
case 'attack':case 'heavy':case 'lifesteal_attack':{
const mult=(sk.baseMult||1)+b*(sk.perLvl||0.06);
let s=L('Урон: ×','Damage: ×')+mult.toFixed(2);
if(sk.critBonusPerLvl)s+=', '+L('Крит','Crit')+': +'+(b*sk.critBonusPerLvl).toFixed(1)+'%';
if(sk.lifestealBase){const ls=(sk.lifestealBase+b*(sk.lifestealPerLvl||0))*100;s+=', '+L('Вампиризм','Lifesteal')+': '+Math.round(ls)+'%'}
if(sk.dot){const dp=((sk.dot.basePct||0)+b*(sk.dot.perLvl||0))*100;s+=', '+L('DoT','DoT')+': '+Math.round(dp)+L('% атаки/с','% attack/s')}
if(sk.debuff){const db=Math.round(((sk.debuff.basePct||0)+b*(sk.debuff.perLvl||0))*100);s+=', '+L(sk.debuff.stat==='mDef'?'М. защита':'Ф. защита',sk.debuff.stat==='mDef'?'M. Defense':'P. Defense')+' −'+db+'%'}
if(sk.mark){s+=', '+L('Метка','Mark')+': +'+Math.round((sk.mark.pct||0)*100)+'%'}
if(sk.executeUnderPct)s+=', '+L('Добивание','Execute')+': +'+Math.round(((sk.executeMult||1.5)-1)*100)+'% '+L('ниже','below')+' '+Math.round(sk.executeUnderPct*100)+'% HP';
if(sk.alwaysCritVsBleeding)s+=', '+L('крит по кровоточащим','crit vs bleeding');
if(sk.alwaysCritVsMarked)s+=', '+L('крит по меченым','crit vs marked');
if(sk.alwaysCritVsPoisoned)s+=', '+L('крит по отравленным','crit vs poisoned');
if(sk.alwaysCritVsTrapped)s+=', '+L('крит в капкане','crit vs trapped');
if(sk.bleedBonusPct)s+=', '+L('по кровоточащим +','vs bleeding +')+Math.round(sk.bleedBonusPct*100)+'%';
if(sk.trappedBonusPct)s+=', '+L('по цели в капкане +','vs trapped +')+Math.round(sk.trappedBonusPct*100)+'%';
if(sk.fullHpBonusPct)s+=', '+L('по цели с полным HP +','vs full HP +')+Math.round(sk.fullHpBonusPct*100)+'%';
if(sk.triggerBleedTick)s+=', '+L('тик кровотечений +','bleed tick +')+Math.round((sk.extendBleedMs||0)/1000)+L(' с',' s');
if(sk.triggerPoisonTick)s+=', '+L('тик яда +','poison tick +')+Math.round((sk.extendPoisonMs||0)/1000)+L(' с',' s')+(sk.poisonMaxDurationMs?L(' (до ',' (max ')+Math.round(sk.poisonMaxDurationMs/1000)+L(' с)',' s)'):'');
if(sk.trapDurationMs||sk.trapDefShred){
 if(sk.trapDefShred)s+=', '+L('капкан: Ф. защита −','snare: P. Defense −')+Math.round(sk.trapDefShred*100)+'%';
 if(sk.trapSlowPct)s+=', '+L('скорость атаки −','attack speed −')+Math.round(sk.trapSlowPct*100)+'%';
 if(sk.trapExplodePct)s+=', '+L('взрыв ','blast ')+Math.round(sk.trapExplodePct*100)+'%';
 if(sk.trapDurationMs)s+=' '+L('на','for')+' '+Math.round(sk.trapDurationMs/1000)+L(' с',' s');
}
if(sk.multiHits){
 s+=', '+L('залп ×','volley ×')+sk.multiHits+(sk.multiSecondMult?L(' (вторая стрела ',' (second arrow ')+Math.round(sk.multiSecondMult*100)+'%)':'');
 if(sk.multishotCritCdRedSec||sk.multishotPoisonCdRedSec)s+=', '+L('крит/яд: КД −','crit/poison: CD −')+Math.max(sk.multishotCritCdRedSec||0,sk.multishotPoisonCdRedSec||0)+L(' с',' s');
}
if(sk.consumeMark)s+=', '+L('по метке +','vs marked +')+Math.round((sk.consumeMarkDmgPct||0)*100)+'%, '+L('снимает метку','consumes mark')+(sk.consumeMarkCdRedSec?', '+L('КД −','CD −')+sk.consumeMarkCdRedSec+L(' с',' s'):'');
if(sk.bleedRefundSkillId)s+=', '+L('по кровоточащим КД −','vs bleeding CD −')+(sk.bleedRefundSec||0)+L(' с',' s');
if(sk.alwaysCrit)s+=', '+L('всегда крит','always crit');
return s;
}
case 'block':case 'evade':return L('Блок: ','Block: ')+Math.round(Math.min(0.9,(sk.blockBase||0.5)+b*(sk.blockPerLvl||0.02))*100)+L('% урона','% damage');
case 'guard':return L('Блок ','Block ')+Math.round(Math.min(0.9,(sk.blockBase||0.4)+b*(sk.blockPerLvl||0.02))*100)+L('%, лечит ','%, heals ')+Math.round(((sk.healBase||0.08)+b*(sk.healPerLvl||0.015))*100)+'% HP';
case 'buff':return L('Следующая атака ×','Next attack ×')+((sk.buffBase||1.5)+b*(sk.buffPerLvl||0.05)).toFixed(2);
default:return tr(sk.desc);
}
}
function getPassiveEffectText(sk,lv){
const parts=[];
const add=(v,txt)=>{if(v)parts.push((v>0?'+':'')+v+txt)};
const num=v=>Number((Math.round(v*100)/100).toString());
if(sk.bowMastery)parts.push(L('с луком','with bow'));
if(sk.pAtkFlat)add(num(sk.pAtkFlat),' '+L('Ф. атака','P. Attack'));
if(sk.mAtkFlat)add(num(sk.mAtkFlat),' '+L('М. атака','M. Attack'));
if(sk.pDefFlat)add(num(sk.pDefFlat),' '+L('Ф. защита','P. Defense'));
if(sk.mDefFlat)add(num(sk.mDefFlat),' '+L('М. защита','M. Defense'));
if(sk.hp)add(num(sk.hp),' HP');
if(sk.critRating)add(num(sk.critRating/10),'% '+L('Крит','Crit'));
if(sk.critResist)add(num(sk.critResist),' '+L('сопрот. криту','crit resist'));
if(sk.dmgTakenReduction)add(num(sk.dmgTakenReduction*100),'% '+L('снижение урона','damage reduction'));
if(sk.lifesteal)add(num(sk.lifesteal*100),'% '+L('Вампиризм','Lifesteal'));
if(sk.pPen)add(num(sk.pPen),' '+L('Ф. пробивание','P. Penetration'));
if(sk.mPen)add(num(sk.mPen),' '+L('М. пробивание','M. Penetration'));
if(sk.physSkillPower)add(num(sk.physSkillPower*100),'% '+L('мощность физ. умений','phys. skill power'));
if(sk.magSkillPower)add(num(sk.magSkillPower*100),'% '+L('мощность маг. умений','magic skill power'));
if(sk.healingEff)add(num(sk.healingEff*100),'% '+L('эффект лечения','healing effect'));
if(sk.buffDuration)add(num(sk.buffDuration*100),'% '+L('длит. баффов','buff duration'));
if(sk.buffDurationFlat)add(num(sk.buffDurationFlat),L('с','s')+' '+L('длит. баффов','buff duration'));
if(sk.buffEffect)add(num(sk.buffEffect*100),'% '+L('эффект баффов','buff effect'));
if(sk.debuffResist)add(num(sk.debuffResist*100),'% '+L('сопрот. дебаффам','debuff resist'));
if(sk.dropChance)add(num(sk.dropChance*100),'% '+L('шанс дропа','drop chance'));
if(sk.enchantChance)add(num(sk.enchantChance*100),'% '+L('шанс заточки','enchant chance'));
if(sk.doubleAttackChance)add(num(sk.doubleAttackChance*100),'% '+L('дабл-атака','double attack'));
if(sk.doubleCastChance)add(num(sk.doubleCastChance*100),'% '+L('двойной каст','double cast'));
if(sk.dotPower)add(num(sk.dotPower*100),'% '+L('урон периодических эффектов','DoT damage'));
if(sk.critPowerPct)add(num(sk.critPowerPct*100),'% '+L('крит. урон','crit damage'));
if(sk.firstStrikeDmgPct)add(num(sk.firstStrikeDmgPct*100),'% '+L('первый удар','first strike'));
if(sk.gaugeGain)add(num(sk.gaugeGain*100),'% '+L('заряд шкалы','gauge charge'));
if(sk.pAtkFlatPerLvl)add(num(sk.pAtkFlatPerLvl*lv),' '+L('Ф. атака','P. Attack'));
if(sk.mAtkFlatPerLvl)add(num(sk.mAtkFlatPerLvl*lv),' '+L('М. атака','M. Attack'));
if(sk.pDefFlatPerLvl)add(num(sk.pDefFlatPerLvl*lv),' '+L('Ф. защита','P. Defense'));
if(sk.mDefFlatPerLvl)add(num(sk.mDefFlatPerLvl*lv),' '+L('М. защита','M. Defense'));
if(sk.hpPerLvl)add(num(sk.hpPerLvl*lv),' HP');
if(sk.critRatingPerLvl)add(num(sk.critRatingPerLvl*lv/10),'% '+L('Крит','Crit'));
if(sk.critResistPerLvl)add(num(sk.critResistPerLvl*lv),'% '+L('сопрот. криту','crit resist'));
if(sk.dmgTakenReductionPerLvl)add(num(sk.dmgTakenReductionPerLvl*lv*100),'% '+L('снижение урона','damage reduction'));
if(sk.lifestealPerLvl)add(num(sk.lifestealPerLvl*lv*100),'% '+L('Вампиризм','Lifesteal'));
if(sk.pPenPerLvl)add(num(sk.pPenPerLvl*lv),' '+L('Ф. пробивание','P. Penetration'));
if(sk.mPenPerLvl)add(num(sk.mPenPerLvl*lv),' '+L('М. пробивание','M. Penetration'));
if(sk.physSkillPowerPerLvl)add(num(sk.physSkillPowerPerLvl*lv*100),'% '+L('мощность физ. умений','phys. skill power'));
if(sk.magSkillPowerPerLvl)add(num(sk.magSkillPowerPerLvl*lv*100),'% '+L('мощность маг. умений','magic skill power'));
if(sk.physCdRedPerLvl)add(num(sk.physCdRedPerLvl*lv*100),'% '+L('сниж. КД физ. умений','phys. skill CD'));
if(sk.magCdRedPerLvl)add(num(sk.magCdRedPerLvl*lv*100),'% '+L('сниж. КД маг. умений','magic skill CD'));
if(sk.healingEffPerLvl)add(num(sk.healingEffPerLvl*lv*100),'% '+L('эффект лечения','healing effect'));
if(sk.buffDurationPerLvl)add(num(sk.buffDurationPerLvl*lv*100),'% '+L('длит. баффов','buff duration'));
if(sk.buffDurationFlatPerLvl)add(num(sk.buffDurationFlatPerLvl*lv),L('с','s')+' '+L('длит. баффов','buff duration'));
if(sk.buffEffectPerLvl)add(num(sk.buffEffectPerLvl*lv*100),'% '+L('эффект баффов','buff effect'));
if(sk.debuffResistPerLvl)add(num(sk.debuffResistPerLvl*lv*100),'% '+L('сопрот. дебаффам','debuff resist'));
if(sk.dropChancePerLvl)add(num(sk.dropChancePerLvl*lv*100),'% '+L('шанс дропа','drop chance'));
if(sk.enchantChancePerLvl)add(num(sk.enchantChancePerLvl*lv*100),'% '+L('шанс заточки','enchant chance'));
if(sk.doubleAttackPerLvl)add(num(sk.doubleAttackPerLvl*lv*100),'% '+L('дабл-атака','double attack'));
if(sk.doubleCastPerLvl)add(num(sk.doubleCastPerLvl*lv*100),'% '+L('двойной каст','double cast'));
if(sk.dotPowerPerLvl)add(num(sk.dotPowerPerLvl*lv*100),'% '+L('урон периодических эффектов','DoT damage'));
if(sk.critPowerPctPerLvl)add(num(sk.critPowerPctPerLvl*lv*100),'% '+L('крит. урон','crit damage'));
if(sk.gaugeGainPerLvl)add(num(sk.gaugeGainPerLvl*lv*100),'% '+L('заряд шкалы','gauge charge'));
if(sk.pAtkPctPerLvl)add(num(sk.pAtkPctPerLvl*lv*100),'% '+L('Ф. атака','P. Attack'));
if(sk.hpPctPerLvl)add(num(sk.hpPctPerLvl*lv*100),'% HP');
if(sk.pveDmgPctPerLvl)add(num(sk.pveDmgPctPerLvl*lv*100),'% '+L('весь урон','all damage'));
if(sk.bleedPowerPerLvl)add(num(sk.bleedPowerPerLvl*lv*100),'% '+L('сила кровотечений','bleed power'));
if(sk.bleedDurationPerLvl)add(num(sk.bleedDurationPerLvl*lv*100),'% '+L('длит. кровотечений','bleed duration'));
if(sk.firstStrikeDmgPctPerLvl)add(num(sk.firstStrikeDmgPctPerLvl*lv*100),'% '+L('первый удар','first strike'));
if(sk.poisonPowerPerLvl)add(num(sk.poisonPowerPerLvl*lv*100),'% '+L('сила ядов','poison power'));
if(sk.poisonDurationPerLvl)add(num(sk.poisonDurationPerLvl*lv*100),'% '+L('длит. ядов','poison duration'));
if(sk.poisonGauge||sk.poisonGaugePerLvl)add(num((sk.poisonGauge||0)+(sk.poisonGaugePerLvl||0)*lv),L(' шкалы за тик яда',' gauge per poison tick'));
if(sk.bowAtkSpdPerLvl)add(num(sk.bowAtkSpdPerLvl*lv*100),'% '+L('скорость атаки с луком','bow attack speed'));
if(sk.poisonedDmgPctPerLvl)add(num(sk.poisonedDmgPctPerLvl*lv*100),'% '+L('урон по отравленным','damage vs poisoned'));
if(sk.debuffedDmgPctPerLvl)add(num(sk.debuffedDmgPctPerLvl*lv*100),'% '+L('урон по ослабленным','damage vs debuffed'));
if(sk.lowHpDmgUnder50PerLvl)add(num(sk.lowHpDmgUnder50PerLvl*lv*100),'% '+L('урон по целям <50% HP','damage vs targets <50% HP'));
if(sk.lowHpDmgUnder25PerLvl)add(num(sk.lowHpDmgUnder25PerLvl*lv*100),'% '+L('урон по целям <25% HP','damage vs targets <25% HP'));
if(sk.dualWieldAtkSpdPct||sk.dualWieldAtkSpdPctPerLvl)add(num(((sk.dualWieldAtkSpdPct||0)+(sk.dualWieldAtkSpdPctPerLvl||0)*lv)*100),'% '+L('скорость атаки','attack speed'));
if(sk.dualWieldCritPowerPct||sk.dualWieldCritPowerPctPerLvl)add(num(((sk.dualWieldCritPowerPct||0)+(sk.dualWieldCritPowerPctPerLvl||0)*lv)*100),'% '+L('сила крита','crit power'));
if(sk.dualWieldPAtkPct||sk.dualWieldPAtkPctPerLvl)add(num(((sk.dualWieldPAtkPct||0)+(sk.dualWieldPAtkPctPerLvl||0)*lv)*100),'% '+L('Ф. атака','P. Attack'));
if(sk.dualWieldDoubleAttack||sk.dualWieldDoubleAttackPerLvl)add(num(((sk.dualWieldDoubleAttack||0)+(sk.dualWieldDoubleAttackPerLvl||0)*lv)*100),'% '+L('дабл-атака','double attack'));
if(sk.dualWield)parts.push(L('двойное владение','dual wield'));
if(parts.length)return parts.join(', ');
return tr(sk.desc);
}
function unlockOrUpgradeSkill(skillId){
const cls=getClassDef();
if(!cls||(!cls.active.some(s=>s.id===skillId)&&!cls.passive.some(s=>s.id===skillId)))return false;
const lv=state.skills[skillId]||0;
if(lv>=10){showToast(L('Максимальный уровень','Maximum level'));return false}
const cost=getSkillGoldCost(skillId,lv+1);
if((state.credits||0)<cost){
 showToast(L('Недостаточно золота: нужно ','Not enough gold: need ')+cost+L(' золота',' gold'),'error');
 return false;
}
state.credits-=cost;
state.skills[skillId]=lv+1;
saveState();
renderAll();
return true;
}
