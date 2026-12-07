import React from 'react';
import { CheckCircle, AlertTriangle, HelpCircle, ShieldAlert } from 'lucide-react';

interface ScoreGaugeProps {
  title: string;
  score: number | null;
  maxScore?: number;
  type: 'ml_model' | 'heuristic_rubric' | 'unimplemented' | 'aggregate';
  typeLabel: string;
  description: string;
  accentColor?: 'indigo' | 'emerald' | 'amber' | 'slate';
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  title,
  score,
  maxScore = 10,
  type,
  typeLabel,
  description,
  accentColor = 'indigo',
}) => {
  const isMeasured = score !== null && type !== 'unimplemented';
  const percentage = isMeasured ? Math.min(100, Math.max(0, (score! / maxScore) * 100)) : 0;

  const colorStyles = {
    indigo: {
      bar: 'bg-neutral-900',
      badge: 'bg-neutral-100 text-neutral-800 border-neutral-300',
      text: 'text-neutral-900',
    },
    emerald: {
      bar: 'bg-emerald-600',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      text: 'text-emerald-700',
    },
    amber: {
      bar: 'bg-amber-600',
      badge: 'bg-amber-50 text-amber-800 border-amber-300',
      text: 'text-amber-700',
    },
    slate: {
      bar: 'bg-neutral-400',
      badge: 'bg-neutral-100 text-neutral-700 border-neutral-300',
      text: 'text-neutral-700',
    },
  }[accentColor];

  return (
    <div className="bg-white border border-neutral-200 rounded-xs p-5 shadow-xs hover:border-neutral-400 transition-colors">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">{title}</h4>
          <span
            className={`inline-block text-[10px] font-mono uppercase font-semibold px-2 py-0.5 rounded-xs mt-1.5 border ${
              type === 'unimplemented'
                ? 'bg-neutral-100 text-neutral-500 border-neutral-300'
                : colorStyles.badge
            }`}
          >
            {typeLabel}
          </span>
        </div>

        <div className="text-right">
          {isMeasured ? (
            <div className="flex items-baseline gap-1">
              <span className={`text-2xl font-bold font-mono tracking-tight ${colorStyles.text}`}>
                {score?.toFixed(1)}
              </span>
              <span className="text-xs text-neutral-400 font-mono">/{maxScore}</span>
            </div>
          ) : (
            <div className="text-[11px] font-mono text-neutral-500 bg-neutral-100 px-2 py-1 rounded-xs border border-neutral-300">
              Not measured
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar - Square */}
      <div className="w-full bg-neutral-100 h-1.5 rounded-xs overflow-hidden my-3 border border-neutral-200">
        {isMeasured ? (
          <div
            className={`h-full rounded-xs transition-all duration-700 ease-out ${colorStyles.bar}`}
            style={{ width: `${percentage}%` }}
          />
        ) : (
          <div className="h-full bg-neutral-200 w-full" />
        )}
      </div>

      <p className="text-xs text-neutral-500 leading-relaxed mt-2">{description}</p>
    </div>
  );
};
