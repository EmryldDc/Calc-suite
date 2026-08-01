import React, { useState } from 'react';
import { STEEL_SECTIONS, SteelSection } from '../data/steelSections';
import { Layers, Check, Search, Box, Ruler, PlusCircle, RotateCcw } from 'lucide-react';

interface SectionLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedSection: SteelSection | null;
  onSelectSection: (section: SteelSection) => void;
  onApplySelfWeight: (selfWeightKnM: number) => void;
}

export const SectionLibraryModal: React.FC<SectionLibraryModalProps> = ({
  isOpen,
  onClose,
  selectedSection,
  onSelectSection,
  onApplySelfWeight,
}) => {
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  if (!isOpen) return null;

  const filteredSections = STEEL_SECTIONS.filter((sec) => {
    const matchesCat = filterCategory === 'ALL' || sec.category === filterCategory;
    const matchesSearch = sec.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
              <Layers className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Standard Structural Steel Profile Library & Modeler
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                AISC 360 W-Shapes, Eurocode IPE/HEB profiles, HSS Box Sections & Section Properties ($I_x, Z_x, S_x$)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            ✕
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-100/50 dark:bg-slate-800/30">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search section (e.g. W12, IPE 300, HSS)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            {['ALL', 'AISC-W', 'EUROCODE-IPE', 'EUROCODE-HEB', 'BOX-HSS', 'RECTANGLE'].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  filterCategory === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Sections Grid & Details */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSections.map((sec) => {
            const isSelected = selectedSection?.id === sec.id;
            return (
              <div
                key={sec.id}
                onClick={() => onSelectSection(sec)}
                className={`p-4 rounded-xl border transition cursor-pointer space-y-3 ${
                  isSelected
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-500 ring-2 ring-indigo-500/30'
                    : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-xs font-bold">
                      {sec.category}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {sec.name}
                    </h4>
                  </div>
                  {isSelected && (
                    <span className="p-1 rounded-full bg-indigo-600 text-white">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>

                {/* Properties Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 font-mono text-xs bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase">
                      Moment I_x
                    </span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {sec.ixCm4.toLocaleString()} cm⁴
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase">
                      Modulus Z_x
                    </span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">
                      {sec.zxCm3.toLocaleString()} cm³
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase">
                      Self-Weight
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {sec.weightKgM} kg/m
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono pt-1">
                  <span>Depth h = {sec.depthMm}mm</span>
                  <span>Width b = {sec.widthMm}mm</span>
                  <span>w_self = {sec.weightKnM.toFixed(2)} kN/m</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {selectedSection ? (
              <span>
                Selected Profile: <strong className="text-indigo-600 dark:text-indigo-400">{selectedSection.name}</strong> ({selectedSection.weightKnM.toFixed(2)} kN/m self-weight)
              </span>
            ) : (
              <span>Select a profile to load geometric properties into analysis.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {selectedSection && (
              <button
                onClick={() => {
                  onApplySelfWeight(selectedSection.weightKnM);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
              >
                <PlusCircle className="w-4 h-4" /> Apply Self-Weight UDL ({selectedSection.weightKnM.toFixed(2)} kN/m)
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs transition hover:bg-slate-300 dark:hover:bg-slate-700"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
