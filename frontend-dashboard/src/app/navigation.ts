import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  Boxes,
  Gauge,
  LayoutDashboard,
  Lightbulb,
  Network,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

export interface NavigationItem {
  path: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

/** The seven primary dashboard modules. */
export const primaryNavigation: NavigationItem[] = [
  {
    path: '/',
    label: 'Overview',
    description: 'Platform-wide health and key metrics.',
    icon: LayoutDashboard,
  },
  {
    path: '/infrastructure',
    label: 'Infrastructure',
    description: 'CPU, memory, disk and service availability.',
    icon: Gauge,
  },
  {
    path: '/network',
    label: 'Network',
    description: 'Bandwidth, latency, packet loss and connectivity.',
    icon: Network,
  },
  {
    path: '/security',
    label: 'Security',
    description: 'Summarized security events and severities.',
    icon: ShieldAlert,
  },
  {
    path: '/collectors',
    label: 'Collector Fleet',
    description: 'Collector status, health and configuration.',
    icon: Boxes,
  },
  {
    path: '/incidents',
    label: 'Incidents',
    description: 'Correlated incidents and their status.',
    icon: AlertTriangle,
  },
  {
    path: '/recommendations',
    label: 'Recommendations',
    description: 'AIOps explanations and contributing signals.',
    icon: Lightbulb,
  },
];

/** Kept visible in the shell but separate from the primary module navigation. */
export const evidenceNavigation: NavigationItem[] = [
  {
    path: '/egress',
    label: 'Egress Proof Panel',
    description: 'Fields sent versus fields redacted at the collector.',
    icon: ShieldCheck,
  },
];

export const allNavigation: NavigationItem[] = [...primaryNavigation, ...evidenceNavigation];

export function getPageTitle(pathname: string): string {
  return allNavigation.find((item) => item.path === pathname)?.label ?? 'Not Found';
}
