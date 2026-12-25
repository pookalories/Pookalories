import { useMemo, useState } from 'react';
import { CalendarDays, Target, X } from 'lucide-react';
import { estimateWeightTargets } from '../lib/weightProjection';
import type { Profile } from '../types';

type SetupValues = {
  ageYears: number; sex: 'female' | 'male' | 'other'; heightCm: number; weightKg: number;
  activityFactor: number; goalWeightKg: number; goalMode: 'pace' | 'date';
  lossRateKgPerWeek: number; goalDate: string;
};
export default function WeightGoalSetupModal({ initialWeight, initialValues, onSave, onClose }: {
  initialWeight?: number; initialValues?: Partial<SetupValues>; onSave: (values: SetupValues) => void; onClose?: () => void;
}) {
  const [age, setAge] = useState(initialValues?.ageYears != null ? String(initialValues.ageYears) : '');
  const [sex, setSex] = useState<SetupValues['sex'] | ''>(initialValues?.sex ?? '');
  const [height, setHeight] = useState(initialValues?.heightCm != null ? String(initialValues.heightCm) : '');
  const [weight, setWeight] = useState(initialWeight != null && initialWeight > 0 ? String(initialWeight) : '');
  const [activity, setActivity] = useState(initialValues?.activityFactor != null ? String(initialValues.activityFactor) : '');
  const [goalWeight, setGoalWeight] = useState(initialValues?.goalWeightKg ? String(initialValues.goalWeightKg) : '');
  const [mode, setMode] = useState<SetupValues['goalMode']>(initialValues?.goalMode ?? 'pace');
  const [rate, setRate] = useState(String(initialValues?.lossRateKgPerWeek ?? 0.4));
  const [goalDate, setGoalDate] = useState(initialValues?.goalDate ?? '');
  const [error, setError] = useState('');
  const datePreview = useMemo(() => {
    const w = Number(weight), gw = Number(goalWeight), a = Number(age), h = Number(height), factor = Number(activity);
    if (mode !== 'date' || !goalDate || goalDate <= new Date().toISOString().slice(0, 10)
      || !Number.isFinite(w) || w <= 0 || !Number.isFinite(gw) || gw <= 0 || gw >= w
      || !Number.isFinite(a) || a < 18 || a > 100 || !Number.isFinite(h) || h < 130 || h > 230
      || !['female', 'male', 'other'].includes(sex) || ![1.2, 1.375, 1.55, 1.725, 1.9].includes(factor)) return null;
    const profile = {
      weightGoalAgeYears: a, weightGoalSex: sex, weightGoalHeightCm: h,
      weightGoalActivityFactor: factor, weightGoalKg: gw, weightGoalMode: 'date', weightGoalDate: goalDate,
    } as unknown as Profile;
    return estimateWeightTargets(profile, w);
  }, [mode, goalDate, weight, goalWeight, age, height, sex, activity]);
  const valid = useMemo(() => {
    const w=Number(weight), gw=Number(goalWeight), a=Number(age), h=Number(height);
    return Number.isFinite(a)&&a>=18&&a<=100&&sex!==''&&Number.isFinite(h)&&h>=130&&h<=230&&Number.isFinite(w)&&w>=35&&w<=300&&gw>=30&&gw<w&&[1.2,1.375,1.55,1.725,1.9].includes(Number(activity));
  },[age,sex,height,weight,goalWeight,activity]);
  function submit() {
    if (!valid) { setError('Bitte prüfe deine Angaben. Das Zielgewicht muss unter deinem aktuellen Gewicht liegen.'); return; }
    if (mode==='date' && (!goalDate || goalDate <= new Date().toISOString().slice(0,10))) { setError('Bitte wähle ein zukünftiges Zieldatum.'); return; }
    onSave({ageYears:Number(age),sex:sex as SetupValues['sex'],heightCm:Number(height),weightKg:Number(weight),activityFactor:Number(activity),goalWeightKg:Number(goalWeight),goalMode:mode,lossRateKgPerWeek:Number(rate),goalDate});
  }
  return <div className="modal-backdrop weight-goal-backdrop" role="presentation"><section className="weight-goal-modal" role="dialog" aria-modal="true" aria-labelledby="weight-goal-title">
    <div className="weight-goal-heading"><span className="weight-goal-icon"><Target size={21}/></span><div><div className="eyebrow">DEIN PERSÖNLICHER FAHRPLAN</div><h2 id="weight-goal-title">{initialValues?.goalWeightKg ? 'Dein Abnehmziel bearbeiten' : 'Dein Abnehmziel einrichten'}</h2></div>{onClose&&<button className="modal-close" onClick={onClose} aria-label="Schließen"><X size={18}/></button>}</div>
    <p>Mit deinen Angaben berechnet Pookalories deinen geschätzten Energiebedarf und passt ihn im Verlauf an dein Gewicht an.</p>
    <div className="weight-goal-fields">
      <label>Alter<input type="number" min="18" max="100" value={age} onChange={e=>setAge(e.target.value)}/></label>
      <label>Geschlecht für Formel<select value={sex} onChange={e=>setSex(e.target.value as SetupValues['sex'])}><option value="">Bitte auswählen</option><option value="female">Weiblich</option><option value="male">Männlich</option><option value="other">Divers / keine Angabe</option></select></label>
      <label>Größe (cm)<input type="number" min="130" max="230" value={height} onChange={e=>setHeight(e.target.value)}/></label>
      <label>Aktuelles Gewicht (kg)<input type="number" min="35" max="300" step="0.1" value={weight} onChange={e=>setWeight(e.target.value)}/></label>
      <label className="weight-goal-wide">Aktivität<select value={activity} onChange={e=>setActivity(e.target.value)}><option value="">Bitte auswählen</option><option value="1.2">Wenig Bewegung</option><option value="1.375">Leicht aktiv (1–3 Tage/Woche)</option><option value="1.55">Mäßig aktiv (3–5 Tage/Woche)</option><option value="1.725">Sehr aktiv (6–7 Tage/Woche)</option><option value="1.9">Extrem aktiv</option></select></label>
      <label className="weight-goal-wide">Dein Zielgewicht (kg)<input type="number" min="30" max="300" step="0.1" placeholder="z. B. 70" value={goalWeight} onChange={e=>setGoalWeight(e.target.value)}/></label>
    </div>
    <div className="weight-goal-mode"><button type="button" className={mode==='pace'?'active':''} onClick={()=>setMode('pace')}>Abnahmetempo festlegen</button><button type="button" className={mode==='date'?'active':''} onClick={()=>setMode('date')}>Zieldatum festlegen</button></div>
    {mode==='pace'?<label className="weight-goal-wide">Wie viel möchtest du pro Woche abnehmen?<select value={rate} onChange={e=>setRate(e.target.value)}><option value="0.2">0,2 kg – sehr langsam</option><option value="0.3">0,3 kg – langsam</option><option value="0.4">0,4 kg – moderat</option><option value="0.5">0,5 kg – zügig</option><option value="0.6">0,6 kg – ambitioniert</option></select></label>:<label className="weight-goal-wide">Bis wann möchtest du dein Ziel erreichen?<input type="date" min={new Date(Date.now()+86400000).toISOString().slice(0,10)} value={goalDate} onChange={e=>setGoalDate(e.target.value)}/></label>}
    {mode === 'date' && datePreview && <div className="weight-goal-note" role="status">
      <CalendarDays size={15}/>
      <span>
        Erforderliches Tempo: <b>{datePreview.requestedRateKgPerWeek.toLocaleString('de-DE', { maximumFractionDigits: 2 })} kg pro Woche</b>.
        {datePreview.goalDateAchievable
          ? ' Das Ziel ist nach der aktuellen Schätzung erreichbar.'
          : datePreview.daysToGoal != null
            ? ` Mit dem geschätzten nachhaltigen Tempo wäre dein Ziel eher in etwa ${datePreview.daysToGoal} Tagen erreichbar.`
            : ' Dieses Ziel liegt außerhalb der aktuellen physiologischen Schätzung. Bitte wähle einen späteren Termin oder ein höheres Zielgewicht.'}
      </span>
    </div>}
    {error&&<div className="inline-error" role="alert">{error}</div>}
    <div className="weight-goal-note"><CalendarDays size={15}/> Dein Wiegetag wird anhand deiner ersten Messung festgelegt. Pookalories empfiehlt eine regelmäßige Messung pro Woche.</div>
    <button type="button" className="primary-button weight-goal-submit" onClick={submit}>{initialValues?.goalWeightKg ? 'Ziel speichern' : 'Prognose erstellen'}</button>
  </section></div>;
}
