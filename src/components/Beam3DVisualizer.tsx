import React, { useState } from 'react';
import { BeamConfig, AnalysisResult } from '../types/engineering';
import { Box, RotateCw, Sparkles, Layers, Sliders, Eye } from 'lucide-react';

interface Beam3DVisualizerProps {
  config: BeamConfig;
  result: AnalysisResult;
}

export const Beam3DVisualizer: React.FC<Beam3DVisualizerProps> = ({ config, result }) => {
  const [yawAngle, setYawAngle] = useState<number>(25); // degrees
  const [pitchAngle, setPitchAngle] = useState<number>(20); // degrees
  const [deflectionScale3D, setDeflectionScale3D] = useState<number>(15);
  const [showStressColoring, setShowStressColoring] = useState<boolean>(true);

  const SVG_WIDTH = 700;
  const SVG_HEIGHT = 320;
  const centerX = SVG_WIDTH / 2;
  const centerY = SVG_HEIGHT / 2 + 10;

  // Transform 3D coordinates (x, y, z) into 2D SVG projection
  const radYaw = (yawAngle * Math.PI) / 180;
  const radPitch = (pitchAngle * Math.PI) / 180;

  const project3D = (x: number, y: number, z: number) => {
    // x: beam length axis (-span/2 to +span/2)
    // y: vertical deflection axis (downwards positive)
    // z: cross-section width axis (-w/2 to +w/2)

    // Yaw rotation around vertical axis Y
    const xRot = x * Math.cos(radYaw) + z * Math.sin(radYaw);
    const zRot = -x * Math.sin(radYaw) + z * Math.cos(radYaw);

    // Pitch rotation around horizontal axis X
    const yRot = y * Math.cos(radPitch) - zRot * Math.sin(radPitch);

    const projectedX = centerX + xRot * 45;
    const projectedY = centerY + yRot * 45;

    return { x: projectedX, y: projectedY };
  };

  const span = config.length;
  const beamWidth3D = 0.8; // z-width in 3D units
  const beamHeight3D = 1.0; // y-height in 3D units

  // Create 3D slices along length
  const numSegments = 30;
  const dx = span / numSegments;

  const slices = [];
  for (let i = 0; i <= numSegments; i++) {
    const xPos = i * dx;
    const xCent = xPos - span / 2;

    // Get deflection at xPos from analysis data
    const station = result.stations.find((st) => Math.abs(st.x - xPos) <= dx / 2);
    const deflMm = station?.deflectionMm || 0;
    const momentKnm = station?.momentKnm || 0;

    // Magnified deflection in 3D space (y down)
    const yDefl3D = (deflMm / 1000) * deflectionScale3D;

    // 4 corners of cross section at station i:
    // Top-Left, Top-Right, Bottom-Right, Bottom-Left
    const pTopLeft = project3D(xCent, yDefl3D - beamHeight3D / 2, -beamWidth3D / 2);
    const pTopRight = project3D(xCent, yDefl3D - beamHeight3D / 2, beamWidth3D / 2);
    const pBotRight = project3D(xCent, yDefl3D + beamHeight3D / 2, beamWidth3D / 2);
    const pBotLeft = project3D(xCent, yDefl3D + beamHeight3D / 2, -beamWidth3D / 2);

    slices.push({
      xPos,
      momentKnm,
      deflMm,
      pTopLeft,
      pTopRight,
      pBotRight,
      pBotLeft,
    });
  }

  // Generate 3D Top, Front, and Side Polygon Paths
  const topFacePolygons = [];
  const frontFacePolygons = [];

  for (let i = 0; i < slices.length - 1; i++) {
    const s1 = slices[i];
    const s2 = slices[i + 1];

    // Color intensity based on moment magnitude
    const maxM = Math.max(Math.abs(result.maxMoment?.value || 1), 1);
    const normM = Math.min(Math.abs(s1.momentKnm) / maxM, 1);

    // Red = compression top, Blue = tension bottom
    const topColor = showStressColoring
      ? s1.momentKnm > 0
        ? `rgba(239, 68, 68, ${0.3 + normM * 0.6})` // Top compression (red)
        : `rgba(59, 130, 246, ${0.3 + normM * 0.6})` // Top tension (blue)
      : `rgba(99, 102, 241, 0.4)`;

    const frontColor = showStressColoring
      ? `rgba(16, 185, 129, ${0.3 + normM * 0.5})`
      : `rgba(79, 70, 229, 0.5)`;

    const topPath = `M ${s1.pTopLeft.x} ${s1.pTopLeft.y} L ${s1.pTopRight.x} ${s1.pTopRight.y} L ${s2.pTopRight.x} ${s2.pTopRight.y} L ${s2.pTopLeft.x} ${s2.pTopLeft.y} Z`;
    const frontPath = `M ${s1.pTopRight.x} ${s1.pTopRight.y} L ${s1.pBotRight.x} ${s1.pBotRight.y} L ${s2.pBotRight.x} ${s2.pBotRight.y} L ${s2.pTopRight.x} ${s2.pTopRight.y} Z`;

    topFacePolygons.push({ path: topPath, color: topColor, key: `top-${i}` });
    frontFacePolygons.push({ path: frontPath, color: frontColor, key: `front-${i}` });
  }

  // 3D Point Load Vectors
  const pointLoadVectors = config.pointLoads.map((pt, idx) => {
    const xCent = pt.position - span / 2;
    const station = result.stations.find((st) => Math.abs(st.x - pt.position) < 0.2);
    const deflMm = station?.deflectionMm || 0;
    const yDefl3D = (deflMm / 1000) * deflectionScale3D;

    const start3D = project3D(xCent, yDefl3D - beamHeight3D / 2 - 1.2, 0);
    const end3D = project3D(xCent, yDefl3D - beamHeight3D / 2, 0);

    return {
      id: pt.id,
      label: `${pt.magnitude} kN`,
      start: start3D,
      end: end3D,
      xPos: pt.position,
    };
  });

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
      {/* Visualizer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
            <Box className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>3D Extruded Structural Deformation Canvas</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                Premium 3D View
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Interactive isometric projection with bending stress fiber gradients & 3D deflection
            </p>
          </div>
        </div>

        {/* Orbit Control Sliders */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <RotateCw className="w-3.5 h-3.5 text-indigo-500" />
            <span className="text-slate-600 dark:text-slate-400 font-semibold">Yaw:</span>
            <input
              type="range"
              min="-60"
              max="60"
              value={yawAngle}
              onChange={(e) => setYawAngle(Number(e.target.value))}
              className="w-20 accent-indigo-600 cursor-pointer"
            />
            <span className="font-mono text-slate-900 dark:text-slate-100 font-bold">{yawAngle}°</span>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <Sliders className="w-3.5 h-3.5 text-indigo-500" />
            <span className="text-slate-600 dark:text-slate-400 font-semibold">Pitch:</span>
            <input
              type="range"
              min="5"
              max="50"
              value={pitchAngle}
              onChange={(e) => setPitchAngle(Number(e.target.value))}
              className="w-20 accent-indigo-600 cursor-pointer"
            />
            <span className="font-mono text-slate-900 dark:text-slate-100 font-bold">{pitchAngle}°</span>
          </div>

          <button
            onClick={() => setShowStressColoring(!showStressColoring)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition border ${
              showStressColoring
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Stress Map</span>
          </button>
        </div>
      </div>

      {/* SVG 3D Canvas */}
      <div className="relative bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex justify-center items-center py-4">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full max-h-[340px] select-none"
        >
          {/* Subtle 3D Grid Floor */}
          <g stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1">
            {[-4, -2, 0, 2, 4].map((gridX) => {
              const p1 = project3D(gridX, 2.5, -3);
              const p2 = project3D(gridX, 2.5, 3);
              return <line key={`gx-${gridX}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />;
            })}
            {[-3, -1, 1, 3].map((gridZ) => {
              const p1 = project3D(-4, 2.5, gridZ);
              const p2 = project3D(4, 2.5, gridZ);
              return <line key={`gz-${gridZ}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />;
            })}
          </g>

          {/* Render 3D Extruded Top Flange Polygons */}
          {topFacePolygons.map((face) => (
            <path
              key={face.key}
              d={face.path}
              fill={face.color}
              stroke="rgba(255, 255, 255, 0.2)"
              strokeWidth="0.5"
            />
          ))}

          {/* Render 3D Extruded Front Web Polygons */}
          {frontFacePolygons.map((face) => (
            <path
              key={face.key}
              d={face.path}
              fill={face.color}
              stroke="rgba(255, 255, 255, 0.15)"
              strokeWidth="0.5"
            />
          ))}

          {/* Left Support Symbol 3D */}
          {slices[0] && (
            <g className="animate-in fade-in">
              <polygon
                points={`${slices[0].pBotLeft.x},${slices[0].pBotLeft.y} ${slices[0].pBotLeft.x - 12},${slices[0].pBotLeft.y + 20} ${slices[0].pBotLeft.x + 12},${slices[0].pBotLeft.y + 20}`}
                fill="#6366f1"
                opacity="0.8"
              />
              <text
                x={slices[0].pBotLeft.x - 20}
                y={slices[0].pBotLeft.y + 35}
                fill="#94a3b8"
                fontSize="10"
                fontFamily="monospace"
              >
                Support A (0m)
              </text>
            </g>
          )}

          {/* Right Support Symbol 3D */}
          {slices[slices.length - 1] && (
            <g className="animate-in fade-in">
              <polygon
                points={`${slices[slices.length - 1].pBotRight.x},${slices[slices.length - 1].pBotRight.y} ${slices[slices.length - 1].pBotRight.x - 12},${slices[slices.length - 1].pBotRight.y + 20} ${slices[slices.length - 1].pBotRight.x + 12},${slices[slices.length - 1].pBotRight.y + 20}`}
                fill="#6366f1"
                opacity="0.8"
              />
              <text
                x={slices[slices.length - 1].pBotRight.x - 30}
                y={slices[slices.length - 1].pBotRight.y + 35}
                fill="#94a3b8"
                fontSize="10"
                fontFamily="monospace"
              >
                Support B ({span}m)
              </text>
            </g>
          )}

          {/* 3D Point Load Vector Arrows */}
          {pointLoadVectors.map((vec) => (
            <g key={vec.id}>
              {/* Arrow Shaft */}
              <line
                x1={vec.start.x}
                y1={vec.start.y}
                x2={vec.end.x}
                y2={vec.end.y}
                stroke="#ef4444"
                strokeWidth="3"
              />
              {/* Arrow Head */}
              <polygon
                points={`${vec.end.x},${vec.end.y} ${vec.end.x - 5},${vec.end.y - 8} ${vec.end.x + 5},${vec.end.y - 8}`}
                fill="#ef4444"
              />
              {/* Load Tag */}
              <rect
                x={vec.start.x - 25}
                y={vec.start.y - 18}
                width="50"
                height="16"
                rx="4"
                fill="#1e1b4b"
                stroke="#4338ca"
                strokeWidth="1"
              />
              <text
                x={vec.start.x}
                y={vec.start.y - 6}
                fill="#f8fafc"
                fontSize="10"
                fontWeight="bold"
                textAnchor="middle"
                fontFamily="monospace"
              >
                {vec.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Floating 3D Stress Legend */}
        {showStressColoring && (
          <div className="absolute bottom-3 left-3 bg-slate-900/90 border border-slate-800 p-2.5 rounded-xl backdrop-blur-md text-[11px] space-y-1 font-mono">
            <div className="text-slate-400 font-bold uppercase text-[9px]">3D Fiber Stress Guide:</div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-rose-500 inline-block" />
              <span className="text-slate-200">Top Compression Zone</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-blue-500 inline-block" />
              <span className="text-slate-200">Bottom Tension Zone</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
              <span className="text-slate-200">Web Shear Transfer</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
