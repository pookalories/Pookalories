import type { Profile, WeightEntry } from '../types';

export type WeightGoalSetup = {
  ageYears:number; sex:'female'|'male'|'other'; heightCm:number; weightKg:number; activityFactor:number;
  goalWeightKg:number; goalMode:'pace'|'date'; lossRateKgPerWeek:number; goalDate:string;
};
export function estimateWeightTargets(profile: Profile, currentWeightKg: number, referenceDate = new Date()) {
  const age=profile.weightGoalAgeYears ?? 30, height=profile.weightGoalHeightCm ?? 170;
  const sex=profile.weightGoalSex ?? 'other', activity=profile.weightGoalActivityFactor ?? 1.375;
  const base=10*currentWeightKg+6.25*height-5*age;
  const bmr=base+(sex==='female'?-161:sex==='male'?5:-78);
  const tdee=bmr*activity;
  let requestedRate=profile.weightGoalLossRateKgPerWeek ?? 0.4;
  if(profile.weightGoalMode==='date'&&profile.weightGoalDate&&profile.weightGoalKg){
    const days=Math.max(1,(new Date(profile.weightGoalDate+'T12:00:00').getTime()-referenceDate.getTime())/86400000);
    requestedRate=Math.max(0,(currentWeightKg-profile.weightGoalKg)/days*7);
  }
  const safeRate=Math.min(requestedRate,Math.max(0.1,currentWeightKg*0.0075));
  const dailyDeficit=Math.min(500,tdee*0.2,safeRate*7700/7);
  const calorieGoal=Math.max(Math.round(bmr),Math.round(tdee-dailyDeficit));
  const actualDailyDeficit=Math.max(0,Math.min(dailyDeficit,tdee-calorieGoal));
  const actualRateKgPerWeek=actualDailyDeficit*7/7700;
  const protein=Math.round(currentWeightKg*1.4), fat=Math.round(calorieGoal*0.3/9);
  const carbs=Math.max(0,Math.round((calorieGoal-protein*4-fat*9)/4));
  const daysToGoal=profile.weightGoalKg&&actualRateKgPerWeek>0?(currentWeightKg-profile.weightGoalKg)/actualRateKgPerWeek*7:null;
  return {bmr:Math.round(bmr),tdee:Math.round(tdee),calorieGoal,proteinGoalG:protein,fatGoalG:fat,carbsGoalG:carbs,weeklyDeficitGoalKcal:Math.round(actualDailyDeficit*7),safeRateKgPerWeek:actualRateKgPerWeek,requestedRateKgPerWeek:requestedRate,daysToGoal:daysToGoal===null?null:Math.max(0,Math.ceil(daysToGoal)),rateWasCapped:requestedRate>actualRateKgPerWeek+0.01};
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
