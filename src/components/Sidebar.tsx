import React from 'react';
import {
  LayoutDashboard,
  LayoutGrid,
  Activity,
  Flame,
  TrendingDown,
  ArrowLeftRight,
  BookOpen,
  X,
  ChevronRight,
  Shield,
  Layers,
  Box,
  FileText,
  Sparkles,
} from 'lucide-react';

export type NavTab = 'dashboard' | 'widgets' | 'solver' | 'shear' | 'moment' | 'deflection' | 'wireframe' | 'summary' | 'converter' | 'formulas';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'widgets',
      label: 'Engineering Widgets',
      icon: <LayoutGrid className="w-4 h-4 text-purple-400" />,
      badge: 'Widgets',
    },
    {
      id: 'solver',
      label: 'AI Question Solver',
      icon: <Sparkles className="w-4 h-4 text-amber-400" />,
      badge: 'AI Exam',
    },
    {
      id: 'shear',
      label: 'Shear Force Calculator',
      icon: <Activity className="w-4 h-4" />,
      badge: 'SFD',
    },
    {
      id: 'moment',
      label: 'Bending Moment Calculator',
      icon: <Flame className="w-4 h-4" />,
      badge: 'BMD',
    },
    {
      id: 'deflection',
      label: 'Deflection Analysis',
      icon: <TrendingDown className="w-4 h-4" />,
      badge: 'Elastic',
    },
    {
      id: 'wireframe',
      label: '3D CAD Wireframe',
      icon: <Box className="w-4 h-4" />,
      badge: '3D Mesh',
    },
    {
      id: 'summary',
      label: 'Executive Summary Report',
      icon: <FileText className="w-4 h-4" />,
      badge: 'Print A4',
    },
    {
      id: 'converter',
      label: 'Unit Converter',
      icon: <ArrowLeftRight className="w-4 h-4" />,
      badge: 'Units',
    },
    {
      id: 'formulas',
      label: 'Help & Formulas',
      icon: <BookOpen className="w-4 h-4" />,
      badge: 'Docs',
    },
  ];

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full justify-between p-4 space-y-6">
      {/* Navigation Section Links */}
      <div className="space-y-1">
        <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Navigation Suite
        </div>

        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Engineering Standards Card Footer */}
      <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
          <Shield className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Statics Verification</span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          Calculations perform exact 2D static shear & flexural moment equilibrium according to standard structural mechanics rules.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 min-h-[calc(100vh-57px)]">
        {navContent}
      </aside>

      {/* Mobile Backdrop & Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          ></div>
          <div className="relative w-72 bg-white dark:bg-slate-900 h-full shadow-2xl z-10 flex flex-col justify-between">
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
              <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Menu Navigation
              </span>
              <button
                onClick={onCloseMobile}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navContent}</div>
          </div>
        </div>
      )}
    </>
  );
};
