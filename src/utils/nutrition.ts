import type {
  DailyTargets,
  HealthStatusInfo,
  LogEntry,
  MealDetail,
  MealIngredient,
  MealSummary,
} from '../types';

export const STATUS_AVATARS = {
  healthy: '/src/assets/images/avatar_status_healthy_1795767471906.jpg',
  undereating: '/src/assets/images/avatar_status_deficit_1795767474548.jpg',
  overeat: '/src/assets/images/avatar_status_overeat_1795767472935.jpg',
  builtMuscle: '/src/assets/images/avatar_status_muscle_1795767473521.jpg',
  muscleLoss: '/src/assets/images/avatar_status_muscle_loss_1795767473738.jpg',
} as const;

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return new Date();
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day, 12, 0, 0, 0);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}

export function getWeekDateKeys(anchorDateKey: string): string[] {
  const d = parseLocalDateKey(anchorDateKey);
  const dayOfWeek = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  d.setDate(d.getDate() + diffToMonday);
  const keys: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(d);
    cur.setDate(d.getDate() + i);
    keys.push(toLocalDateKey(cur));
  }
  return keys;
}

export function formatDateHeading(dateKey: string): string {
  const d = parseLocalDateKey(dateKey);
  return d.toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDay(dateKey: string): { weekday: string; dayNum: string; monthShort: string } {
  const d = parseLocalDateKey(dateKey);
  return {
    weekday: d.toLocaleDateString([], { weekday: 'short' }),
    dayNum: String(d.getDate()),
    monthShort: d.toLocaleDateString([], { month: 'short' }),
  };
}

export function getLogDateKey(entry: LogEntry): string {
  if (entry.date && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
    return entry.date;
  }
  const parsed = new Date(entry.timestamp);
  if (Number.isNaN(parsed.getTime())) {
    return toLocalDateKey();
  }
  return toLocalDateKey(parsed);
}

export function filterLogsByDate(logs: LogEntry[], dateKey: string): LogEntry[] {
  return logs.filter((entry) => getLogDateKey(entry) === dateKey);
}

const CATEGORY_NUTRITION_BASE: Record<
  string,
  { kcal: number; protein: number; carbs: number; fat: number }
> = {
  Chicken: { kcal: 460, protein: 42, carbs: 28, fat: 18 },
  Seafood: { kcal: 390, protein: 36, carbs: 24, fat: 15 },
  Vegetarian: { kcal: 380, protein: 16, carbs: 48, fat: 14 },
  Vegan: { kcal: 350, protein: 15, carbs: 50, fat: 11 },
  Beef: { kcal: 590, protein: 44, carbs: 32, fat: 30 },
  Pork: { kcal: 560, protein: 38, carbs: 30, fat: 29 },
  Lamb: { kcal: 610, protein: 40, carbs: 28, fat: 34 },
  Pasta: { kcal: 540, protein: 22, carbs: 68, fat: 18 },
  Breakfast: { kcal: 410, protein: 20, carbs: 46, fat: 16 },
  Starter: { kcal: 290, protein: 12, carbs: 32, fat: 12 },
  Side: { kcal: 250, protein: 8, carbs: 34, fat: 9 },
  Dessert: { kcal: 440, protein: 6, carbs: 58, fat: 20 },
  Miscellaneous: { kcal: 470, protein: 26, carbs: 44, fat: 19 },
};

export function estimateMealNutrition(
  mealId: string,
  category: string = 'Chicken',
  ingredientCount: number = 8
): { kcal: number; proteinG: number; carbsG: number; fatG: number } {
  const base = CATEGORY_NUTRITION_BASE[category] || CATEGORY_NUTRITION_BASE.Miscellaneous;
  // Deterministic subtle variance per meal ID so estimates remain consistent across sessions
  const numericHash = mealId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0) * 7, 0);
  const variance = ((numericHash % 17) - 8) * 10; // -80 to +80 kcal
  const richnessAdjustment = Math.min(Math.max(ingredientCount - 7, -3), 5) * 15;
  const kcal = Math.max(220, Math.round((base.kcal + variance + richnessAdjustment) / 5) * 5);
  const scale = kcal / base.kcal;

  return {
    kcal,
    proteinG: Math.round(base.protein * scale),
    carbsG: Math.round(base.carbs * scale),
    fatG: Math.round(base.fat * scale),
  };
}

