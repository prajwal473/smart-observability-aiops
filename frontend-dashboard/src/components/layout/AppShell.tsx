import { Activity, Database, Menu, Radio, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { dataSource } from '../../api/client';
import {
  evidenceNavigation,
  getPageTitle,
  primaryNavigation,
  type NavigationItem,
} from '../../app/navigation';

function SidebarBrand() {
  return (
    <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-800 px-5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
        <Activity className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold tracking-tight text-slate-50">CICADA</p>
        <p className="truncate text-[11px] text-slate-500">Observability &amp; AIOps</p>
      </div>
    </div>
  );
}

function NavItems({ items, onNavigate }: { items: NavigationItem[]; onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {items.map(({ path, label, icon: Icon }) => (
        <li key={path}>
          <NavLink
            to={path}
            end={path === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-300 ring-1 ring-inset ring-cyan-500/20'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0 text-current" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <SidebarBrand />

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        <div>
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">
            Workspace
          </p>
          <NavItems items={primaryNavigation} onNavigate={onNavigate} />
        </div>
        <div>
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">
            Evidence
          </p>
          <NavItems items={evidenceNavigation} onNavigate={onNavigate} />
        </div>
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <div>
            <p className="text-xs font-medium text-slate-200">Local-first by design</p>
            <p className="mt-1 text-[11px] leading-4 text-slate-500">
              Only metadata leaves the customer network.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SourceIndicator() {
  const isMock = dataSource.mode === 'mock';
  const Icon = isMock ? Database : Radio;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
        isMock
          ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {isMock ? 'Mock data' : 'Live data'}
    </span>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800 bg-slate-900/80 lg:block">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-950/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[85vw] border-r border-slate-800 bg-slate-900 shadow-2xl">
            <SidebarContent onNavigate={() => setSidebarOpen(false)} />
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/85 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-100 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] uppercase tracking-[0.12em] text-slate-500">
                Smart Observability &amp; AIOps Platform
              </p>
              <h1 className="truncate text-base font-semibold text-slate-50">
                {getPageTitle(pathname)}
              </h1>
            </div>
            <div className="ml-auto shrink-0">
              <SourceIndicator />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
