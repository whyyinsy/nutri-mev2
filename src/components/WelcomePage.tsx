import { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Check, Compass, Flame, Scale, Sparkles } from 'lucide-react';
import type { DailyTargets } from '../types';

interface WelcomePageProps {
  currentTargets: DailyTargets;
  onComplete: (nextTargets: DailyTargets, doNotShowAgainToday: boolean) => void;
  onSkip: (doNotShowAgainToday: boolean) => void;
}

const GOAL_OPTIONS: {
  id: DailyTargets['goalPreset'];
  title: string;
  subtitle: string;
  intake: number;
  burn: number;
  deltaFromMaintenance: number;
  icon: typeof Scale;
}[] = [
  {
    id: 'fat-loss',
    title: 'Weight Loss',
    subtitle: 'Gentle fat loss without extreme undereating or energy crashes.',
    intake: 1750,
    burn: 350,
    deltaFromMaintenance: -400,
    icon: Scale,
  },
  {
    id: 'maintenance',
    title: 'Balanced Maintenance',
    subtitle: 'Maintain your current weight with consistent daily nutrition.',
    intake: 2100,
    burn: 300,
    deltaFromMaintenance: 0,
    icon: Compass,
  },
  {
    id: 'muscle-gain',
    title: 'Build Muscle',
    subtitle: 'Lean calorie surplus paired with strength workouts and protein.',
    intake: 2600,
    burn: 450,
    deltaFromMaintenance: 300,
    icon: Flame,
  },
];

const ACTIVITY_MULTIPLIERS = [
  { id: 'sedentary', label: 'Mostly sitting / desk work', factor: 1.2, burn: 200 },
  { id: 'light', label: 'Lightly active (1–3 walks or workouts/wk)', factor: 1.375, burn: 300 },
  { id: 'moderate', label: 'Moderately active (3–5 workouts/wk)', factor: 1.55, burn: 400 },
  { id: 'very', label: 'Very active (6–7 intense sessions/wk)', factor: 1.725, burn: 500 },
] as const;