export function extractMealIngredients(rawMeal: Record<string, unknown>): MealIngredient[] {
  const list: MealIngredient[] = [];
  for (let i = 1; i <= 20; i++) {
    const ing = rawMeal[`strIngredient${i}`];
    const measure = rawMeal[`strMeasure${i}`];
    if (typeof ing === 'string' && ing.trim().length > 0) {
      list.push({
        ingredient: ing.trim(),
        measure: typeof measure === 'string' ? measure.trim() : '',
      });
    }
  }
  return list;
}

export function hydrateMealSummary(raw: Record<string, unknown>, fallbackCategory = 'Chicken'): MealSummary {
  const idMeal = String(raw.idMeal || '');
  const category = typeof raw.strCategory === 'string' && raw.strCategory ? raw.strCategory : fallbackCategory;
  const est = estimateMealNutrition(idMeal, category, 8);
  return {
    idMeal,
    strMeal: String(raw.strMeal || 'Untitled Meal'),
    strMealThumb: String(raw.strMealThumb || ''),
    strCategory: category,
    strArea: typeof raw.strArea === 'string' ? raw.strArea : undefined,
    strInstructions: typeof raw.strInstructions === 'string' ? raw.strInstructions : undefined,
    estimatedKcal: est.kcal,
    estimatedProteinG: est.proteinG,
    estimatedCarbsG: est.carbsG,
    estimatedFatG: est.fatG,
  };
}

export function hydrateMealDetail(raw: Record<string, unknown>): MealDetail {
  const idMeal = String(raw.idMeal || '');
  const category = typeof raw.strCategory === 'string' && raw.strCategory ? raw.strCategory : 'Miscellaneous';
  const ingredients = extractMealIngredients(raw);
  const est = estimateMealNutrition(idMeal, category, ingredients.length);

  return {
    idMeal,
    strMeal: String(raw.strMeal || 'Untitled Meal'),
    strMealThumb: String(raw.strMealThumb || ''),
    strCategory: category,
    strArea: typeof raw.strArea === 'string' && raw.strArea ? raw.strArea : 'International',
    strInstructions:
      typeof raw.strInstructions === 'string' && raw.strInstructions.trim()
        ? raw.strInstructions.trim()
        : 'Prepare ingredients and cook until tender.',
    strYoutube: typeof raw.strYoutube === 'string' ? raw.strYoutube : undefined,
    strTags: typeof raw.strTags === 'string' ? raw.strTags : undefined,
    ingredients,
    estimatedKcal: est.kcal,
    estimatedProteinG: est.proteinG,
    estimatedCarbsG: est.carbsG,
    estimatedFatG: est.fatG,
  };
}

export function formatInstructionSteps(instructions: string): string[] {
  return instructions
    .split(/\r?\n+/)
    .map((step) => step.replace(/^step\s*\d+[:.)]?\s*/i, '').trim())
    .filter((step) => step.length > 2);
}

export function computeDailyBalance(logs: LogEntry[], targets: DailyTargets) {
  const consumedKcal = logs
    .filter((l) => l.type === 'meal')
    .reduce((sum, l) => sum + l.calories, 0);
  const burnedKcal = logs
    .filter((l) => l.type === 'exercise')
    .reduce((sum, l) => sum + l.calories, 0);

  // Net intake = food eaten - exercise burned; Remaining = intakeTarget - net
  const netKcal = consumedKcal - burnedKcal;
  const remainingKcal = targets.intakeTargetKcal - netKcal;
  const effectiveBudgetKcal = targets.intakeTargetKcal + burnedKcal;
  const burnRemainingKcal = Math.max(0, targets.burnTargetKcal - burnedKcal);

  const recommendedMealWindow =
    remainingKcal <= 350
      ? { min: 180, max: 350, suggestedCategory: 'Side', label: 'Light & Low-Calorie' }
      : burnedKcal >= 200
      ? { min: 420, max: Math.min(720, remainingKcal), suggestedCategory: 'Chicken', label: 'High-Protein Recovery' }
      : remainingKcal <= 550
      ? { min: 280, max: 500, suggestedCategory: 'Seafood', label: 'Lean & Balanced' }
      : { min: 380, max: 650, suggestedCategory: 'Vegetarian', label: 'Balanced Nutrition' };

  return {
    consumedKcal,
    burnedKcal,
    netKcal,
    remainingKcal,
    effectiveBudgetKcal,
    burnRemainingKcal,
    recommendedMealWindow,
  };
}

