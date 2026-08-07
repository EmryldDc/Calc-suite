import React from 'react';
import { Sun, Moon, FileText, Download, Menu, Calculator, LogOut, User as UserIcon, Award } from 'lucide-react';
import { User } from '../lib/firebase';

interface NavbarProps {
  currentUser: User | null;
  onSignOut: () => void;
  onOpenAuth: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenMobileMenu: () => void;
  onExportPDF: () => void;
  onExportCSV: () => void;
  credits: number;
  onOpenCreditsModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onSignOut,
  onOpenAuth,
  darkMode,
  onToggleDarkMode,
  onOpenMobileMenu,
  onExportPDF,
  onExportCSV,
  credits,
  onOpenCreditsModal,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 py-3 transition-colors">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Left: Mobile Menu Toggle & App Logo/Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900 dark:text-slate-100 leading-none flex items-center gap-2">
                <span>Civil Engineering Calculator</span>
                <span className="text-[10px] font-mono uppercase bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                  Suite v2.5
                </span>
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                Professional Shear Force, Bending Moment & Unit Analysis
              </p>
            </div>
          </div>
        </div>

        {/* Right: Theme Toggle, User Account Profile & Quick Export Actions */}
        <div className="flex items-center gap-2">
          {currentUser ? (
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 pl-2.5 pr-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs uppercase">
                  {currentUser.displayName ? currentUser.displayName[0] : currentUser.email ? currentUser.email[0] : 'E'}
                </div>
                <div className="hidden md:block text-left">
                  <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-none">
                    {currentUser.displayName || 'Licensed Engineer'}
                  </div>
                  <div className="text-[9px] text-slate-500 dark:text-slate-400 font-mono">
                    {currentUser.email}
                  </div>
                </div>
              </div>

              <button
                onClick={onSignOut}
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                title="Sign Out of Account"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Create Account / Sign In</span>
            </button>
          )}

          {/* C.Eng Stamped Report Credits Button */}
          <button
            onClick={onOpenCreditsModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-amber-900 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/80 hover:bg-amber-200 dark:hover:bg-amber-900 rounded-lg border border-amber-300 dark:border-amber-800 transition shadow-xs cursor-pointer"
            title="Manage C.Eng Digital Stamp & PDF Report Credits"
          >
            <Award className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>{credits} C.Eng Credit{credits !== 1 ? 's' : ''}</span>
          </button>

          <button
            onClick={onExportCSV}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
            title="Download Raw Data CSV"
          >
            <Download className="w-3.5 h-3.5 text-emerald-500" />
            <span>CSV</span>
          </button>

          <button
            onClick={onExportPDF}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition"
            title="Export PDF Computation Report"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export Report</span>
          </button>

          {/* Light / Dark Mode Toggle Button */}
          <button
            onClick={onToggleDarkMode}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Theme"
          >
            {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
          </button>
        </div>
      </div>
    </header>
  );
};
