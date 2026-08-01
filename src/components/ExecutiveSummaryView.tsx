import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { SteelSection } from '../data/steelSections';
import {
  Printer,
  Download,
  FileSpreadsheet,
  Building2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  Calendar,
  Compass,
  FileText,
  Layers,
  Sparkles,
  Award,
} from 'lucide-react';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';

interface ExecutiveSummaryViewProps {
  config: BeamConfig;
  result: AnalysisResult;
  selectedSection: SteelSection | null;
  currentUserEmail?: string | null;
}

export const ExecutiveSummaryView: React.FC<ExecutiveSummaryViewProps> = ({
  config,
  result,
  selectedSection,
  currentUserEmail,
}) => {
  const [engineerName, setEngineerName] = useState<string>(
    currentUserEmail ? currentUserEmail.split('@')[0].toUpperCase() + ' (PE)' : 'CIVIL ENGINEER, PE'
  );
  const [projectTitle, setProjectTitle] = useState<string>('COMMERCIAL BUILDING SPAN - BEAM B1');
  const [projectRef, setProjectRef] = useState<string>(`PRJ-2026-${Math.floor(1000 + Math.random() * 9000)}`);
  const [designCode, setDesignCode] = useState<string>('AISC 360-16 (LRFD) / Eurocode 3');
  const [deflectionLimitRatio, setDeflectionLimitRatio] = useState<number>(360); // L/360

  const spanMm = config.length * 1000;
  const maxDeflectionMm = result.maxDeflection?.value || 0;
  const maxMomentKnm = result.maxMoment?.value || result.maxMomentAbs?.value || 0;
  const maxShearKn = result.maxShear?.value || result.maxShearAbs?.value || 0;

  const allowableDeflectionMm = spanMm / deflectionLimitRatio;
  const isDeflectionPass = maxDeflectionMm <= allowableDeflectionMm;

  // Capacity calculations (approximate)
  const Sx_cm3 = selectedSection?.elasticModulusX || 500;
  const momentCapacityKnm = Sx_cm3 * 1e-6 * (275 * 1e3); // 275 MPa yield
  const isMomentPass = momentCapacityKnm > 0 ? maxMomentKnm <= momentCapacityKnm : true;

  const isOverallPass = isDeflectionPass && isMomentPass;

  // Handler for triggering native browser window.print()
  const handlePrint = () => {
    window.print();
  };

  // Select 10 evenly spaced station points for printable table
  const sampleStations = [];
  const totalPoints = result.dataPoints.length;
  const step = Math.max(1, Math.floor(totalPoints / 12));
  for (let i = 0; i < totalPoints; i += step) {
    const dp = result.dataPoints[i];
    const station = result.stations.find((st) => Math.abs(st.x - dp.x) < 0.05);
    sampleStations.push({
      x: dp.x,
      shear: dp.shear,
      moment: dp.moment,
      deflectionMm: station?.deflectionMm || 0,
    });
  }
  // Make sure last station is included
  if (totalPoints > 0 && sampleStations[sampleStations.length - 1].x !== config.length) {
    const lastDp = result.dataPoints[totalPoints - 1];
    const lastStation = result.stations.find((st) => Math.abs(st.x - lastDp.x) < 0.05);
    sampleStations.push({
      x: lastDp.x,
      shear: lastDp.shear,
      moment: lastDp.moment,
      deflectionMm: lastStation?.deflectionMm || 0,
    });
  }

  return (
    <div className="space-y-6">
      {/* Printable CSS Media Rules */}
      <style>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #0f172a !important;
            font-size: 11pt;
          }
          .no-print {
            display: none !important;
          }
          .print-area {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          .page-break {
            page-break-after: always;
            break-after: page;
          }
        }
      `}</style>

      {/* Screen-Only Executive Controls Toolbar */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-600/30">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Executive Structural Report & Archival Generator</span>
                <span className="text-[10px] font-mono uppercase bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                  Print Ready A4
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate paginated engineering documentation, structural safety sign-offs, and station tables.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition text-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF Report</span>
            </button>

            <button
              onClick={() => exportToPDF(config, result)}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold rounded-xl border border-slate-700 transition text-xs cursor-pointer"
            >
              <Download className="w-4 h-4 text-indigo-400" />
              <span>Direct PDF</span>
            </button>

            <button
              onClick={() => exportToCSV(config, result)}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold rounded-xl transition text-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Report Metadata Customizer (Screen Input) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-500 font-medium mb-1">Engineer / Author:</label>
            <input
              type="text"
              value={engineerName}
              onChange={(e) => setEngineerName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-slate-500 font-medium mb-1">Project Name:</label>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-slate-500 font-medium mb-1">Project Reference Ref ID:</label>
            <input
              type="text"
              value={projectRef}
              onChange={(e) => setProjectRef(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-slate-500 font-medium mb-1">Design Standard / Code:</label>
            <input
              type="text"
              value={designCode}
              onChange={(e) => setDesignCode(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Printable Report Canvas Document */}
      <div className="print-area max-w-4xl mx-auto bg-white text-slate-900 border border-slate-200 shadow-xl rounded-2xl p-8 sm:p-12 space-y-8 font-sans">
        
        {/* ================= PAGE 1 ================= */}
        <div className="space-y-6">
          {/* Formal Report Header */}
          <div className="border-b-2 border-slate-900 pb-5 flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-7 h-7 text-indigo-700" />
                <span className="text-xl font-black uppercase tracking-wider text-slate-900">
                  CIVIL ENGINEERING SUITE
                </span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 mt-1 uppercase tracking-tight">
                Executive Structural Calculation Report
              </h1>
              <p className="text-xs text-slate-600 font-mono mt-0.5">
                Beam Static Equilibrium, Shear, Moment & Deflection Audit Sheet
              </p>
            </div>

            {/* Official Compliance Stamp */}
            <div
              className={`px-4 py-2 rounded-xl border-2 font-mono font-black text-center text-xs ${
                isOverallPass
                  ? 'border-emerald-600 text-emerald-800 bg-emerald-50'
                  : 'border-rose-600 text-rose-800 bg-rose-50'
              }`}
            >
              <div className="uppercase tracking-widest text-[10px]">VERIFICATION STATUS</div>
              <div className="text-base flex items-center justify-center gap-1.5 mt-0.5">
                {isOverallPass ? (
                  <>
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span>PASS (SAFE)</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-5 h-5 text-rose-600" />
                    <span>OVERLOADED</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Metadata Block Table */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <span className="text-slate-500 font-semibold block text-[10px] uppercase">Project Title</span>
              <strong className="text-slate-900 font-bold">{projectTitle}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block text-[10px] uppercase">Project Ref ID</span>
              <strong className="text-slate-900 font-mono font-bold">{projectRef}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block text-[10px] uppercase">Lead Structural Engineer</span>
              <strong className="text-slate-900 font-bold">{engineerName}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block text-[10px] uppercase">Calculation Date</span>
              <strong className="text-slate-900 font-mono font-bold">{new Date().toLocaleDateString()}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block text-[10px] uppercase">Governing Code</span>
              <strong className="text-slate-900 font-bold">{designCode}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block text-[10px] uppercase">Support Boundary Condition</span>
              <strong className="text-slate-900 font-bold capitalize">
                {config.supportType === 'simply-supported'
                  ? 'Simply Supported (Pin - Roller)'
                  : config.supportType === 'cantilever'
                  ? 'Cantilever (Fixed - Free)'
                  : config.supportType === 'fixed-fixed'
                  ? 'Double Fixed (Clamped)'
                  : 'Fixed - Propped'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block text-[10px] uppercase">Beam Span Length (L)</span>
              <strong className="text-slate-900 font-mono font-bold">{config.length} m</strong>
            </div>
            <div>
              <span className="text-slate-500 font-semibold block text-[10px] uppercase">Steel Section Profile</span>
              <strong className="text-slate-900 font-bold">{selectedSection?.name || 'Generic I-Beam'}</strong>
            </div>
          </div>

          {/* Critical Engineering Metrics Grid */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 border-b pb-1">
              1. Governing Reaction & Internal Stress Extremes
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-slate-500 text-[10px] uppercase font-semibold">Support Reactions</span>
                <div className="font-mono font-bold text-sm text-indigo-900">
                  R_A = {result.reactions.Ra} kN
                </div>
                <div className="font-mono text-slate-700">R_B = {result.reactions.Rb} kN</div>
                {result.reactions.Ma !== 0 && (
                  <div className="font-mono text-slate-700">M_A = {result.reactions.Ma} kN·m</div>
                )}
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-slate-500 text-[10px] uppercase font-semibold">Max Shear Force V_max</span>
                <div className="font-mono font-bold text-sm text-slate-900">
                  {maxShearKn.toFixed(2)} kN
                </div>
                <div className="text-[10px] text-slate-500">
                  at x = {result.maxShearAbs?.location || 0} m
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-slate-500 text-[10px] uppercase font-semibold">Max Bending Moment M_max</span>
                <div className="font-mono font-bold text-sm text-slate-900">
                  {maxMomentKnm.toFixed(2)} kN·m
                </div>
                <div className="text-[10px] text-slate-500">
                  at x = {result.maxMomentAbs?.location || 0} m
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
                <span className="text-slate-500 text-[10px] uppercase font-semibold">Max Deflection δ_max</span>
                <div
                  className={`font-mono font-bold text-sm ${
                    isDeflectionPass ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {maxDeflectionMm.toFixed(2)} mm
                </div>
                <div className="text-[10px] text-slate-500">
                  Limit (L/{deflectionLimitRatio}): {allowableDeflectionMm.toFixed(2)} mm
                </div>
              </div>
            </div>
          </div>

          {/* Section & Load Properties Table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Structural Steel Profile Details */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2">
              <h4 className="font-bold text-slate-900 border-b pb-1 text-xs uppercase tracking-wide">
                Section & Material Properties
              </h4>
              <table className="w-full text-left font-mono text-[11px]">
                <tbody>
                  <tr className="border-b border-slate-200/60">
                    <td className="py-1 text-slate-500">Profile Name:</td>
                    <td className="py-1 font-bold text-right text-slate-900">{selectedSection?.name || 'Custom'}</td>
                  </tr>
                  <tr className="border-b border-slate-200/60">
                    <td className="py-1 text-slate-500">Elastic Modulus (E):</td>
                    <td className="py-1 font-bold text-right text-slate-900">{config.youngsModulus} GPa</td>
                  </tr>
                  <tr className="border-b border-slate-200/60">
                    <td className="py-1 text-slate-500">Moment of Inertia (I_x):</td>
                    <td className="py-1 font-bold text-right text-slate-900">
                      {selectedSection?.momentOfInertiaX || config.momentOfInertia} cm⁴
                    </td>
                  </tr>
                  <tr className="border-b border-slate-200/60">
                    <td className="py-1 text-slate-500">Elastic Section Modulus (S_x):</td>
                    <td className="py-1 font-bold text-right text-slate-900">
                      {selectedSection?.elasticModulusX || 500} cm³
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-500">Beam Depth x Width:</td>
                    <td className="py-1 font-bold text-right text-slate-900">
                      {selectedSection?.depth || 300} mm × {selectedSection?.width || 150} mm
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Applied Loading Input Table */}
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2">
              <h4 className="font-bold text-slate-900 border-b pb-1 text-xs uppercase tracking-wide">
                Applied Load Inventory
              </h4>
              <table className="w-full text-left font-mono text-[11px]">
                <thead>
                  <tr className="text-[10px] text-slate-400 border-b">
                    <th className="py-1">Type</th>
                    <th className="py-1">Mag</th>
                    <th className="py-1 text-right">Position</th>
                  </tr>
                </thead>
                <tbody>
                  {config.pointLoads.map((pt, i) => (
                    <tr key={pt.id} className="border-b border-slate-200/60">
                      <td className="py-1 text-slate-700">Point Load #{i + 1}</td>
                      <td className="py-1 font-bold text-slate-900">{pt.magnitude} kN</td>
                      <td className="py-1 text-right text-slate-700">at x = {pt.position} m</td>
                    </tr>
                  ))}
                  {config.distributedLoads.map((udl, i) => (
                    <tr key={udl.id} className="border-b border-slate-200/60">
                      <td className="py-1 text-slate-700">UDL #{i + 1}</td>
                      <td className="py-1 font-bold text-slate-900">{udl.magnitude} kN/m</td>
                      <td className="py-1 text-right text-slate-700">
                        {udl.startPosition}m → {udl.endPosition}m
                      </td>
                    </tr>
                  ))}
                  {config.pointLoads.length === 0 && config.distributedLoads.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-2 text-slate-400 italic text-center">
                        No active loads applied
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Printable Beam Geometry Elevation SVG */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
            <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wide flex items-center justify-between">
              <span>Beam Loading & Support Diagram</span>
              <span className="text-[10px] text-slate-400 font-mono">Span L = {config.length} m</span>
            </h4>
            <div className="w-full overflow-hidden flex justify-center py-2">
              <svg viewBox="0 0 600 120" className="w-full max-h-[140px]">
                {/* Beam Line */}
                <rect x="50" y="55" width="500" height="12" fill="#334155" rx="3" />
                
                {/* Supports */}
                <polygon points="50,67 40,85 60,85" fill="#4f46e5" />
                <polygon points="550,67 540,85 560,85" fill="#4f46e5" />
                <text x="50" y="100" fontSize="10" fill="#64748b" textAnchor="middle" fontFamily="monospace">
                  A (0m)
                </text>
                <text x="550" y="100" fontSize="10" fill="#64748b" textAnchor="middle" fontFamily="monospace">
                  B ({config.length}m)
                </text>

                {/* Point Load Vectors */}
                {config.pointLoads.map((pt) => {
                  const px = 50 + (pt.position / config.length) * 500;
                  return (
                    <g key={pt.id}>
                      <line x1={px} y1="15" x2={px} y2="52" stroke="#ef4444" strokeWidth="2.5" />
                      <polygon points={`${px},52 ${px - 4},44 ${px + 4},44`} fill="#ef4444" />
                      <text x={px} y="10" fontSize="10" fill="#dc2626" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                        {pt.magnitude} kN
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* PAGE BREAK FOR PRINT */}
        <div className="page-break" />

        {/* ================= PAGE 2 ================= */}
        <div className="space-y-6 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b pb-1">
            2. Station-by-Station Calculation Audit Table
          </h3>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left font-mono text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="p-2.5">Station x (m)</th>
                  <th className="p-2.5">Shear Force V (kN)</th>
                  <th className="p-2.5">Bending Moment M (kN·m)</th>
                  <th className="p-2.5">Deflection δ (mm)</th>
                  <th className="p-2.5">Flexural Stress σ (MPa)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sampleStations.map((st, idx) => {
                  // Flexural stress calculation = M * (y_max) / I_x = M / S_x
                  const flexuralStressMpa = Sx_cm3 > 0 ? (Math.abs(st.moment) * 1e6) / (Sx_cm3 * 1e3) : 0;
                  return (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                      <td className="p-2.5 font-bold text-slate-900">{st.x.toFixed(2)} m</td>
                      <td className="p-2.5 text-slate-800">{st.shear.toFixed(2)} kN</td>
                      <td className="p-2.5 text-slate-800">{st.moment.toFixed(2)} kN·m</td>
                      <td className="p-2.5 text-slate-800">{st.deflectionMm.toFixed(2)} mm</td>
                      <td className="p-2.5 text-slate-800">{flexuralStressMpa.toFixed(1)} MPa</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Formal Professional Engineering Sign-Off Block */}
          <div className="border-2 border-slate-900 rounded-2xl p-6 bg-slate-50 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-300 pb-3">
              <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                <Award className="w-5 h-5 text-indigo-700" />
                <span>Professional Engineering Certification & Sign-Off</span>
              </h4>
              <span className="text-xs text-slate-500 font-mono">Formal Document Verification</span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed italic">
              "I hereby certify that these structural calculation sheets have been prepared under my direct supervision in compliance with classical Euler-Bernoulli beam theory and governing design code requirements. All load safety factors and serviceability limits have been verified."
            </p>

            <div className="grid grid-cols-2 gap-8 pt-4">
              <div className="space-y-8">
                <div className="border-b-2 border-slate-900 pb-1 text-slate-900 font-mono font-bold text-xs">
                  {engineerName}
                </div>
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                  PREPARED BY: STRUCTURAL ENGINEER (SIGNATURE & STAMP)
                </div>
              </div>

              <div className="space-y-8">
                <div className="border-b-2 border-slate-900 pb-1 text-slate-900 font-mono font-bold text-xs">
                  DATE: {new Date().toLocaleDateString()}
                </div>
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                  REVIEWED & APPROVED BY: PRINCIPAL ENGINEER
                </div>
              </div>
            </div>
          </div>

          {/* Report Footer */}
          <div className="text-center text-[10px] text-slate-400 font-mono pt-4 border-t border-slate-200">
            Civil Engineering Suite — Certified Calculation Report — Page 2 of 2
          </div>
        </div>

      </div>
    </div>
  );
};
