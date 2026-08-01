import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { BeamWireframeViewer, SectionType } from './BeamWireframeViewer';
import { Box, Eye, Layers } from 'lucide-react';

interface BeamVisualizerProps {
  config: BeamConfig;
  result?: AnalysisResult;
  selectedX?: number | null;
  onSelectPosition?: (x: number) => void;
}

const BeamVisualizerComponent: React.FC<BeamVisualizerProps> = ({ config, result, selectedX, onSelectPosition }) => {
  const { length, supportType, pointLoads, udls } = config;
  const safeL = Math.max(0.1, length);

  const [isWireframeMode, setIsWireframeMode] = useState<boolean>(false);

  // SVG viewport dimensions
  const svgWidth = 800;
  const svgHeight = 220;
  const paddingX = 70;
  const beamY = 110;
  const drawWidth = svgWidth - 2 * paddingX;

  // X coordinate mapping helper
  const mapX = (x: number) => paddingX + (Math.min(Math.max(0, x), safeL) / safeL) * drawWidth;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onSelectPosition) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    // convert clickX to ratio
    const normalizedSvgX = (clickX / rect.width) * svgWidth;
    if (normalizedSvgX >= paddingX && normalizedSvgX <= svgWidth - paddingX) {
      const realX = ((normalizedSvgX - paddingX) / drawWidth) * safeL;
      onSelectPosition(Number(realX.toFixed(2)));
    }
  };

  // Dummy fallback result if not passed
  const dummyResult: AnalysisResult = result || {
    reactions: { Ra: 0, Rb: 0, Ma: 0 },
    maxShear: { value: 0, location: 0 },
    maxMoment: { value: 0, location: 0 },
    maxDeflection: { value: 0, location: 0 },
    zeroShearPoints: [],
    inflectionPoints: [],
    dataPoints: [],
  };

  if (isWireframeMode) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Structural Render Mode:
          </span>
          <button
            onClick={() => setIsWireframeMode(false)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <Eye className="w-3.5 h-3.5 text-blue-400" /> Switch to 2D Standard View
          </button>
        </div>
        <BeamWireframeViewer
          config={config}
          result={dummyResult}
          selectedX={selectedX !== undefined ? selectedX : null}
          onSelectPosition={onSelectPosition}
        />
      </div>
    );
  }

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-white shadow-lg relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            2D Beam Structural Model ({supportType === 'simply-supported' ? 'Simply Supported' : 'Cantilever'})
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsWireframeMode(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-cyan-950/90 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 text-xs font-semibold transition"
          >
            <Box className="w-3.5 h-3.5 text-cyan-400" /> 3D Wireframe View
          </button>
          <span className="text-xs font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
            Span L = {length}m
          </span>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto min-w-[600px] cursor-crosshair select-none"
          onClick={handleSvgClick}
        >
          <defs>
            {/* Arrow Marker for Point Loads */}
            <marker
              id="arrowhead-red"
              markerWidth="8"
              markerHeight="8"
              refX="4"
              refY="7"
              orient="auto"
            >
              <path d="M 0 0 L 4 7 L 8 0 Z" fill="#ef4444" />
            </marker>
            <marker
              id="arrowhead-small"
              markerWidth="6"
              markerHeight="6"
              refX="3"
              refY="5"
              orient="auto"
            >
              <path d="M 0 0 L 3 5 L 6 0 Z" fill="#38bdf8" />
            </marker>

            {/* Pattern for Fixed Support Hatching */}
            <pattern id="fixedHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="10" stroke="#64748b" strokeWidth="2" />
            </pattern>

            {/* Linear gradient for beam element */}
            <linearGradient id="beamGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="50%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>

          {/* Grid axis baseline & ticks */}
          <line
            x1={paddingX}
            y1={beamY + 50}
            x2={svgWidth - paddingX}
            y2={beamY + 50}
            stroke="#334155"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Dimension Line */}
          <line x1={paddingX} y1={beamY + 65} x2={svgWidth - paddingX} y2={beamY + 65} stroke="#64748b" strokeWidth="1" />
          <line x1={paddingX} y1={beamY + 58} x2={paddingX} y2={beamY + 72} stroke="#64748b" strokeWidth="1" />
          <line x1={svgWidth - paddingX} y1={beamY + 58} x2={svgWidth - paddingX} y2={beamY + 72} stroke="#64748b" strokeWidth="1" />
          <text x={svgWidth / 2} y={beamY + 78} fill="#94a3b8" fontSize="11" textAnchor="middle" className="font-mono">
            {length} m
          </text>

          {/* UDL Renderings */}
          {udls.map((udl, idx) => {
            const x1 = mapX(udl.startPos);
            const x2 = mapX(udl.endPos);
            const wWidth = Math.max(8, x2 - x1);
            const udlHeight = 32;
            const topY = beamY - 14 - udlHeight;

            // Generate small downward arrows across UDL block
            const arrowCount = Math.max(2, Math.floor(wWidth / 14));
            const arrows = [];
            for (let i = 0; i <= arrowCount; i++) {
              const ax = x1 + (i / arrowCount) * wWidth;
              arrows.push(ax);
            }

            return (
              <g key={udl.id || idx} className="group cursor-pointer">
                {/* UDL Rectangle fill */}
                <rect
                  x={x1}
                  y={topY}
                  width={wWidth}
                  height={udlHeight}
                  fill="rgba(56, 189, 248, 0.15)"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  rx="2"
                />
                {/* Downward arrows */}
                {arrows.map((ax, aIdx) => (
                  <line
                    key={aIdx}
                    x1={ax}
                    y1={topY + 2}
                    x2={ax}
                    y2={beamY - 15}
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    markerEnd="url(#arrowhead-small)"
                  />
                ))}
                {/* UDL Value Badge */}
                <text
                  x={x1 + wWidth / 2}
                  y={topY - 6}
                  fill="#38bdf8"
                  fontSize="11"
                  fontWeight="600"
                  textAnchor="middle"
                  className="font-mono"
                >
                  w = {udl.magnitude} kN/m
                </text>
              </g>
            );
          })}

          {/* Point Load Arrows */}
          {pointLoads.map((pl, idx) => {
            const px = mapX(pl.position);
            const arrowLen = 45;
            const startY = beamY - 14 - arrowLen;
            const endY = beamY - 14;

            return (
              <g key={pl.id || idx} className="group cursor-pointer">
                <line
                  x1={px}
                  y1={startY}
                  x2={px}
                  y2={endY}
                  stroke="#ef4444"
                  strokeWidth="2.5"
                  markerEnd="url(#arrowhead-red)"
                />
                {/* Magnitude Label */}
                <rect
                  x={px - 32}
                  y={startY - 18}
                  width="64"
                  height="16"
                  fill="#7f1d1d"
                  stroke="#b91c1c"
                  strokeWidth="1"
                  rx="4"
                />
                <text
                  x={px}
                  y={startY - 6}
                  fill="#fecaca"
                  fontSize="10"
                  fontWeight="700"
                  textAnchor="middle"
                  className="font-mono"
                >
                  P = {pl.magnitude} kN
                </text>
                {/* Position Marker line */}
                <text x={px} y={beamY + 44} fill="#f87171" fontSize="10" textAnchor="middle" className="font-mono">
                  {pl.position}m
                </text>
              </g>
            );
          })}

          {/* Beam Structural Element */}
          <rect
            x={paddingX}
            y={beamY - 12}
            width={drawWidth}
            height="18"
            fill="url(#beamGrad)"
            stroke="#cbd5e1"
            strokeWidth="1.5"
            rx="3"
          />

          {/* Support Visualizations */}
          {supportType === 'simply-supported' ? (
            <>
              {/* Left Pin Support at x = 0 */}
              <g transform={`translate(${paddingX}, ${beamY + 6})`}>
                <polygon points="0,0 -12,18 12,18" fill="#3b82f6" stroke="#60a5fa" strokeWidth="1.5" />
                <line x1="-18" y1="18" x2="18" y2="18" stroke="#94a3b8" strokeWidth="2" />
                {/* Hatch ground */}
                <line x1="-16" y1="22" x2="-8" y2="18" stroke="#64748b" strokeWidth="1.5" />
                <line x1="-6" y1="22" x2="2" y2="18" stroke="#64748b" strokeWidth="1.5" />
                <line x1="4" y1="22" x2="12" y2="18" stroke="#64748b" strokeWidth="1.5" />
                <text x="0" y="32" fill="#60a5fa" fontSize="10" fontWeight="700" textAnchor="middle">
                  A (Pin)
                </text>
              </g>

              {/* Right Roller Support at x = L */}
              <g transform={`translate(${svgWidth - paddingX}, ${beamY + 6})`}>
                <polygon points="0,0 -12,14 12,14" fill="#3b82f6" stroke="#60a5fa" strokeWidth="1.5" />
                {/* Roller Wheels */}
                <circle cx="-6" cy="18" r="3" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="1" />
                <circle cx="6" cy="18" r="3" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="1" />
                <line x1="-16" y1="22" x2="16" y2="22" stroke="#94a3b8" strokeWidth="2" />
                <text x="0" y="34" fill="#60a5fa" fontSize="10" fontWeight="700" textAnchor="middle">
                  B (Roller)
                </text>
              </g>
            </>
          ) : (
            <>
              {/* Cantilever Fixed Support at x = 0 */}
              <g transform={`translate(${paddingX}, ${beamY - 25})`}>
                {/* Fixed Wall Rectangle with hatching */}
                <rect x="-16" y="0" width="16" height="50" fill="url(#fixedHatch)" stroke="#64748b" strokeWidth="1.5" />
                <line x1="0" y1="0" x2="0" y2="50" stroke="#3b82f6" strokeWidth="3" />
                <text x="-24" y="28" fill="#60a5fa" fontSize="10" fontWeight="700" textAnchor="end">
                  Fixed A
                </text>
              </g>
              {/* Free End at x = L */}
              <g transform={`translate(${svgWidth - paddingX}, ${beamY + 6})`}>
                <circle cx="0" cy="0" r="4" fill="#f59e0b" />
                <text x="0" y="22" fill="#f59e0b" fontSize="10" fontWeight="700" textAnchor="middle">
                  Free End B
                </text>
              </g>
            </>
          )}

          {/* Selected Position Highlight Indicator */}
          {selectedX !== undefined && selectedX !== null && selectedX >= 0 && selectedX <= safeL && (
            <g transform={`translate(${mapX(selectedX)}, 0)`}>
              <line x1="0" y1="15" x2="0" y2={svgHeight - 15} stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 3" />
              <circle cx="0" cy={beamY - 3} r="5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
              <rect x="-35" y="10" width="70" height="18" fill="#f59e0b" rx="4" />
              <text x="0" y="23" fill="#0f172a" fontSize="10" fontWeight="800" textAnchor="middle" className="font-mono">
                x = {selectedX}m
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-2">
        <span>Tip: Click anywhere along the beam to inspect precise shear & bending moment values.</span>
        <div className="flex items-center gap-3 font-mono">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-red-500"></span> Point Load
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-sky-400"></span> UDL
          </span>
        </div>
      </div>
    </div>
  );
};

export const BeamVisualizer = React.memo(BeamVisualizerComponent);
