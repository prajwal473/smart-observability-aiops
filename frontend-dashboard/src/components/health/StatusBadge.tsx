import type { HealthStateValue } from '../../types';

interface StatusBadgeProps {
  state: HealthStateValue;
  showDot?: boolean;
}

const stateStyles: Record<HealthStateValue, string> = {
  Excellent: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  Good: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  Fair: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  Poor: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

const dotStyles: Record<HealthStateValue, string> = {
  Excellent: 'bg-emerald-400',
  Good: 'bg-cyan-400',
  Fair: 'bg-amber-400',
  Poor: 'bg-rose-400',
};

/** Neutral presentation for values outside the documented closed set. */
const FALLBACK_STATE_STYLE = 'border-slate-700 bg-slate-800/60 text-slate-300';
const FALLBACK_DOT_STYLE = 'bg-slate-500';

export function StatusBadge({ state, showDot = true }: StatusBadgeProps) {
  const displayState = state || 'Unknown';
  const isKnownState = Object.prototype.hasOwnProperty.call(stateStyles, state);
  const stateStyle = isKnownState ? stateStyles[state] : FALLBACK_STATE_STYLE;
  const dotStyle = isKnownState ? dotStyles[state] : FALLBACK_DOT_STYLE;

  return (
    <span
      aria-label={`Health state: ${displayState}`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${stateStyle}`}
    >
      {showDot && (
        <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} aria-hidden="true" />
      )}
      {displayState}
    </span>
  );
}
