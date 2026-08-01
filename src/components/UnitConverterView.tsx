import React, { useState, useEffect } from 'react';
import { UnitCategory } from '../types/engineering';
import { UNIT_CATEGORIES, convertUnit, formatEngineeringNumber } from '../utils/unitConverter';
import { saveConversionLog } from '../utils/conversionLog';
import { ArrowLeftRight, Copy, Check, Info, Calculator, Zap, Gauge, Ruler, Square, Box, RotateCw } from 'lucide-react';

export const UnitConverterView: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<UnitCategory>('stress');
  const [inputValue, setInputValue] = useState<number>(2500);
  const [fromUnitId, setFromUnitId] = useState<string>('kN_m2');
  const [toUnitId, setToUnitId] = useState<string>('N_mm2');
  const [precision, setPrecision] = useState<number>(4);
  const [copied, setCopied] = useState<boolean>(false);

  const currentCategoryConfig = UNIT_CATEGORIES[activeCategory];

  // When changing category, reset default from/to units safely
  const handleCategoryChange = (cat: UnitCategory) => {
    setActiveCategory(cat);
    const catUnits = UNIT_CATEGORIES[cat].units;
    if (catUnits.length >= 2) {
      setFromUnitId(catUnits[0].id);
      setToUnitId(catUnits[1].id);
    } else {
      setFromUnitId(catUnits[0]?.id || '');
      setToUnitId(catUnits[0]?.id || '');
    }
  };

  // Convert
  const outputValue = convertUnit(activeCategory, inputValue, fromUnitId, toUnitId);
  const formattedResult = formatEngineeringNumber(outputValue, precision);

  // Auto-log conversion session record
  useEffect(() => {
    if (!isNaN(inputValue) && fromUnitId && toUnitId) {
      const timer = setTimeout(() => {
        saveConversionLog({
          category: activeCategory,
          inputValue,
          fromUnitId,
          toUnitId,
          precision,
        });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [activeCategory, inputValue, fromUnitId, toUnitId, precision]);

  const fromUnitObj = currentCategoryConfig.units.find((u) => u.id === fromUnitId);
  const toUnitObj = currentCategoryConfig.units.find((u) => u.id === toUnitId);

  // Swap units
  const handleSwapUnits = () => {
    const temp = fromUnitId;
    setFromUnitId(toUnitId);
    setToUnitId(temp);
  };

  // Copy result
  const handleCopy = () => {
    const textToCopy = `${formattedResult} ${toUnitObj?.symbol || ''}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getCategoryIcon = (catId: UnitCategory) => {
    switch (catId) {
      case 'force': return <Zap className="w-4 h-4" />;
      case 'stress': return <Gauge className="w-4 h-4" />;
      case 'length': return <Ruler className="w-4 h-4" />;
      case 'area': return <Square className="w-4 h-4" />;
      case 'volume': return <Box className="w-4 h-4" />;
      case 'moment': return <RotateCw className="w-4 h-4" />;
      default: return <Calculator className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Category Tabs Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 shadow-sm">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
          {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((catKey) => {
            const cat = UNIT_CATEGORIES[catKey];
            const isActive = activeCategory === catKey;
            return (
              <button
                key={catKey}
                onClick={() => handleCategoryChange(catKey)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold transition ${
                  isActive
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {getCategoryIcon(catKey)}
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Conversion Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {getCategoryIcon(activeCategory)}
              <span>{currentCategoryConfig.name} Conversion</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentCategoryConfig.description}
            </p>
          </div>

          {/* Precision Selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Decimal Precision:
            </label>
            <select
              value={precision}
              onChange={(e) => setPrecision(Number(e.target.value))}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono font-bold text-slate-900 dark:text-slate-100"
            >
              <option value={2}>2 Decimals</option>
              <option value={3}>3 Decimals</option>
              <option value={4}>4 Decimals</option>
              <option value={6}>6 Decimals</option>
            </select>
          </div>
        </div>

        {/* Converter Grid */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* FROM Input Box */}
          <div className="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              From Value
            </span>
            <input
              type="number"
              step="any"
              value={inputValue}
              onChange={(e) => setInputValue(parseFloat(e.target.value) || 0)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-3 text-2xl font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={fromUnitId}
              onChange={(e) => setFromUnitId(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              {currentCategoryConfig.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.symbol} — {u.name} {u.description ? `(${u.description})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <div className="flex justify-center">
            <button
              onClick={handleSwapUnits}
              className="p-3 rounded-full bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 transition shadow-sm"
              title="Swap units"
            >
              <ArrowLeftRight className="w-5 h-5" />
            </button>
          </div>

          {/* TO Result Box */}
          <div className="bg-blue-50/70 dark:bg-blue-950/40 p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 space-y-3 relative">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Converted Result
              </span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 bg-white dark:bg-slate-900 px-2.5 py-1 rounded border border-blue-200 dark:border-blue-800 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-blue-200 dark:border-blue-800 min-h-[52px] flex items-center justify-between">
              <span className="text-2xl font-mono font-bold text-blue-600 dark:text-blue-400 break-all">
                {formattedResult}
              </span>
              <span className="text-sm font-bold font-mono text-slate-600 dark:text-slate-300 ml-2 shrink-0">
                {toUnitObj?.symbol}
              </span>
            </div>

            <select
              value={toUnitId}
              onChange={(e) => setToUnitId(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              {currentCategoryConfig.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.symbol} — {u.name} {u.description ? `(${u.description})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Equation Summary */}
        <div className="bg-slate-100 dark:bg-slate-800/60 rounded-lg p-3 text-center text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
          Equivalence Equation: {inputValue} {fromUnitObj?.symbol} = {formattedResult} {toUnitObj?.symbol}
        </div>
      </div>

      {/* Engineering Notes & Key Equivalencies Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
          <Info className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Civil Engineering Formulas & Reference Notes ({currentCategoryConfig.name})
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
              Standard Key Equivalencies
            </h4>
            <ul className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
              {currentCategoryConfig.notes.map((note, idx) => (
                <li key={idx} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/40 p-2 rounded border border-slate-200/60 dark:border-slate-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
              Highlighted Structural Practice Example
            </h4>
            <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg p-4 space-y-2 text-xs">
              <div className="font-bold text-blue-900 dark:text-blue-200">
                Soil Bearing Capacity & Stress Conversion
              </div>
              <p className="text-blue-800 dark:text-blue-300 leading-relaxed font-mono">
                2,500 kN/m² = 2.5 N/mm² = 2.5 MPa
              </p>
              <p className="text-[11px] text-blue-700/80 dark:text-blue-300/80">
                In reinforced concrete design (Eurocode / ACI), soil pressure is typically measured in kN/m², while concrete strength (fck) is defined in N/mm² (MPa).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
