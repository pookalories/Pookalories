import type { Profile, WeightEntry } from '../types';

export type WeightGoalSetup = {
  ageYears:number; sex:'female'|'male'|'other'; heightCm:number; weightKg:number; activityFactor:number;
  goalWeightKg:number; goalMode:'pace'|'date'; lossRateKgPerWeek:number; goalDate:string;
};

type DailyTargets = { bmr:number; tdee:number; calorieGoal:number; dailyDeficit:number };

export function hasValidWeightGoalInputs(profile: Pick<Profile, 'weightGoalAgeYears'|'weightGoalSex'|'weightGoalHeightCm'|'weightGoalActivityFactor'>): boolean {
  const { weightGoalAgeYears: age, weightGoalSex: sex, weightGoalHeightCm: height, weightGoalActivityFactor: activity } = profile;
  return typeof age === 'number' && Number.isFinite(age) && age >= 18 && age <= 100
    && typeof height === 'number' && Number.isFinite(height) && height >= 130 && height <= 230
    && Boolean(sex) && ['female','male','other'].includes(sex as string)
    && typeof activity === 'number' && [1.2,1.375,1.55,1.725,1.9].includes(activity);
}

export function estimateWeightTargets(profile: Profile, currentWeightKg: number, referenceDate = new Date()) {
  const age=profile.weightGoalAgeYears, height=profile.weightGoalHeightCm;
  const sex=profile.weightGoalSex, activity=profile.weightGoalActivityFactor;
  if (!hasValidWeightGoalInputs(profile)) {
    throw new Error('Für die persönliche Prognose fehlen gültige Angaben zu Alter, Geschlecht, Größe oder Aktivität.');
  }
  const calculateDailyTargets = (weightKg:number, requestedRateKgPerWeek:number):DailyTargets => {
    const base=10*weightKg+6.25*height!-5*age!;
    const bmr=base+(sex==='female'?-161:sex==='male'?5:-78);
    const tdee=bmr*activity!;
    const safeRate=Math.min(requestedRateKgPerWeek,weightKg*0.0075);
    const requestedDeficit=safeRate*7700/7;
    const dailyDeficit=Math.max(0,Math.min(tdee*0.2,requestedDeficit,tdee-bmr));
    const calorieGoal=Math.max(Math.round(bmr),Math.round(tdee-dailyDeficit));
    return {bmr:Math.round(bmr),tdee:Math.round(tdee),calorieGoal,dailyDeficit:Math.max(0,tdee-calorieGoal)};
  };

  const goalWeight=profile.weightGoalKg ?? 0;
  let requestedRate=profile.weightGoalLossRateKgPerWeek ?? 0.4;
  let daysAvailable:number|null=null;
  if(profile.weightGoalMode==='date'&&profile.weightGoalDate&&goalWeight>0){
    const target=new Date(profile.weightGoalDate+'T12:00:00');
    daysAvailable=Math.max(1,Math.ceil((target.getTime()-referenceDate.getTime())/86400000));
    requestedRate=Math.max(0,(currentWeightKg-goalWeight)/daysAvailable*7);
  }

  const today=calculateDailyTargets(currentWeightKg,requestedRate);
  const actualRateKgPerWeek=today.dailyDeficit*7/7700;
  let simulatedWeight=currentWeightKg;
  let daysToGoal:number|null=null;
  if(goalWeight>0&&currentWeightKg>goalWeight){
    for(let day=1;day<=3650;day++){
      const daily=calculateDailyTargets(simulatedWeight,requestedRate);
      simulatedWeight=Math.max(goalWeight,simulatedWeight-daily.dailyDeficit/7700);
      if(simulatedWeight<=goalWeight+0.001){daysToGoal=day;break;}
      if(daily.dailyDeficit<=0) break;
    }
  } else if(goalWeight>0&&currentWeightKg<=goalWeight) {
    daysToGoal=0;
  }

  const goalDateAchievable = daysAvailable === null || goalWeight <= 0 || currentWeightKg <= goalWeight
    ? null
    : daysToGoal !== null && daysToGoal <= daysAvailable;
  const rateWasCapped = daysAvailable !== null && goalWeight > 0 && currentWeightKg > goalWeight
    ? goalDateAchievable !== true
    : requestedRate > actualRateKgPerWeek + 0.01;
  const protein=Math.round(currentWeightKg*1.4), fat=Math.round(today.calorieGoal*0.3/9);
  const carbs=Math.max(0,Math.round((today.calorieGoal-protein*4-fat*9)/4));
  return {
    bmr:today.bmr,tdee:today.tdee,calorieGoal:today.calorieGoal,
    proteinGoalG:protein,fatGoalG:fat,carbsGoalG:carbs,
    weeklyDeficitGoalKcal:Math.round(today.dailyDeficit*7),
    safeRateKgPerWeek:actualRateKgPerWeek,requestedRateKgPerWeek:requestedRate,
    daysToGoal,rateWasCapped,
    goalDateAchievable,
    daysAvailable,
  };
}

export function getWeightTrend(weights: WeightEntry[], fallback: number) {
  const byDate = new Map<string,WeightEntry>();
  for (const item of [...weights].sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt.localeCompare(b.createdAt))) byDate.set(item.date,item);
  const recent=[...byDate.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
  return recent.length?recent.reduce((sum,item)=>sum+item.weightKg,0)/recent.length:fallback;
}
export function getNextWeighInDate(weights: WeightEntry[], weekday?: number) {
  const sorted=[...weights].sort((a,b)=>a.date.localeCompare(b.date));
  const day=weekday ?? (sorted[0]?new Date(sorted[0].date+'T12:00:00').getDay():new Date().getDay());
  const now=new Date(); now.setHours(12,0,0,0);
  const delta=(day-now.getDay()+7)%7;
  now.setDate(now.getDate()+(delta===0?7:delta));
  return now.toISOString().slice(0,10);
}