export function computeHealthStatus(logs: LogEntry[], targets: DailyTargets): HealthStatusInfo {
  const balance = computeDailyBalance(logs, targets);
  const mealLogs = logs.filter((l) => l.type === 'meal');
  const exerciseLogs = logs.filter((l) => l.type === 'exercise');
  const totalProteinG = mealLogs.reduce((sum, m) => sum + (m.proteinG || 0), 0);

  const strengthWorkouts = exerciseLogs.filter((ex) => {
    const text = `${ex.category} ${ex.title}`.toLowerCase();
    return !/\bcardio\b|\brunning\b|\bjogging\b|\bwalking\b|\bcycling\b/.test(text) ||
      /\bstrength\b|\barm\b|\bleg\b|\bback\b|\bchest\b|\bshoulder\b|\babs\b|\bdumbbell\b|\bbarbell\b|\bkettlebell\b|\bsquat\b|\bpush\b|\bpull\b/.test(text);
  }).length;

  const stats = {
    netKcal: balance.netKcal,
    proteinG: totalProteinG,
    burnedKcal: balance.burnedKcal,
    strengthWorkouts,
  };

  if (logs.length === 0) {
    return {
      id: 'healthy',
      label: 'Healthy Baseline',
      headline: 'Ready for a Healthy Day',
      summary: 'No meals or workouts logged yet. Your daily budget is fresh and ready.',
      consequences: [],
      guidance: 'Log your first meal or workout to update your live health status and avatar.',
      avatarUrl: STATUS_AVATARS.healthy,
      accentTextClass: 'text-emerald-800',
      accentSurfaceClass: 'bg-emerald-50/70',
      accentBorderClass: 'border-emerald-200',
      actionLabel: 'Browse Meals',
      actionTarget: 'meals',
      stats,
    };
  }

  // 1. Overeat / Calorie Surplus above target
  if (balance.remainingKcal < -120) {
    return {
      id: 'overeat',
      label: 'Overeat',
      headline: 'Overeating Above Target',
      summary: `Net intake is ${Math.abs(balance.remainingKcal).toLocaleString()} kcal over your ${targets.intakeTargetKcal.toLocaleString()} kcal target.`,
      consequences: [
        'Frequent overeating leads to excess fat storage, energy crashes, and digestive discomfort.',
        'Repeated surpluses can elevate blood sugar and increase long-term metabolic strain.',
      ],
      guidance: 'A light walk or strength workout can help rebalance today without skipping future meals.',
      avatarUrl: STATUS_AVATARS.overeat,
      accentTextClass: 'text-rose-800',
      accentSurfaceClass: 'bg-rose-50/70',
      accentBorderClass: 'border-rose-200',
      actionLabel: 'Find Exercise',
      actionTarget: 'exercises',
      stats,
    };
  }

  // 2. Muscle Loss Risk (heavy activity or steep deficit with very low protein / food fuel)
  if (
    (balance.burnedKcal >= 350 && totalProteinG < 25) ||
    (balance.consumedKcal > 0 &&
      balance.remainingKcal > Math.max(900, targets.intakeTargetKcal * 0.48) &&
      totalProteinG < 35)
  ) {
    return {
      id: 'muscle-loss',
      label: 'Muscle Loss Risk',
      headline: 'Low Fuel & Protein Warning',
      summary: `Only ${totalProteinG}g protein logged with ${balance.remainingKcal.toLocaleString()} kcal unspent—this steep shortfall risks muscle loss.`,
      consequences: [
        'Severe undereating without protein forces your body to break down lean muscle for energy.',
        'Loss of lean mass lowers resting metabolism and slows workout recovery.',
      ],
      guidance: 'Add a protein-rich Chicken, Seafood, or high-protein custom meal to protect lean mass.',
      avatarUrl: STATUS_AVATARS.muscleLoss,
      accentTextClass: 'text-indigo-900',
      accentSurfaceClass: 'bg-indigo-50/70',
      accentBorderClass: 'border-indigo-200',
      actionLabel: 'Add Protein Meal',
      actionTarget: 'meals',
      stats,
    };
  }

  // 3. Built Muscle (strength training + solid protein within healthy calorie range)
  if (
    ((strengthWorkouts > 0 && totalProteinG >= 35) ||
      (balance.burnedKcal >= targets.burnTargetKcal && totalProteinG >= 55)) &&
    balance.remainingKcal <= 700
  ) {
    return {
      id: 'built-muscle',
      label: 'Built Muscle',
      headline: 'Muscle-Building Zone',
      summary: `${strengthWorkouts || exerciseLogs.length} strength/active session${
        (strengthWorkouts || exerciseLogs.length) > 1 ? 's' : ''
      } paired with ${totalProteinG}g protein supports lean muscle recovery.`,
      consequences: [],
      guidance: 'Great balance of training and protein. Stay hydrated and keep meals nutrient-dense.',
      avatarUrl: STATUS_AVATARS.builtMuscle,
      accentTextClass: 'text-amber-900',
      accentSurfaceClass: 'bg-amber-50/70',
      accentBorderClass: 'border-amber-200',
      actionLabel: 'View Activity Log',
      actionTarget: 'log',
      stats,
    };
  }

  // 4. Undereating (eating well below daily calorie target)
  if (
    (balance.consumedKcal >= targets.intakeTargetKcal * 0.45 &&
      balance.remainingKcal >= 200 &&
      balance.remainingKcal <= 850) ||
    (balance.burnedKcal >= 150 && balance.remainingKcal >= 200 && balance.remainingKcal <= 850) ||
    (targets.goalPreset === 'fat-loss' && balance.remainingKcal >= 120 && balance.remainingKcal <= 850)
  ) {
    return {
      id: 'undereating',
      label: 'Undereating',
      headline: 'Undereating Below Target',
      summary: `${balance.remainingKcal.toLocaleString()} kcal under your daily budget with ${balance.burnedKcal.toLocaleString()} kcal burned today.`,
      consequences: [
        'Chronic undereating can cause fatigue, dizziness, poor concentration, and nutrient gaps.',
        'Too large an energy gap can slow metabolism and trigger intense rebound cravings.',
      ],
      guidance: 'Consider adding a balanced, protein-rich meal or snack to refuel safely.',
      avatarUrl: STATUS_AVATARS.undereating,
      accentTextClass: 'text-teal-900',
      accentSurfaceClass: 'bg-teal-50/70',
      accentBorderClass: 'border-teal-200',
      actionLabel: 'Explore Balanced Meals',
      actionTarget: 'meals',
      stats,
    };
  }

  // 5. Healthy & Balanced
  return {
    id: 'healthy',
    label: 'Healthy',
    headline: 'Healthy & Balanced',
    summary: `Intake (+${balance.consumedKcal.toLocaleString()} kcal) and burn (-${balance.burnedKcal.toLocaleString()} kcal) are well aligned with your target.`,
    consequences: [],
    guidance: 'Keep logging meals and movement to maintain steady daily energy.',
    avatarUrl: STATUS_AVATARS.healthy,
    accentTextClass: 'text-emerald-800',
    accentSurfaceClass: 'bg-emerald-50/70',
    accentBorderClass: 'border-emerald-200',
    actionLabel: 'Open Calendar',
    actionTarget: 'calendar',
    stats,
  };
}

