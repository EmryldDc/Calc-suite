import React, { useState, useEffect } from 'react';
import { UnitConversionLogItem, subscribeToConversionLogs, clearConversionLogs } from '../utils/conversionLog';
import { ArrowLeftRight, Copy, Check, Trash2, Clock, Calculator, ArrowRight, Zap, Gauge, Ruler, Square, Box, RotateCw } from 'lucide-react';
import { UnitCategory } from '../types/engineering';

interface UnitConversionLogSectionProps {
  onNavigateToConverter?: () => void;
}

export const UnitConversionLogSection: React.FC<UnitConversionLogSectionProps> = ({
  onNavigateToConverter,
}) => {
  const [logs, setLogs] = useState<UnitConversionLogItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToConversionLogs((updatedLogs) => {
      setLogs(updatedLogs);
    });
    return unsubscribe;
  }, []);

  const handleCopy = (log: UnitConversionLogItem) => {
    const text = `${log.inputValue} ${log.fromUnitSymbol} = ${log.outputFormatted} ${log.toUnitSymbol}`;
    navigator.clipboard.writeText(text);
    setCopiedId(log.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const getCategoryIcon = (cat: UnitCategory) => {
    switch (cat) {
      case 'force': return <Zap className="w-3.5 h-3.5 text-amber-500" />;
      case 'stress': return <Gauge className="w-3.5 h-3.5 text-rose-500" />;
      case 'length': return <Ruler className="w-3.5 h-3.5 text-blue-500" />;
      case 'area': return <Square className="w-3.5 h-3.5 text-emerald-500" />;
      case 'volume': return <Box className="w-3.5 h-3.5 text-indigo-500" />;
      case 'moment': return <RotateCw className="w-3.5 h-3.5 text-purple-500" />;
      default: return <Calculator className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400">
            <ArrowLeftRight className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Unit Conversions Session Log</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
                Last {logs.length} Conversions
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Quick reference list of recently performed civil & structural engineering conversions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {logs.length > 0 && (
            <button
              onClick={clearConversionLogs}
              className="text-xs text-slate-400 hover:text-red-500 flex items-center gap-1 transition px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Clear conversion history"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}

          {onNavigateToConverter && (
            <button
              onClick={onNavigateToConverter}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 hover:underline transition"
            >
              <span>Open Converter</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversion Cards Grid */}
      {logs.length === 0 ? (
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            No unit conversions logged in this session yet.
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Switch to the <strong>Unit Converter</strong> tab to convert stress (MPa, kN/m²), force, or length values.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {logs.map((log) => {
            const isCopied = copiedId === log.id;
            return (
              <div
                key={log.id}
                className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3 flex flex-col justify-between hover:border-indigo-400 transition space-y-2"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                      {getCategoryIcon(log.category)}
                      <span>{log.categoryName}</span>
                    </span>
                    <span className="text-slate-400 font-mono flex items-center gap-0.5">
                      <Clock className="w-3 h-3" />
                      {log.timestamp}
                    </span>
                  </div>

                  <div className="pt-1 font-mono text-xs font-bold text-slate-900 dark:text-slate-100 space-y-0.5">
                    <div className="text-slate-500 dark:text-slate-400 font-normal text-[11px]">
                      {log.inputValue} <span className="font-semibold text-slate-700 dark:text-slate-300">{log.fromUnitSymbol}</span>
                    </div>
                    <div className="text-indigo-600 dark:text-indigo-400 text-sm flex items-center gap-1">
                      <span>=</span>
                      <span className="truncate">{log.outputFormatted}</span>
                      <span className="text-xs">{log.toUnitSymbol}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleCopy(log)}
                  className="w-full mt-2 py-1 px-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 transition flex items-center justify-center gap-1"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Eq</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
