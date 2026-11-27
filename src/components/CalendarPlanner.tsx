import { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { ActiveSection, DailyTargets, LogEntry } from '../types';
import {
  computeDailyBalance,
  computeHealthStatus,
  filterLogsByDate,
  formatDateHeading,
  formatShortDay,
  formatTime,
  getWeekDateKeys,
  shiftDateKey,
  toLocalDateKey,
} from '../utils/nutrition';
import { HealthStatusAvatar, HealthStatusCard } from './HealthStatusCard';

interface CalendarPlannerProps {
  logs: LogEntry[];
  targets: DailyTargets;
  onDeleteLog: (id: string) => void;
  onOpenCustomModal: (tab: 'exercise' | 'meal', targetDate: string) => void;
  onNavigate: (section: ActiveSection) => void;
}

export function CalendarPlanner({
  logs,
  targets,
  onDeleteLog,
  onOpenCustomModal,
  onNavigate,
}: CalendarPlannerProps) {
  const todayKey = toLocalDateKey();
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);

  const weekKeys = useMemo(() => getWeekDateKeys(selectedDate), [selectedDate]);

  const selectedDayLogs = useMemo(
    () => filterLogsByDate(logs, selectedDate),
    [logs, selectedDate]
  );

  const selectedDayBalance = useMemo(
    () => computeDailyBalance(selectedDayLogs, targets),
    [selectedDayLogs, targets]
  );

  const weekStats = useMemo(() => {
    const daySummaries = weekKeys.map((dateKey) => {
      const dayLogs = filterLogsByDate(logs, dateKey);
      const balance = computeDailyBalance(dayLogs, targets);
      const status = computeHealthStatus(dayLogs, targets);
      return {
        dateKey,
        logs: dayLogs,
        balance,
        status,
      };
    });

    const activeDays = daySummaries.filter((d) => d.logs.length > 0);
    const totalConsumed = daySummaries.reduce((s, d) => s + d.balance.consumedKcal, 0);
    const totalBurned = daySummaries.reduce((s, d) => s + d.balance.burnedKcal, 0);
    const totalNet = totalConsumed - totalBurned;
    const avgIntake =
      activeDays.length > 0 ? Math.round(totalConsumed / activeDays.length) : 0;
    const onTargetDays = activeDays.filter((d) => d.balance.remainingKcal >= -120).length;

    return {
      daySummaries,
      activeCount: activeDays.length,
      totalConsumed,
      totalBurned,
      totalNet,
      avgIntake,
      onTargetDays,
    };
  }, [weekKeys, logs, targets]);

  const weekRangeLabel = useMemo(() => {
    const start = formatShortDay(weekKeys[0]);
    const end = formatShortDay(weekKeys[6]);
    return `${start.monthShort} ${start.dayNum} – ${end.monthShort} ${end.dayNum}`;
  }, [weekKeys]);

  const handleStep = (direction: -1 | 1) => {
    const delta = viewMode === 'week' ? direction * 7 : direction;
    setSelectedDate((prev) => shiftDateKey(prev, delta));
  };

  const isSelectedToday = selectedDate === todayKey;
  const isSelectedOver = selectedDayBalance.remainingKcal < 0;

  return (
    <section
      id="section-calendar"
      className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-6"
    >
      {/* Header + View Mode Switch + Date Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <CalendarDays className="w-4 h-4 text-emerald-700" />
            <span>Schedule Meals &amp; Workouts</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Day &amp; Weekly Calendar Planner
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Review past intake, track today&apos;s health status, or plan upcoming days ahead.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented Day / Week Switch */}
          <div
            role="tablist"
            aria-label="Calendar view mode"
            className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'day'}
              onClick={() => setViewMode('day')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'day'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Day by Day
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'week'}
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly Planner
            </button>
          </div>

          {/* Date Navigation */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label={viewMode === 'week' ? 'Previous week' : 'Previous day'}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                isSelectedToday
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label={viewMode === 'week' ? 'Next week' : 'Next day'}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <input
              type="date"
              aria-label="Jump to date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono text-xs text-slate-800 bg-white focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* DAY-BY-DAY VIEW */}
      {viewMode === 'day' && (
        <div className="space-y-6">
          {/* Quick 7-Day Selector Strip */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {weekStats.daySummaries.map((day) => {
              const label = formatShortDay(day.dateKey);
              const isSelected = day.dateKey === selectedDate;
              const isDayToday = day.dateKey === todayKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(day.dateKey)}
                  className={`p-2 sm:p-2.5 rounded-lg border text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : isDayToday
                      ? 'border-emerald-300 bg-emerald-50/70 text-slate-900 hover:border-emerald-400'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`block text-[11px] font-medium ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {label.weekday}
                  </span>
                  <span className="block font-mono text-sm sm:text-base font-bold tabular-nums mt-0.5">
                    {label.dayNum}
                  </span>
                  <span
                    className={`block font-mono text-[10px] tabular-nums truncate mt-0.5 ${
                      isSelected
                        ? 'text-emerald-300'
                        : day.logs.length > 0
                        ? 'text-slate-600'
                        : 'text-slate-400'
                    }`}
                  >
                    {day.logs.length > 0 ? `${day.balance.netKcal} kcal` : '—'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Day Header + Quick Add */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {isSelectedToday
                  ? 'Today · Live Schedule'
                  : selectedDate > todayKey
                  ? 'Future Plan'
                  : 'Past Day Record'}
              </p>
              <h3 className="text-lg font-bold text-slate-900">
                {formatDateHeading(selectedDate)}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenCustomModal('meal', selectedDate)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Plan Meal</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenCustomModal('exercise', selectedDate)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Plan Exercise</span>
              </button>
            </div>
          </div>

          {/* Selected Day Health Status + KPI Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7">
              <HealthStatusCard
                logs={selectedDayLogs}
                targets={targets}
                dateHeading={isSelectedToday ? "Today's Health Status" : 'Day Health Status'}
                onNavigate={onNavigate}
              />
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="block text-xs text-slate-500">Target</span>
                <span className="block font-mono text-lg font-bold text-slate-900 tabular-nums mt-1">
                  {targets.intakeTargetKcal.toLocaleString()} kcal
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5">
                  Burn goal: {targets.burnTargetKcal} kcal
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="block text-xs text-slate-500">Food In</span>
                <span className="block font-mono text-lg font-bold text-emerald-700 tabular-nums mt-1">
                  +{selectedDayBalance.consumedKcal.toLocaleString()} kcal
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5">
                  {selectedDayLogs.filter((l) => l.type === 'meal').length} meals
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="block text-xs text-slate-500">Exercise Out</span>
                <span className="block font-mono text-lg font-bold text-amber-700 tabular-nums mt-1">
                  -{selectedDayBalance.burnedKcal.toLocaleString()} kcal
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5">
                  {selectedDayLogs.filter((l) => l.type === 'exercise').length} workouts
                </span>
              </div>

              <div
                className={`p-3.5 rounded-lg border ${
                  isSelectedOver
                    ? 'bg-rose-50/70 border-rose-200'
                    : 'bg-emerald-50/70 border-emerald-200'
                }`}
              >
                <span className="block text-xs text-slate-600">
                  {isSelectedOver ? 'Over Target' : 'Remaining'}
                </span>
                <span
                  className={`block font-mono text-lg font-bold tabular-nums mt-1 ${
                    isSelectedOver ? 'text-rose-700' : 'text-emerald-800'
                  }`}
                >
                  {Math.abs(selectedDayBalance.remainingKcal).toLocaleString()} kcal
                </span>
                <span className="block text-[11px] text-slate-600 font-mono tabular-nums mt-0.5">
                  Net: {selectedDayBalance.netKcal.toLocaleString()} kcal
                </span>
              </div>
            </div>
          </div>

          {/* Selected Day Entries List */}
          {selectedDayLogs.length === 0 ? (
            <div className="p-8 rounded-lg border border-slate-200 bg-slate-50 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900">
                Nothing planned or logged for {formatDateHeading(selectedDate)}
              </p>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Add a meal or workout to plan this day&apos;s calorie balance and preview your
                health status.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenCustomModal('meal', selectedDate)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Meal for This Day</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCustomModal('exercise', selectedDate)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Exercise for This Day</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 px-4">Meal / Exercise</th>
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4 text-right">Calories</th>
                    <th className="py-2.5 px-4 text-right">Logged</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {selectedDayLogs.map((entry) => {
                    const isEx = entry.type === 'exercise';
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            {isEx ? (
                              <Dumbbell className="w-4 h-4 text-amber-700 shrink-0" />
                            ) : (
                              <Utensils className="w-4 h-4 text-emerald-700 shrink-0" />
                            )}
                            <span className="font-medium text-slate-900">{entry.title}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{entry.category}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {entry.amount} {entry.unit}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                            isEx ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {isEx ? `-${entry.calories}` : `+${entry.calories}`} kcal
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatTime(entry.timestamp)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteLog(entry.id)}
                            aria-label={`Remove ${entry.title}`}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* WEEKLY PLANNER VIEW */}
      {viewMode === 'week' && (
        <div className="space-y-5">
          {/* Week Label + Weekly Summary KPI Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">Week of {weekRangeLabel}</h3>
            <p className="text-xs text-slate-500">
              Click any day header to open Day-by-Day details, or plan directly inside each column.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="block text-xs text-slate-500">Weekly Avg Intake</span>
              <span className="block font-mono text-lg font-bold text-slate-900 tabular-nums mt-1">
                {weekStats.avgIntake.toLocaleString()} kcal/day
              </span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                Across {weekStats.activeCount} active day{weekStats.activeCount === 1 ? '' : 's'}
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="block text-xs text-slate-500">Total Exercise Burned</span>
              <span className="block font-mono text-lg font-bold text-amber-700 tabular-nums mt-1">
                -{weekStats.totalBurned.toLocaleString()} kcal
              </span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                Weekly burn goal: {(targets.burnTargetKcal * 7).toLocaleString()} kcal
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="block text-xs text-slate-500">Days On Target</span>
              <span className="block font-mono text-lg font-bold text-emerald-700 tabular-nums mt-1">
                {weekStats.onTargetDays} / {Math.max(1, weekStats.activeCount)}
              </span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                Within daily calorie budget
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="block text-xs text-slate-500">Weekly Net Calories</span>
              <span className="block font-mono text-lg font-bold text-slate-900 tabular-nums mt-1">
                {weekStats.totalNet.toLocaleString()} kcal
              </span>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                Food ({weekStats.totalConsumed.toLocaleString()}) − Burn (
                {weekStats.totalBurned.toLocaleString()})
              </span>
            </div>
          </div>

          {/* 7-Day Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
            {weekStats.daySummaries.map((day) => {
              const label = formatShortDay(day.dateKey);
              const isDayToday = day.dateKey === todayKey;
              const isSelected = day.dateKey === selectedDate;
              const pct = Math.min(
                100,
                Math.max(
                  0,
                  Math.round(
                    (day.balance.netKcal / Math.max(1, targets.intakeTargetKcal)) * 100
                  )
                )
              );
              const isOver = day.balance.remainingKcal < 0;

              return (
                <div
                  key={day.dateKey}
                  className={`rounded-xl border flex flex-col justify-between p-3 space-y-3 ${
                    isDayToday
                      ? 'border-emerald-300 bg-emerald-50/30'
                      : isSelected
                      ? 'border-slate-400 bg-slate-50/60'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Day Header */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(day.dateKey);
                        setViewMode('day');
                      }}
                      className="w-full flex items-center justify-between text-left pb-2 border-b border-slate-100 hover:opacity-80 cursor-pointer"
                    >
                      <div>
                        <span className="block text-xs font-bold text-slate-900">
                          {label.weekday} · {label.monthShort} {label.dayNum}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {isDayToday ? 'Today' : day.status.label}
                        </span>
                      </div>
                      <HealthStatusAvatar
                        statusId={day.status.id}
                        avatarUrl={day.status.avatarUrl}
                        label={day.status.label}
                        sizeClass="w-8 h-8"
                      />
                    </button>

                    {/* Calorie Progress */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-slate-600">Net</span>
                        <span
                          className={`font-semibold ${
                            isOver ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {day.balance.netKcal.toLocaleString()} /{' '}
                          {targets.intakeTargetKcal.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full ${
                            isOver ? 'bg-rose-600' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Day Entries */}
                    <div className="space-y-1.5 min-h-[72px]">
                      {day.logs.length === 0 ? (
                        <p className="text-[11px] text-slate-400 py-2">No items planned</p>
                      ) : (
                        day.logs.map((entry) => {
                          const isEx = entry.type === 'exercise';
                          return (
                            <div
                              key={entry.id}
                              className="group flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md bg-slate-50 border border-slate-200/80 text-[11px]"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                {isEx ? (
                                  <Dumbbell className="w-3 h-3 text-amber-700 shrink-0" />
                                ) : (
                                  <Utensils className="w-3 h-3 text-emerald-700 shrink-0" />
                                )}
                                <span className="truncate text-slate-800 font-medium">
                                  {entry.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span
                                  className={`font-mono tabular-nums ${
                                    isEx ? 'text-amber-700' : 'text-emerald-700'
                                  }`}
                                >
                                  {isEx ? `-${entry.calories}` : `+${entry.calories}`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onDeleteLog(entry.id)}
                                  aria-label={`Remove ${entry.title}`}
                                  className="text-slate-400 hover:text-rose-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Quick Add for This Day */}
                  <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenCustomModal('meal', day.dateKey)}
                      className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Meal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCustomModal('exercise', day.dateKey)}
                      className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Workout</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
