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
  Bot,
  Columns,
  Network,
  ArrowUpDown,
  Landmark,
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'widgets'
  | 'chatbot'
  | 'solver'
  | 'shear'
  | 'moment'
  | 'deflection'
  | 'wireframe'
  | 'columns'
  | 'trusses'
  | 'slabs'
  | 'axial'
  | 'footings'
  | 'summary'
  | 'converter'
  | 'formulas';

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
  const navSections: {
    title: string;
    items: { id: NavTab; label: string; icon: React.ReactNode; badge?: string; isNew?: boolean }[];
  }[] = [
    {
      title: 'CORE WORKSPACE',
      items: [
        {
          id: 'dashboard',
          label: 'Executive Dashboard',
          icon: <LayoutDashboard className="w-4 h-4 text-blue-500" />,
        },
      ],
    },
    {
      title: 'AI INTELLIGENCE SUITE',
      items: [
        {
          id: 'chatbot',
          label: 'AI Structural Chatbot',
          icon: <Bot className="w-4 h-4 text-indigo-400" />,
          badge: 'Gemini',
          isNew: true,
        },
        {
          id: 'solver',
          label: 'AI Exam Question Solver',
          icon: <Sparkles className="w-4 h-4 text-amber-400" />,
          badge: 'Solver',
        },
      ],
    },
    {
      title: 'ANALYSIS & DIAGRAMS',
      items: [
        {
          id: 'shear',
          label: 'Shear Force Diagram',
          icon: <Activity className="w-4 h-4 text-cyan-400" />,
          badge: 'SFD',
        },
        {
          id: 'moment',
          label: 'Bending Moment Diagram',
          icon: <Flame className="w-4 h-4 text-rose-400" />,
          badge: 'BMD',
        },
        {
          id: 'deflection',
          label: 'Elastic Deflection Curve',
          icon: <TrendingDown className="w-4 h-4 text-emerald-400" />,
          badge: 'Deflect',
        },
        {
          id: 'wireframe',
          label: '3D CAD Wireframe Mesh',
          icon: <Box className="w-4 h-4 text-violet-400" />,
          badge: '3D',
        },
      ],
    },
    {
      title: 'STRUCTURAL ELEMENTS & 3D LOADS',
      items: [
        {
          id: 'columns',
          label: 'Columns & 3D Buckling',
          icon: <Columns className="w-4 h-4 text-blue-400" />,
          badge: '3D/2D',
          isNew: true,
        },
        {
          id: 'trusses',
          label: 'Truss & 3D Space Engine',
          icon: <Network className="w-4 h-4 text-indigo-400" />,
          badge: 'Truss',
          isNew: true,
        },
        {
          id: 'slabs',
          label: 'RC Slab & 3D Rebar Mesh',
          icon: <Layers className="w-4 h-4 text-emerald-400" />,
          badge: 'Rebar',
          isNew: true,
        },
        {
          id: 'axial',
          label: 'Axial Loads & AFD Diagram',
          icon: <ArrowUpDown className="w-4 h-4 text-sky-400" />,
          badge: 'AFD',
          isNew: true,
        },
        {
          id: 'footings',
          label: 'Foundation Pad Footings',
          icon: <Landmark className="w-4 h-4 text-amber-400" />,
          badge: '3D Soil',
          isNew: true,
        },
      ],
    },
    {
      title: 'CALCULATORS & TOOLS',
      items: [
        {
          id: 'widgets',
          label: 'Civil Widgets Hub',
          icon: <LayoutGrid className="w-4 h-4 text-purple-400" />,
          badge: '12 Tools',
        },
        {
          id: 'converter',
          label: 'Unit Converter & Logs',
          icon: <ArrowLeftRight className="w-4 h-4 text-teal-400" />,
          badge: 'Units',
        },
      ],
    },
    {
      title: 'REPORTS & REFERENCE',
      items: [
        {
          id: 'summary',
          label: 'Executive Summary Report',
          icon: <FileText className="w-4 h-4 text-amber-500" />,
          badge: 'PDF',
        },
        {
          id: 'formulas',
          label: 'Formulas & Standards',
          icon: <BookOpen className="w-4 h-4 text-slate-400" />,
          badge: 'Docs',
        },
      ],
    },
  ];

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full justify-between p-3.5 space-y-5 overflow-y-auto">
      {/* Navigation Groups */}
      <div className="space-y-4">
        {navSections.map((section, idx) => (
          <div key={idx} className="space-y-1">
            <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center justify-between">
              <span>{section.title}</span>
            </div>

            {section.items.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-indigo-500/25 ring-1 ring-blue-400/40'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={isActive ? 'text-white' : ''}>{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.isNew && (
                      <span className="text-[9px] font-extrabold uppercase bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded-full animate-pulse">
                        New
                      </span>
                    )}
                    {item.badge && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                          isActive
                            ? 'bg-white/20 text-white font-semibold'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Engineering Standards Card Footer */}
      <div className="bg-gradient-to-br from-slate-50 to-indigo-50/30 dark:from-slate-800/80 dark:to-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-2 text-xs shrink-0 shadow-sm">
        <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-slate-100">
          <Shield className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Verified Structural Mechanics</span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
          Complies with AISC 360, EN 1993, and classical Euler-Bernoulli beam theory.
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
