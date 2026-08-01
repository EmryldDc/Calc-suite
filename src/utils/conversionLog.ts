import { UnitCategory } from '../types/engineering';
import { UNIT_CATEGORIES, convertUnit, formatEngineeringNumber } from './unitConverter';

export interface UnitConversionLogItem {
  id: string;
  timestamp: string;
  category: UnitCategory;
  categoryName: string;
  inputValue: number;
  fromUnitSymbol: string;
  fromUnitName: string;
  outputValue: number;
  outputFormatted: string;
  toUnitSymbol: string;
  toUnitName: string;
}

const CONVERSION_LOGS_KEY = 'civil_calc_unit_conversion_logs_v1';
const EVENT_NAME = 'unit_conversion_logged';

export function getConversionLogs(): UnitConversionLogItem[] {
  try {
    const raw = localStorage.getItem(CONVERSION_LOGS_KEY);
    if (!raw) return getInitialDefaultLogs();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to parse unit conversion logs', e);
    return getInitialDefaultLogs();
  }
}

export function saveConversionLog(logData: {
  category: UnitCategory;
  inputValue: number;
  fromUnitId: string;
  toUnitId: string;
  precision?: number;
}): UnitConversionLogItem[] {
  const { category, inputValue, fromUnitId, toUnitId, precision = 4 } = logData;
  const categoryConfig = UNIT_CATEGORIES[category];
  if (!categoryConfig) return getConversionLogs();

  const fromUnit = categoryConfig.units.find((u) => u.id === fromUnitId);
  const toUnit = categoryConfig.units.find((u) => u.id === toUnitId);

  if (!fromUnit || !toUnit) return getConversionLogs();

  const outputValue = convertUnit(category, inputValue, fromUnitId, toUnitId);
  const outputFormatted = formatEngineeringNumber(outputValue, precision);

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const newItem: UnitConversionLogItem = {
    id: `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: timeStr,
    category,
    categoryName: categoryConfig.name,
    inputValue,
    fromUnitSymbol: fromUnit.symbol,
    fromUnitName: fromUnit.name,
    outputValue,
    outputFormatted,
    toUnitSymbol: toUnit.symbol,
    toUnitName: toUnit.name,
  };

  const current = getConversionLogs();

  // Avoid duplicate log if identical to top item
  if (
    current.length > 0 &&
    current[0].category === newItem.category &&
    current[0].inputValue === newItem.inputValue &&
    current[0].fromUnitSymbol === newItem.fromUnitSymbol &&
    current[0].toUnitSymbol === newItem.toUnitSymbol
  ) {
    return current;
  }

  // Prepend and keep last 10 entries max
  const updated = [newItem, ...current].slice(0, 10);

  try {
    localStorage.setItem(CONVERSION_LOGS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch (e) {
    console.error('Failed to save conversion log', e);
  }

  return updated;
}

export function clearConversionLogs(): void {
  try {
    localStorage.removeItem(CONVERSION_LOGS_KEY);
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch (e) {
    console.error('Failed to clear conversion logs', e);
  }
}

export function subscribeToConversionLogs(callback: (logs: UnitConversionLogItem[]) => void): () => void {
  const handleEvent = () => {
    callback(getConversionLogs());
  };

  window.addEventListener(EVENT_NAME, handleEvent);
  window.addEventListener('storage', handleEvent);

  // Initial call
  callback(getConversionLogs());

  return () => {
    window.removeEventListener(EVENT_NAME, handleEvent);
    window.removeEventListener('storage', handleEvent);
  };
}

function getInitialDefaultLogs(): UnitConversionLogItem[] {
  const defaultLogs: UnitConversionLogItem[] = [
    {
      id: 'default_1',
      timestamp: '10:15:00 AM',
      category: 'stress',
      categoryName: 'Stress / Pressure',
      inputValue: 2500,
      fromUnitSymbol: 'kN/m²',
      fromUnitName: 'Kilonewton per m²',
      outputValue: 2.5,
      outputFormatted: '2.5',
      toUnitSymbol: 'N/mm²',
      toUnitName: 'Newton per mm²',
    },
    {
      id: 'default_2',
      timestamp: '10:14:12 AM',
      category: 'moment',
      categoryName: 'Moment / Torque',
      inputValue: 120,
      fromUnitSymbol: 'kN·m',
      fromUnitName: 'Kilonewton Meter',
      outputValue: 120000,
      outputFormatted: '120,000',
      toUnitSymbol: 'N·m',
      toUnitName: 'Newton Meter',
    },
    {
      id: 'default_3',
      timestamp: '10:12:45 AM',
      category: 'force',
      categoryName: 'Force',
      inputValue: 50,
      fromUnitSymbol: 'kN',
      fromUnitName: 'Kilonewton',
      outputValue: 50000,
      outputFormatted: '50,000',
      toUnitSymbol: 'N',
      toUnitName: 'Newton',
    },
  ];
  return defaultLogs;
}
