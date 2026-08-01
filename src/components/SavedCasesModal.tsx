import React, { useState, useEffect } from 'react';
import { BeamConfig, SavedCase } from '../types/engineering';
import { X, Save, Trash2, FolderOpen, Cloud, CloudCheck, Loader2 } from 'lucide-react';
import {
  subscribeToBeamCases,
  saveBeamCaseToCloud,
  deleteBeamCaseFromCloud,
} from '../lib/firebase';

interface SavedCasesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig: BeamConfig;
  onLoadCase: (config: BeamConfig) => void;
}

const STORAGE_KEY = 'civil_calc_saved_cases_v1';

export const SavedCasesModal: React.FC<SavedCasesModalProps> = ({
  isOpen,
  onClose,
  currentConfig,
  onLoadCase,
}) => {
  const [savedCases, setSavedCases] = useState<SavedCase[]>([]);
  const [titleInput, setTitleInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(false);

  // Subscribe to Firestore cloud database & fallback to localStorage
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    if (isOpen) {
      try {
        unsubscribe = subscribeToBeamCases((cloudCases) => {
          setSavedCases(cloudCases);
          setCloudConnected(true);
        });
      } catch (err) {
        console.warn('Firestore subscription unavailable, falling back to local storage', err);
        setCloudConnected(false);
        try {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) {
            setSavedCases(JSON.parse(stored));
          }
        } catch (e) {
          console.error('Failed to load saved cases from storage', e);
        }
      }
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveCurrent = async () => {
    const title = titleInput.trim() || `Beam Calculation ${savedCases.length + 1}`;
    setIsSaving(true);

    try {
      if (cloudConnected) {
        await saveBeamCaseToCloud(title, currentConfig);
      } else {
        const newCase: SavedCase = {
          id: `case_${Date.now()}`,
          title,
          date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          config: currentConfig,
        };
        const updated = [newCase, ...savedCases];
        setSavedCases(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }
      setTitleInput('');
    } catch (e) {
      console.error('Save failed:', e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCase = async (id: string) => {
    try {
      if (cloudConnected) {
        await deleteBeamCaseFromCloud(id);
      } else {
        const updated = savedCases.filter((c) => c.id !== id);
        setSavedCases(updated);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }
    } catch (e) {
      console.error('Delete failed:', e);
    }
  };

  const handleSelectCase = (sc: SavedCase) => {
    onLoadCase(sc.config);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Saved Beam Cases</span>
              {cloudConnected ? (
                <span className="flex items-center gap-1 text-[10px] bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full font-mono">
                  <CloudCheck className="w-3 h-3" /> Firestore Database Connected
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-full font-mono">
                  <Cloud className="w-3 h-3" /> Local Storage
                </span>
              )}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Save Current Design Section */}
          <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Save Current Beam Loading Model to Cloud Database
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter project/beam case name..."
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveCurrent()}
                className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleSaveCurrent}
                disabled={isSaving}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{isSaving ? 'Saving...' : 'Save Case'}</span>
              </button>
            </div>
          </div>

          {/* Saved Cases List */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Cloud & Saved Calculation Records ({savedCases.length})</span>
            </h4>

            {savedCases.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic py-6 text-center">
                No saved beam calculation cases found in database.
              </p>
            ) : (
              savedCases.map((sc) => (
                <div
                  key={sc.id}
                  className="flex items-center justify-between p-3 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-lg hover:border-blue-400 transition"
                >
                  <div className="space-y-0.5 cursor-pointer flex-1" onClick={() => handleSelectCase(sc)}>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {sc.title}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {sc.config.supportType === 'simply-supported' ? 'Simply Supported' : 'Cantilever'} | L={sc.config.length}m | {sc.date}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSelectCase(sc)}
                      className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-semibold text-xs rounded border border-blue-200 dark:border-blue-800 hover:bg-blue-100"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => handleDeleteCase(sc.id)}
                      className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition"
                      title="Delete saved case"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

