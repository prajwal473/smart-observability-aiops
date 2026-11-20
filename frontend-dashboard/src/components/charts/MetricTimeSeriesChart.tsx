import type { LucideIcon } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ReactNode } from 'react';
import { DashboardPanel } from '../common/DashboardPanel';

export interface MetricTimeSeriesPoint {
  /** ISO-8601 event timestamp, used verbatim as the X-axis key. */
  timestamp: string;
  value: number;
}

interface MetricTimeSeriesChartProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  points: MetricTimeSeriesPoint[];
  /** Series stroke colour; supplied by the caller to match dashboard styling. */
  color: string;
  /** Unit shown on the Y-axis ticks and in the tooltip (for example `%`). */
  unit?: string;
  /** Y-axis domain. Defaults to a 0–100 percent scale; pass a wider domain for other units. */
  domain?: [number | string, number | string];
}

function clockTick(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(11, 16);
}

function fullTimestamp(label: ReactNode): string {
  const raw = typeof label === 'string' || typeof label === 'number' ? String(label) : '';
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : date.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

/**
 * Single-series time-series chart shared across dashboard modules.
 * Renders inside a DashboardPanel so callers only supply data and presentation.
 */
export function MetricTimeSeriesChart({
  title,
  description,
  icon,
  points,
  color,
  unit = '%',
  domain = [0, 100],
}: MetricTimeSeriesChartProps) {
  return (
    <DashboardPanel title={title} description={description} icon={icon} className="h-full">
      <div className="h-56 w-full px-2 pb-2 pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="timestamp"
              tickFormatter={clockTick}
              tick={{ fill: '#64748b', fontSize: 10 }}
              axisLine={{ stroke: '#1e293b' }}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              domain={domain}
              tickFormatter={(value: number) => `${value}${unit}`}
              tick={{ fill: '#64748b', fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={40}
            />
            <Tooltip
              labelFormatter={fullTimestamp}
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid #334155',
                borderRadius: 8,
                color: '#e2e8f0',
                fontSize: 12,
              }}
              labelStyle={{ color: '#94a3b8' }}
              itemStyle={{ color: '#e2e8f0' }}
            />
            <Line
              type="monotone"
              dataKey="value"
              name={title}
              stroke={color}
              strokeWidth={2}
              dot={{ r: 2, fill: color }}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </DashboardPanel>
  );
}