export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function getNutriScoreMeta(grade?: string): {
  label: string;
  badgeClass: string;
  description: string;
} {
  const normalized = (grade || '').trim().toUpperCase();
  switch (normalized) {
    case 'A':
      return {
        label: 'Nutri-Score A',
        badgeClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        description: 'Highest nutritional quality',
      };
    case 'B':
      return {
        label: 'Nutri-Score B',
        badgeClass: 'text-teal-700 bg-teal-50 border-teal-200',
        description: 'Good nutritional quality',
      };
    case 'C':
      return {
        label: 'Nutri-Score C',
        badgeClass: 'text-amber-700 bg-amber-50 border-amber-200',
        description: 'Moderate nutritional balance',
      };
    case 'D':
      return {
        label: 'Nutri-Score D',
        badgeClass: 'text-orange-700 bg-orange-50 border-orange-200',
        description: 'Higher sugar, salt, or saturated fat',
      };
    case 'E':
      return {
        label: 'Nutri-Score E',
        badgeClass: 'text-rose-700 bg-rose-50 border-rose-200',
        description: 'Consume in small portions',
      };
    default:
      return {
        label: 'Nutri-Score N/A',
        badgeClass: 'text-slate-600 bg-slate-100 border-slate-200',
        description: 'Score not rated',
      };
  }
}
