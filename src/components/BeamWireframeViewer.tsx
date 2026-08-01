import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { Box, Layers, Eye, Grid, Maximize2, RotateCcw, Compass } from 'lucide-react';

interface BeamWireframeViewerProps {
  config: BeamConfig;
  result: AnalysisResult;
  selectedX: number | null;
  onSelectPosition?: (x: number) => void;
}

export type SectionType = 'i-beam' | 'hollow-box' | 'pipe' | 'rectangle';

const BeamWireframeViewerComponent: React.FC<BeamWireframeViewerProps> = ({
  config,
  result,
  selectedX,
  onSelectPosition,
}) => {
  const { length, supportType } = config;
  const safeL = Math.max(0.1, length);

  const [sectionType, setSectionType] = useState<SectionType>('i-beam');
  const [wireframeTheme, setWireframeTheme] = useState<'neon-cyan' | 'matrix-green' | 'blueprint-blue'>('neon-cyan');
  const [showStressGrid, setShowStressGrid] = useState<boolean>(true);
  const [showDeflectionWire, setShowDeflectionWire] = useState<boolean>(true);
  const [meshDensity, setMeshDensity] = useState<number>(12); // Number of longitudinal cross-section wire frames
  const [viewAngle, setViewAngle] = useState<'iso' | 'top' | 'side' | 'front'>('iso');

  const currentX = selectedX !== null ? Math.min(Math.max(0, selectedX), safeL) : Number((safeL / 2).toFixed(2));

  // Color mappings based on selected wireframe theme
  const themeColors = {
    'neon-cyan': {
      bg: 'bg-slate-950',
      border: 'border-cyan-900/60',
      beamWire: '#06b6d4',
      gridWire: '#155e75',
      nodeColor: '#38bdf8',
      deflectWire: '#f43f5e',
      textAccent: 'text-cyan-400',
    },
    'matrix-green': {
      bg: 'bg-black',
      border: 'border-emerald-900/60',
      beamWire: '#10b981',
      gridWire: '#065f46',
      nodeColor: '#34d399',
      deflectWire: '#f59e0b',
      textAccent: 'text-emerald-400',
    },
    'blueprint-blue': {
      bg: 'bg-slate-900',
      border: 'border-blue-900/60',
      beamWire: '#3b82f6',
      gridWire: '#1e3a8a',
      nodeColor: '#60a5fa',
      deflectWire: '#ec4899',
      textAccent: 'text-blue-400',
    },
  }[wireframeTheme];

  // SVG viewport
  const svgW = 800;
  const svgH = 320;

  // 3D Isometric projection math helper
  // Transforms 3D coordinates (x: 0..L, y: depth/height, z: width) to 2D SVG canvas (px, py)
  const project3D = (x: number, y: number, z: number) => {
    // Normalized x from 0 to 1
    const normX = x / safeL;

    if (viewAngle === 'top') {
      const px = 100 + normX * 600;
      const py = 160 + z * 1.5;
      return { px, py };
    }

    if (viewAngle === 'side') {
      const px = 100 + normX * 600;
      const py = 160 - y * 1.5;
      return { px, py };
    }

    if (viewAngle === 'front') {
      const px = 400 + z * 2.5;
      const py = 160 - y * 2.5;
      return { px, py };
    }

    // Default Isometric angle
    // Iso X axis runs diagonally down-right, Iso Y runs up, Iso Z runs down-left
    const isoXStep = 540;
    const isoZStep = 70;
    const originX = 130;
    const originY = 190;

    const px = originX + normX * isoXStep - z * 0.9;
    const py = originY - y * 1.2 + normX * (isoZStep * 0.4) + z * 0.5;
    return { px, py };
  };

  // Generate wireframe cross-section points (y, z relative to centroid)
  const getSectionOutline = (type: SectionType) => {
    if (type === 'i-beam') {
      // I-beam shape points (y, z)
      return [
        { y: 35, z: -25 }, { y: 35, z: 25 }, { y: 25, z: 25 }, { y: 25, z: 6 },
        { y: -25, z: 6 }, { y: -25, z: 25 }, { y: -35, z: 25 }, { y: -35, z: -25 },
        { y: -25, z: -25 }, { y: -25, z: -6 }, { y: 25, z: -6 }, { y: 25, z: -25 }
      ];
    } else if (type === 'hollow-box') {
      // Hollow Rectangular Tube
      return [
        { y: 30, z: -20 }, { y: 30, z: 20 }, { y: -30, z: 20 }, { y: -30, z: -20 }
      ];
    } else if (type === 'pipe') {
      // Octagonal approximation for 3D pipe wireframe
      const pts = [];
      const r = 28;
      for (let i = 0; i < 8; i++) {
        const rad = (i * Math.PI) / 4;
        pts.push({ y: r * Math.sin(rad), z: r * Math.cos(rad) });
      }
      return pts;
    } else {
      // Solid Rectangle
      return [
        { y: 30, z: -20 }, { y: 30, z: 20 }, { y: -30, z: 20 }, { y: -30, z: -20 }
      ];
    }
  };

  const outlinePts = getSectionOutline(sectionType);

  // Generate station X positions along the beam L
  const stationXs: number[] = [];
  for (let i = 0; i <= meshDensity; i++) {
    stationXs.push((i / meshDensity) * safeL);
  }

  return (
    <div className={`${themeColors.bg} border ${themeColors.border} rounded-xl p-5 shadow-2xl space-y-4 text-white relative overflow-hidden`}>
      {/* Header & Wireframe Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-cyan-950/80 text-cyan-400 border border-cyan-800">
            <Box className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <span>3D Structural Wireframe & Finite Node Mesh</span>
              <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-cyan-800/80 ${themeColors.textAccent} bg-slate-900`}>
                3D CAD Model
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Interactive 3D skeletal wireframe representation of cross-section geometry, structural nodes & deflection grid
            </p>
          </div>
        </div>

        {/* View Angles & Theme Selector */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {/* Section Geometry selector */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setSectionType('i-beam')}
              className={`px-2 py-1 rounded text-[11px] font-semibold transition ${
                sectionType === 'i-beam' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              I-Beam
            </button>
            <button
              onClick={() => setSectionType('hollow-box')}
              className={`px-2 py-1 rounded text-[11px] font-semibold transition ${
                sectionType === 'hollow-box' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Hollow Box
            </button>
            <button
              onClick={() => setSectionType('pipe')}
              className={`px-2 py-1 rounded text-[11px] font-semibold transition ${
                sectionType === 'pipe' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Pipe
            </button>
            <button
              onClick={() => setSectionType('rectangle')}
              className={`px-2 py-1 rounded text-[11px] font-semibold transition ${
                sectionType === 'rectangle' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Rect
            </button>
          </div>

          {/* Camera View Angle */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setViewAngle('iso')}
              className={`px-2 py-1 rounded text-[11px] transition ${
                viewAngle === 'iso' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Isometric 3D view"
            >
              3D Iso
            </button>
            <button
              onClick={() => setViewAngle('side')}
              className={`px-2 py-1 rounded text-[11px] transition ${
                viewAngle === 'side' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Side Elevation view"
            >
              Side
            </button>
            <button
              onClick={() => setViewAngle('top')}
              className={`px-2 py-1 rounded text-[11px] transition ${
                viewAngle === 'top' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Top Plan view"
            >
              Top
            </button>
            <button
              onClick={() => setViewAngle('front')}
              className={`px-2 py-1 rounded text-[11px] transition ${
                viewAngle === 'front' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Front Cross-Section view"
            >
              Front
            </button>
          </div>
        </div>
      </div>

      {/* SVG 3D Canvas Visualizer */}
      <div className="relative w-full overflow-x-auto bg-slate-950/90 rounded-xl border border-slate-800 p-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto min-w-[650px] select-none cursor-crosshair"
          onClick={(e) => {
            if (!onSelectPosition) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const norm = Math.max(0, Math.min(1, (clickX - 100) / 580));
            onSelectPosition(Number((norm * safeL).toFixed(2)));
          }}
        >
          <defs>
            {/* Grid Pattern */}
            <pattern id="wfGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.8" />
            </pattern>
          </defs>

          {/* Background Grid */}
          <rect width={svgW} height={svgH} fill="url(#wfGrid)" opacity="0.6" />

          {/* Render Ground Reference Datum Lines */}
          {stationXs.map((stX, idx) => {
            const pBase = project3D(stX, -60, 0);
            return (
              <circle
                key={idx}
                cx={pBase.px}
                cy={pBase.py}
                r="1.5"
                fill="#334155"
              />
            );
          })}

          {/* Longitudinal Wireframes (Connecting matching section outline points from x=0 to x=L) */}
          {outlinePts.map((pt, ptIdx) => {
            const pathD = stationXs.map((stX, sIdx) => {
              const proj = project3D(stX, pt.y, pt.z);
              return `${sIdx === 0 ? 'M' : 'L'} ${proj.px.toFixed(1)} ${proj.py.toFixed(1)}`;
            }).join(' ');

            return (
              <path
                key={ptIdx}
                d={pathD}
                fill="none"
                stroke={themeColors.beamWire}
                strokeWidth="1.2"
                strokeOpacity="0.85"
              />
            );
          })}

          {/* Cross-Section Frame Ribs at each Station X */}
          {stationXs.map((stX, stIdx) => {
            const sectionPoints = outlinePts.map((pt) => project3D(stX, pt.y, pt.z));
            const polyD = sectionPoints.map((p, pIdx) => `${pIdx === 0 ? 'M' : 'L'} ${p.px.toFixed(1)} ${p.py.toFixed(1)}`).join(' ') + ' Z';

            const isEnd = stIdx === 0 || stIdx === stationXs.length - 1;

            return (
              <g key={stIdx}>
                <path
                  d={polyD}
                  fill={isEnd ? 'rgba(6, 182, 212, 0.15)' : 'none'}
                  stroke={isEnd ? '#38bdf8' : themeColors.gridWire}
                  strokeWidth={isEnd ? '2' : '1'}
                  strokeDasharray={isEnd ? 'none' : '2 2'}
                />
                {/* Finite Element Nodes at section corners */}
                {sectionPoints.map((sp, spIdx) => (
                  <circle
                    key={spIdx}
                    cx={sp.px}
                    cy={sp.py}
                    r={isEnd ? '2.5' : '1.5'}
                    fill={themeColors.nodeColor}
                  />
                ))}
              </g>
            );
          })}

          {/* Longitudinal Center Neutral Axis (N.A.) Line */}
          {(() => {
            const naStart = project3D(0, 0, 0);
            const naEnd = project3D(safeL, 0, 0);
            return (
              <line
                x1={naStart.px}
                y1={naStart.py}
                x2={naEnd.px}
                y2={naEnd.py}
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            );
          })()}

          {/* Probed Station Marker Frame (highlighted wireframe slice at selectedX) */}
          {(() => {
            const probedProjPts = outlinePts.map((pt) => project3D(currentX, pt.y, pt.z));
            const probedPoly = probedProjPts.map((p, pIdx) => `${pIdx === 0 ? 'M' : 'L'} ${p.px.toFixed(1)} ${p.py.toFixed(1)}`).join(' ') + ' Z';
            const centerP = project3D(currentX, 0, 0);

            return (
              <g className="animate-pulse">
                <path
                  d={probedPoly}
                  fill="rgba(245, 158, 11, 0.2)"
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                />
                {/* Probed Center Dot */}
                <circle cx={centerP.px} cy={centerP.py} r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
                <text x={centerP.px} y={centerP.py - 45} fill="#f59e0b" fontSize="11" fontWeight="800" textAnchor="middle" className="font-mono">
                  x = {currentX.toFixed(2)}m
                </text>
              </g>
            );
          })()}

          {/* Load Vectors in 3D Wireframe */}
          {config.pointLoads.map((pl, idx) => {
            const pTop = project3D(pl.position, 90, 0);
            const pBase = project3D(pl.position, 35, 0);
            return (
              <g key={pl.id || idx}>
                <line
                  x1={pTop.px}
                  y1={pTop.py}
                  x2={pBase.px}
                  y2={pBase.py}
                  stroke="#ef4444"
                  strokeWidth="2.5"
                />
                <polygon
                  points={`${pBase.px},${pBase.py} ${pBase.px - 4},${pBase.py - 8} ${pBase.px + 4},${pBase.py - 8}`}
                  fill="#ef4444"
                />
                <text x={pTop.px} y={pTop.py - 6} fill="#fca5a5" fontSize="10" fontWeight="700" textAnchor="middle" className="font-mono">
                  P={pl.magnitude}kN
                </text>
              </g>
            );
          })}

          {/* Support Reaction Wireframe Icons */}
          {(() => {
            const supA = project3D(0, -35, 0);
            const supB = project3D(safeL, -35, 0);

            return (
              <>
                {/* Support A */}
                <g transform={`translate(${supA.px}, ${supA.py})`}>
                  <polygon points="0,0 -8,12 8,12" fill="#3b82f6" stroke="#60a5fa" strokeWidth="1" />
                  <text x="0" y="22" fill="#60a5fa" fontSize="9" fontWeight="700" textAnchor="middle">
                    A ({result.reactions.Ra.toFixed(1)}kN)
                  </text>
                </g>
                {/* Support B */}
                <g transform={`translate(${supB.px}, ${supB.py})`}>
                  {supportType === 'simply-supported' ? (
                    <>
                      <polygon points="0,0 -8,10 8,10" fill="#3b82f6" stroke="#60a5fa" strokeWidth="1" />
                      <circle cx="-4" cy="13" r="2" fill="#94a3b8" />
                      <circle cx="4" cy="13" r="2" fill="#94a3b8" />
                      <text x="0" y="24" fill="#60a5fa" fontSize="9" fontWeight="700" textAnchor="middle">
                        B ({result.reactions.Rb.toFixed(1)}kN)
                      </text>
                    </>
                  ) : (
                    <text x="0" y="16" fill="#f59e0b" fontSize="9" fontWeight="700" textAnchor="middle">
                      Free End
                    </text>
                  )}
                </g>
              </>
            );
          })()}
        </svg>
      </div>

      {/* Wireframe Controls & Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-t border-slate-800/80 pt-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer text-slate-300">
            <input
              type="checkbox"
              checked={showStressGrid}
              onChange={(e) => setShowStressGrid(e.target.checked)}
              className="rounded accent-cyan-500"
            />
            <span>Show Finite Nodes ({stationXs.length * outlinePts.length} nodes)</span>
          </label>

          <div className="flex items-center gap-2 text-slate-400">
            <span>Mesh Density:</span>
            <input
              type="range"
              min="4"
              max="24"
              value={meshDensity}
              onChange={(e) => setMeshDensity(parseInt(e.target.value) || 12)}
              className="w-24 accent-cyan-500 cursor-pointer"
            />
            <span className="font-mono text-cyan-400 font-bold">{meshDensity} frames</span>
          </div>
        </div>

        {/* Theme Toggles */}
        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <span className="text-slate-400">Theme:</span>
          <button
            onClick={() => setWireframeTheme('neon-cyan')}
            className={`px-2 py-0.5 rounded border ${
              wireframeTheme === 'neon-cyan'
                ? 'bg-cyan-950 text-cyan-300 border-cyan-700 font-bold'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            Cyber Cyan
          </button>
          <button
            onClick={() => setWireframeTheme('matrix-green')}
            className={`px-2 py-0.5 rounded border ${
              wireframeTheme === 'matrix-green'
                ? 'bg-emerald-950 text-emerald-300 border-emerald-700 font-bold'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            Matrix
          </button>
          <button
            onClick={() => setWireframeTheme('blueprint-blue')}
            className={`px-2 py-0.5 rounded border ${
              wireframeTheme === 'blueprint-blue'
                ? 'bg-blue-950 text-blue-300 border-blue-700 font-bold'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            CAD Blueprint
          </button>
        </div>
      </div>
    </div>
  );
};

export const BeamWireframeViewer = React.memo(BeamWireframeViewerComponent);