export function WelcomePage({ currentTargets, onComplete, onSkip }: WelcomePageProps) {
  const [selectedGoal, setSelectedGoal] = useState<DailyTargets['goalPreset']>(
    currentTargets.goalPreset === 'custom' ? 'maintenance' : currentTargets.goalPreset
  );
  const [intakeInput, setIntakeInput] = useState(String(currentTargets.intakeTargetKcal));
  const [burnInput, setBurnInput] = useState(String(currentTargets.burnTargetKcal));
  const [doNotShowToday, setDoNotShowToday] = useState(false);
  const [error, setError] = useState('');

  // Quick Beginner Estimator State (Mifflin-St Jeor)
  const [sex, setSex] = useState<'female' | 'male'>('female');
  const [age, setAge] = useState('30');
  const [heightCm, setHeightCm] = useState('168');
  const [weightKg, setWeightKg] = useState('68');
  const [activityId, setActivityId] = useState<(typeof ACTIVITY_MULTIPLIERS)[number]['id']>('light');
  const [estimatorApplied, setEstimatorApplied] = useState(false);

  const estimatedTdee = useMemo(() => {
    const a = Math.min(Math.max(Number(age) || 30, 15), 95);
    const h = Math.min(Math.max(Number(heightCm) || 168, 120), 230);
    const w = Math.min(Math.max(Number(weightKg) || 68, 35), 220);
    const bmr = 10 * w + 6.25 * h - 5 * a + (sex === 'male' ? 5 : -161);
    const act = ACTIVITY_MULTIPLIERS.find((m) => m.id === activityId) || ACTIVITY_MULTIPLIERS[1];
    const maintenance = Math.round((bmr * act.factor) / 50) * 50;
    const goalMeta = GOAL_OPTIONS.find((g) => g.id === selectedGoal) || GOAL_OPTIONS[1];
    const recommendedIntake = Math.min(
      6000,
      Math.max(1200, Math.round((maintenance + goalMeta.deltaFromMaintenance) / 50) * 50)
    );
    return {
      maintenance,
      recommendedIntake,
      recommendedBurn: act.burn,
    };
  }, [age, heightCm, weightKg, sex, activityId, selectedGoal]);

  const handleSelectGoal = (goal: (typeof GOAL_OPTIONS)[number]) => {
    setSelectedGoal(goal.id);
    setIntakeInput(String(goal.intake));
    setBurnInput(String(goal.burn));
    setEstimatorApplied(false);
    setError('');
  };

  const handleApplyEstimate = () => {
    setIntakeInput(String(estimatedTdee.recommendedIntake));
    setBurnInput(String(estimatedTdee.recommendedBurn));
    setEstimatorApplied(true);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const intake = Number(intakeInput);
    const burn = Number(burnInput);

    if (!Number.isFinite(intake) || intake < 900 || intake > 6000) {
      setError('Daily calorie intake target must be between 900 and 6,000 kcal.');
      return;
    }
    if (!Number.isFinite(burn) || burn < 50 || burn > 3000) {
      setError('Daily exercise burn goal must be between 50 and 3,000 kcal.');
      return;
    }

    onComplete(
      {
        intakeTargetKcal: Math.round(intake),
        burnTargetKcal: Math.round(burn),
        goalPreset: selectedGoal,
      },
      doNotShowToday
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Minimal Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            nutri-me
          </span>

          <button
            type="button"
            onClick={() => onSkip(doNotShowToday)}
            className="text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skip to Planner
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Hero Intro */}
        <section className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-emerald-700">Getting Started · Calorie Setup</p>
          <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
            Set a realistic daily calorie target in under a minute
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Not sure where to begin? Pick a goal preset or use the quick estimator below to find a
            starting intake and exercise target. You can adjust these numbers anytime.
          </p>
        </section>

        {/* Main 2-Column Guided Setup */}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Step 1 (Goal) + Step 2 (Calorie Estimator) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Goal Presets */}
            <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-slate-900">
                  01. Choose your primary health goal
                </h2>
                <p className="text-xs text-slate-500">
                  Each preset sets a sensible starting calorie budget and activity target.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {GOAL_OPTIONS.map((goal) => {
                  const Icon = goal.icon;
                  const active = selectedGoal === goal.id;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => handleSelectGoal(goal)}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Icon
                            className={`w-4 h-4 ${
                              active ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          />
                          {active && <Check className="w-4 h-4 text-emerald-700" />}
                        </div>
                        <p className="text-sm font-bold text-slate-900">{goal.title}</p>
                        <p className="text-xs text-slate-600 leading-snug">{goal.subtitle}</p>
                      </div>
                      <p className="text-xs font-mono font-semibold text-slate-800 tabular-nums pt-2 border-t border-slate-200/70">
                        {goal.intake.toLocaleString()} in · {goal.burn} burn
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Optional TDEE Estimator */}
            <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-emerald-700" />
                    <span>02. Quick Calorie Estimator (Optional)</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Calculates your estimated daily maintenance using Mifflin-St Jeor and adjusts
                    for your goal above.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="est-sex" className="block text-xs font-medium text-slate-700 mb-1">
                    Biological Sex
                  </label>
                  <select
                    id="est-sex"
                    value={sex}
                    onChange={(e) => {
                      setSex(e.target.value as 'female' | 'male');
                      setEstimatorApplied(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-emerald-600"
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="est-age" className="block text-xs font-medium text-slate-700 mb-1">
                    Age (years)
                  </label>
                  <input
                    id="est-age"
                    type="number"
                    min={15}
                    max={95}
                    value={age}
                    onChange={(e) => {
                      setAge(e.target.value);
                      setEstimatorApplied(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm text-slate-900 tabular-nums focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label htmlFor="est-height" className="block text-xs font-medium text-slate-700 mb-1">
                    Height (cm)
                  </label>
                  <input
                    id="est-height"
                    type="number"
                    min={120}
                    max={230}
                    value={heightCm}
                    onChange={(e) => {
                      setHeightCm(e.target.value);
                      setEstimatorApplied(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm text-slate-900 tabular-nums focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label htmlFor="est-weight" className="block text-xs font-medium text-slate-700 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    id="est-weight"
                    type="number"
                    min={35}
                    max={220}
                    value={weightKg}
                    onChange={(e) => {
                      setWeightKg(e.target.value);
                      setEstimatorApplied(false);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm text-slate-900 tabular-nums focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="est-activity"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Weekly Activity Level
                </label>
                <select
                  id="est-activity"
                  value={activityId}
                  onChange={(e) => {
                    setActivityId(e.target.value as (typeof ACTIVITY_MULTIPLIERS)[number]['id']);
                    setEstimatorApplied(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-emerald-600"
                >
                  {ACTIVITY_MULTIPLIERS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-600 font-mono tabular-nums">
                    Estimated Maintenance: {estimatedTdee.maintenance.toLocaleString()} kcal/day
                  </p>
                  <p className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
                    Recommended: {estimatedTdee.recommendedIntake.toLocaleString()} kcal intake ·{' '}
                    {estimatedTdee.recommendedBurn} kcal burn
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleApplyEstimate}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-600 bg-white text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{estimatorApplied ? 'Applied to Targets' : 'Use Recommended'}</span>
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Step 3 Confirm & Launch */}
          <aside className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">
                03. Confirm your daily targets
              </h2>
              <p className="text-xs text-slate-500">
                Fine-tune your starting numbers or accept the preset values.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="welcome-intake-input"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Daily Food Intake Target (kcal)
                </label>
                <input
                  id="welcome-intake-input"
                  type="number"
                  inputMode="numeric"
                  min={900}
                  max={6000}
                  step={50}
                  value={intakeInput}
                  onChange={(e) => {
                    setIntakeInput(e.target.value);
                    setSelectedGoal('custom');
                    setError('');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 font-mono text-base font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-emerald-600"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Recommended range: 1,200 – 3,500 kcal (min 900, max 6,000)
                </p>
              </div>

              <div>
                <label
                  htmlFor="welcome-burn-input"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Daily Exercise Burn Goal (kcal)
                </label>
                <input
                  id="welcome-burn-input"
                  type="number"
                  inputMode="numeric"
                  min={50}
                  max={3000}
                  step={25}
                  value={burnInput}
                  onChange={(e) => {
                    setBurnInput(e.target.value);
                    setSelectedGoal('custom');
                    setError('');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 font-mono text-base font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-emerald-600"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Typical daily movement target: 200 – 500 kcal
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">How nutri-me calculates your day:</p>
              <p>
                Net Calories = Food Consumed minus Exercise Burned. Logging workouts expands your
                remaining meal budget and updates your live Health Status avatar.
              </p>
            </div>

            {error && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={doNotShowToday}
                onChange={(e) => setDoNotShowToday(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
              />
              <span className="text-xs sm:text-sm text-slate-700">
                Do not show again today
              </span>
            </label>

            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <span>Save Targets &amp; Start Planning</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onSkip(doNotShowToday)}
                className="w-full px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Keep Current Targets &amp; Continue
              </button>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
}
