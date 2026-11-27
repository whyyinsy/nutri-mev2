import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Flame,
  ShieldAlert,
  TrendingDown,
  UserCheck,
} from 'lucide-react';
import type { ActiveSection, DailyTargets, HealthStatusId, LogEntry } from '../types';
import { computeHealthStatus } from '../utils/nutrition';

interface HealthStatusAvatarProps {
  statusId: HealthStatusId;
  avatarUrl: string;
  label: string;
  sizeClass?: string;
}

function StatusFallbackIcon({ statusId }: { statusId: HealthStatusId }) {
  switch (statusId) {
    case 'overeat':
      return <ShieldAlert className="w-6 h-6 text-rose-700" />;
    case 'muscle-loss':
      return <TrendingDown className="w-6 h-6 text-indigo-700" />;
    case 'built-muscle':
      return <Flame className="w-6 h-6 text-amber-700" />;
    case 'undereating':
      return <Activity className="w-6 h-6 text-teal-700" />;
    default:
      return <UserCheck className="w-6 h-6 text-emerald-700" />;
  }
}

export function HealthStatusAvatar({
  statusId,
  avatarUrl,
  label,
  sizeClass = 'w-20 h-20 sm:w-24 sm:h-24',
}: HealthStatusAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (imgError) {
    return (
      <div
        className={`${sizeClass} rounded-xl border border-slate-200 bg-slate-100 flex flex-col items-center justify-center shrink-0`}
        role="img"
        aria-label={`${label} status avatar`}
      >
        <StatusFallbackIcon statusId={statusId} />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl border border-slate-200 overflow-hidden bg-slate-100 shrink-0`}
    >
      <img
        src={avatarUrl}
        alt={`${label} health status avatar`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

interface HealthStatusCardProps {
  logs: LogEntry[];
  targets: DailyTargets;
  dateHeading?: string;
  onNavigate?: (section: ActiveSection) => void;
}

export function HealthStatusCard({
  logs,
  targets,
  dateHeading = "Today's Health Status",
  onNavigate,
}: HealthStatusCardProps) {
  const status = computeHealthStatus(logs, targets);

  return (
    <div
      className={`h-full rounded-xl border p-4 sm:p-5 flex flex-col justify-between gap-4 ${status.accentSurfaceClass} ${status.accentBorderClass}`}
    >
      <div className="space-y-3">
        <div className="flex items-start gap-4">
          <HealthStatusAvatar
            statusId={status.id}
            avatarUrl={status.avatarUrl}
            label={status.label}
          />

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
              <span className="font-medium">{dateHeading}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${status.accentTextClass}`}>{status.label}</span>
            </div>

            <h2 className="text-lg font-bold text-slate-900 tracking-tight text-balance">
              {status.headline}
            </h2>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{status.summary}</p>
          </div>
        </div>

        {status.consequences.length > 0 && (
          <div className="rounded-lg bg-white/80 border border-slate-200/90 p-3 space-y-1.5">
            <div className={`flex items-center gap-1.5 text-xs font-semibold ${status.accentTextClass}`}>
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Health Consequences</span>
            </div>
            <ul className="space-y-1 text-xs text-slate-700 leading-snug">
              {status.consequences.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs text-slate-700">{status.guidance}</p>
          <p className="text-[11px] font-mono text-slate-600 tabular-nums">
            Net {status.stats.netKcal.toLocaleString()} kcal · Protein {status.stats.proteinG}g ·
            Burned {status.stats.burnedKcal.toLocaleString()} kcal
          </p>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate(status.actionTarget)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{status.actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
