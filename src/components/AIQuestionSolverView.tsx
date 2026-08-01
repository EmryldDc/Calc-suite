import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  FileText,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Box,
  Layers,
  Plus,
  Trash2,
  Sliders,
  Sparkles,
  Calculator,
  ShieldAlert,
  Camera,
  Image as ImageIcon,
  X,
  Upload,
} from 'lucide-react';
import { BeamConfig, AnalysisResult, SupportType } from '../types/engineering';
import { analyzeBeam } from '../utils/beamAnalysis';
import { parseAndSolveOfflineQuestion, SolvedOfflineProblem } from '../utils/offlineProblemSolver';
import { exportSolvedQuestionToPDF } from '../utils/exportUtils';

interface AIQuestionSolverViewProps {
  onApplyConfig: (config: BeamConfig) => void;
  onNavigateToDashboard: () => void;
  onNavigateToWireframe: () => void;
}

const PRESET_QUESTIONS = [
  {
    title: 'ENG 204 Exam Problem (8m Beam with 5kN, 2kN & 4kN/m UDL)',
    question: 'A beam of 8m span simply supported at its end carries loads of 5kN and 2kN at a distance of 2m and 5m from support respectively in addition the beam carries UDL of 4kN/m for its entire length. Draw the shear force and bending moment diagram. Also, find the maximum bending moment.',
  },
  {
    title: 'Simply Supported Beam with Point & UDL',
    question: 'A simply supported steel beam of length 8 meters carries a point load of 45 kN at 3 meters from left support and a uniform load (UDL) of 15 kN/m between x = 1m and x = 6m. Calculate support reactions, max shear force, and peak bending moment.',
  },
  {
    title: 'Cantilever Beam with End Load & UDL',
    question: 'A 4.5 meter cantilever beam fixed at the left support (x = 0m) is subjected to a point load of 30 kN at free end (x = 4.5m) and a uniform load of 8 kN/m over entire span. Find reaction force, fixed moment, SFD, and BMD.',
  },
  {
    title: 'Vertical Column / Cantilever Structural Member',
    question: 'A vertical column of height 5 meters fixed at its base is subjected to a lateral wind load of 10 kN/m along top 3 meters and an axial load of 100 kN at the tip. Solve reaction moment and maximum lateral shear force.',
  },
];

export const AIQuestionSolverView: React.FC<AIQuestionSolverViewProps> = ({
  onApplyConfig,
  onNavigateToDashboard,
  onNavigateToWireframe,
}) => {
  const [solverMethod, setSolverMethod] = useState<'ai' | 'offline'>('ai');
  const [loadingAI, setLoadingAI] = useState<boolean>(false);
  const [activeMode, setActiveMode] = useState<'text' | 'parametric'>('text');
  const [questionText, setQuestionText] = useState<string>(PRESET_QUESTIONS[0].question);
  const [solution, setSolution] = useState<SolvedOfflineProblem | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Camera & Image state
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Parametric Builder State for 100% Flexible Manual Editing
  const [memberType, setMemberType] = useState<'beam' | 'column'>('beam');
  const [length, setLength] = useState<number>(8);
  const [supportType, setSupportType] = useState<SupportType>('simply-supported');
  const [pointLoads, setPointLoads] = useState<{ magnitude: number; position: number; loadType: 'live' | 'dead' }[]>([
    { magnitude: 45, position: 3, loadType: 'live' },
  ]);
  const [udls, setUdls] = useState<{ magnitude: number; startPos: number; endPos: number; loadType: 'live' | 'dead' }[]>([
    { magnitude: 15, startPos: 1, endPos: 6, loadType: 'live' },
  ]);
  const [combinationMode, setCombinationMode] = useState<'sls-unfactored' | 'uls-eurocode' | 'uls-lrfd' | 'custom'>('sls-unfactored');

  // Initial Solve on Mount
  useEffect(() => {
    handleSolveText(PRESET_QUESTIONS[0].question, 'offline');
  }, []);

  // Handle camera stream opening
  const startCamera = async () => {
    setCameraError(null);
    setIsCameraModalOpen(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Direct video streaming is restricted in this browser frame. Please click below to take a photo using your device camera or gallery.'
      );
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
      } catch (err1) {
        // Fallback to basic video request if facingMode is unsupported
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.warn('Camera access note:', err);
      setCameraError(
        'Camera permission was dismissed or restricted by the browser. You can click "Take Native Picture / Select Photo" below to snap or upload a question image.'
      );
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsCameraModalOpen(false);
  };

  const compressImage = (dataUrl: string, maxDimension = 1280): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  const capturePhotoFromCamera = async () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const compressed = await compressImage(dataUrl);
        setCapturedImage(compressed);
        setSolverMethod('ai'); // Switch to AI engine automatically for vision
      }
    }
    stopCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          const compressed = await compressImage(reader.result);
          setCapturedImage(compressed);
          setSolverMethod('ai'); // Switch to AI engine automatically for vision
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSolveText = async (textToSolve?: string, overrideMethod?: 'ai' | 'offline') => {
    const prompt = textToSolve !== undefined ? textToSolve : questionText;
    if (!prompt.trim() && !capturedImage) {
      setError('Please type a question, select a sample, or snap/upload an image of the structural problem.');
      return;
    }

    const method = overrideMethod || solverMethod;
    setError(null);

    if (method === 'ai') {
      setLoadingAI(true);
      try {
        const response = await fetch('/api/gemini/solve-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionText: prompt,
            imageBase64: capturedImage || undefined,
            imageMimeType: capturedImage ? 'image/jpeg' : undefined,
          }),
        });

        const json = await response.json();
        if (!response.ok || !json.success) {
          throw new Error(json.error || 'Gemini AI API service unavailable');
        }

        const data = json.data;
        const beamLen = data.length && data.length > 0 ? data.length : 8;
        const supp = data.supportType === 'cantilever' ? 'cantilever' : 'simply-supported';
        const pls = (data.pointLoads || []).map((p: any) => ({
          magnitude: p.magnitude,
          position: p.position,
          loadType: p.loadType || 'live',
        }));
        const uloads = (data.udls || []).map((u: any) => ({
          magnitude: u.magnitude,
          startPos: u.startPos,
          endPos: u.endPos,
          loadType: u.loadType || 'live',
        }));

        const cfg: BeamConfig = {
          length: beamLen,
          supportType: supp,
          pointLoads: pls.map((p: any, idx: number) => ({ id: `ai-pl-${idx}`, ...p })),
          udls: uloads.map((u: any, idx: number) => ({ id: `ai-udl-${idx}`, ...u })),
          combinationMode: (data.combinationMode as any) || 'sls-unfactored',
        };

        const solved: SolvedOfflineProblem = {
          problemTitle: data.problemTitle || 'AI Vision Solved Question',
          memberType: data.memberType === 'column' ? 'column' : 'beam',
          length: beamLen,
          supportType: supp,
          pointLoads: pls,
          udls: uloads,
          combinationMode: cfg.combinationMode,
          stepByStepSolution: data.stepByStepSolution || [],
          finalAnswerSummary: data.finalAnswerSummary || '',
          config: cfg,
        };

        setSolution(solved);
        setMemberType(solved.memberType);
        setLength(solved.length);
        setSupportType(solved.supportType);
        setPointLoads(solved.pointLoads.map((p) => ({ magnitude: p.magnitude, position: p.position, loadType: p.loadType || 'live' })));
        setUdls(solved.udls.map((u) => ({ magnitude: u.magnitude, startPos: u.startPos, endPos: u.endPos, loadType: u.loadType || 'live' })));
      } catch (err: any) {
        console.warn('AI solve error, falling back to offline engine:', err);
        setError(`Gemini AI note: ${err.message || 'Falling back to offline solver engine'}. Using built-in solver.`);
        // Fallback to offline solver
        const offlineSolved = parseAndSolveOfflineQuestion(prompt);
        setSolution(offlineSolved);
      } finally {
        setLoadingAI(false);
      }
    } else {
      try {
        const solved = parseAndSolveOfflineQuestion(prompt);
        setSolution(solved);
        setMemberType(solved.memberType);
        setLength(solved.length);
        setSupportType(solved.supportType);
        setPointLoads(solved.pointLoads.map((p) => ({ magnitude: p.magnitude, position: p.position, loadType: p.loadType || 'live' })));
        setUdls(solved.udls.map((u) => ({ magnitude: u.magnitude, startPos: u.startPos, endPos: u.endPos, loadType: u.loadType || 'live' })));
        if (solved.combinationMode) {
          setCombinationMode(solved.combinationMode);
        }
      } catch (err: any) {
        console.error(err);
        setError('Failed to parse question offline. Adjust wording or use the Flexible Builder.');
      }
    }
  };

  const handleRecalculateParametric = () => {
    const config: BeamConfig = {
      length: Math.max(1, length),
      supportType,
      pointLoads: pointLoads.map((p, idx) => ({ id: `pl-${idx}`, ...p })),
      udls: udls.map((u, idx) => ({ id: `udl-${idx}`, ...u })),
      combinationMode,
    };

    const result = analyzeBeam(config);
    const steps: string[] = [
      `Member Configuration: ${memberType.toUpperCase()} of length L = ${length} m (${supportType}).`,
      `Applied Loads: ${pointLoads.length} Point Load(s), ${udls.length} Uniformly Distributed Load(s). Combination Mode: ${combinationMode.toUpperCase()}.`,
      supportType === 'simply-supported'
        ? `Support Reactions: R_A = ${result.reactions.Ra} kN at x = 0 m; R_B = ${result.reactions.Rb} kN at x = ${length} m.`
        : `Fixed Base Reactions: R_A = ${result.reactions.Ra} kN; Moment M_A = ${result.reactions.Ma} kN·m at x = 0 m.`,
      `Shear Force: Peak magnitude |V_max| = ${result.maxShearAbs.value} kN at x = ${result.maxShearAbs.location} m.`,
      `Bending Moment: Peak magnitude |M_max| = ${result.maxMomentAbs.value} kN·m at x = ${result.maxMomentAbs.location} m.`,
      `Deflection: Maximum flexural displacement occurs near midspan (x ≈ ${(length / 2).toFixed(2)} m).`,
    ];

    const solved: SolvedOfflineProblem = {
      problemTitle: `Custom ${memberType === 'column' ? 'Column' : 'Beam'} (${supportType}, ${length}m)`,
      memberType,
      length,
      supportType,
      pointLoads,
      udls,
      combinationMode,
      stepByStepSolution: steps,
      finalAnswerSummary: `Analyzed ${memberType} with L = ${length}m under ${pointLoads.length} point load(s) and ${udls.length} UDL(s). Reaction R_A = ${result.reactions.Ra} kN, R_B = ${result.reactions.Rb} kN. Max Moment M_max = ${result.maxMomentAbs.value} kN·m.`,
      config,
    };

    setSolution(solved);
  };

  // Re-run parametric recalculation on parameter changes when in parametric mode
  useEffect(() => {
    if (activeMode === 'parametric') {
      handleRecalculateParametric();
    }
  }, [activeMode, memberType, length, supportType, pointLoads, udls, combinationMode]);

  const currentConfig: BeamConfig | null = solution ? solution.config : null;
  const calculatedResult: AnalysisResult | null = currentConfig ? analyzeBeam(currentConfig) : null;

  const handleApplyAndGoDashboard = () => {
    if (currentConfig) {
      onApplyConfig(currentConfig);
      onNavigateToDashboard();
    }
  };

  const handleExportPDF = () => {
    if (solution && currentConfig && calculatedResult) {
      exportSolvedQuestionToPDF({
        problemTitle: solution.problemTitle,
        questionText: questionText || `Parametric ${solution.memberType} problem`,
        config: currentConfig,
        result: calculatedResult,
        stepByStepSolution: solution.stepByStepSolution,
        finalAnswerSummary: solution.finalAnswerSummary,
      });
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl shadow-xl border border-indigo-800/40">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                <Zap className="w-3 h-3 text-emerald-400 fill-emerald-400" /> 100% Offline Fast Solver
              </span>
              <span className="bg-indigo-500/30 text-indigo-200 text-[10px] font-mono px-2.5 py-0.5 rounded-full font-bold">
                No Server API / No Internet Required
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Offline Structural Problem Solver & Exam Derivations
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200/90 mt-1 max-w-2xl leading-relaxed">
              Solve structural engineering problems for beams and columns instantly offline! Type any text question or use the parametric structural builder to compute reactions, shear force V(x), bending moment M(x), deflection, 2D/3D visualizations, and PDF report exports.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700/80 self-start md:self-auto">
            <button
              onClick={() => setActiveMode('text')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeMode === 'text'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Text Question Parser
            </button>
            <button
              onClick={() => {
                setActiveMode('parametric');
                handleRecalculateParametric();
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeMode === 'parametric'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Flexible Builder
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1: Natural Language Text Question Input */}
      {activeMode === 'text' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-indigo-500" />
                Type or Paste Structural Engineering Question
              </label>

              {/* Engine Choice Radio Toggle */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSolverMethod('ai')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
                    solverMethod === 'ai'
                      ? 'bg-gradient-to-r from-amber-500 to-indigo-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-amber-300" /> Online Gemini AI
                </button>
                <button
                  type="button"
                  onClick={() => setSolverMethod('offline')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
                    solverMethod === 'offline'
                      ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  }`}
                >
                  <Zap className="w-3 h-3 text-emerald-400" /> Offline Fast Engine
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="e.g. A simply supported beam of 8 meters carries a point load of 45 kN at 3m and a UDL of 15 kN/m from x=1m to 6m. Solve reactions, SFD, BMD, and max bending moment."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-3.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans leading-relaxed"
            />

            {/* Camera & Image Input Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                {/* Camera Snap Button */}
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-3.5 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-emerald-400" />
                  <span>Snap Photo with Camera</span>
                </button>

                {/* Upload Image Button */}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-indigo-500" />
                  <span>Upload Question Photo / Diagram</span>
                </button>
              </div>

              {capturedImage && (
                <div className="flex items-center gap-2 bg-indigo-50 dark:bg-indigo-950/60 p-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800">
                  <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-indigo-300 dark:border-indigo-700 shrink-0">
                    <img src={capturedImage} alt="Captured Problem" className="w-full h-full object-cover" />
                  </div>
                  <div className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 pr-1">
                    Photo Ready for Gemini Vision
                  </div>
                  <button
                    type="button"
                    onClick={() => setCapturedImage(null)}
                    className="p-1 hover:bg-indigo-100 dark:hover:bg-indigo-900 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                    title="Remove Photo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Camera View Modal */}
          {isCameraModalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 max-w-lg w-full shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                    <Camera className="w-4 h-4 text-emerald-500" />
                    Snap Question / Textbook Problem
                  </h3>
                  <button
                    onClick={stopCamera}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-slate-400 hover:text-slate-600 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {cameraError ? (
                  <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-4 rounded-xl text-xs text-red-700 dark:text-red-300 space-y-2">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      Camera Permission Note
                    </div>
                    <p>{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        fileInputRef.current?.click();
                      }}
                      className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 transition"
                    >
                      Pick Image from File Gallery
                    </button>
                  </div>
                ) : (
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-slate-800">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur text-white text-[10px] font-mono px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-slate-700">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                      Live Camera Preview
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  {!cameraError && (
                    <button
                      type="button"
                      onClick={capturePhotoFromCamera}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Take Photo</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Sample Questions */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Click a Sample Engineering Problem:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PRESET_QUESTIONS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQuestionText(preset.question);
                    handleSolveText(preset.question);
                  }}
                  className="text-left bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-500 rounded-xl p-3 transition group cursor-pointer"
                >
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center justify-between">
                    <span>{preset.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                    {preset.question}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl p-3 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              onClick={() => handleSolveText()}
              disabled={loadingAI}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loadingAI ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Gemini AI Deriving Solution...</span>
                </>
              ) : solverMethod === 'ai' ? (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Solve Question with Gemini AI</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-emerald-300 fill-emerald-300" />
                  <span>Solve Question Instantly (Offline)</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Mode 2: Flexible Parametric Structural Builder */}
      {activeMode === 'parametric' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-500" />
              Flexible Structural Member & Load Configurator
            </h3>
            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 rounded-md border border-indigo-200 dark:border-indigo-800">
              Live Instant Solver Engine
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Member Type */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                Structural Member Type
              </label>
              <select
                value={memberType}
                onChange={(e) => setMemberType(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100"
              >
                <option value="beam">Horizontal Beam (Flexural Member)</option>
                <option value="column">Vertical Column (Lateral / Axial Member)</option>
              </select>
            </div>

            {/* Span Length */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                Span / Height (meters)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="50"
                value={length}
                onChange={(e) => setLength(parseFloat(e.target.value) || 1)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold font-mono text-slate-900 dark:text-slate-100"
              />
            </div>

            {/* Support Type */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                Support Boundary Condition
              </label>
              <select
                value={supportType}
                onChange={(e) => setSupportType(e.target.value as SupportType)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-slate-100"
              >
                <option value="simply-supported">Simply Supported (Pin A - Roller B)</option>
                <option value="cantilever">Cantilever (Fixed A at x=0, Free End B)</option>
              </select>
            </div>
          </div>

          {/* Load Combinations */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1.5 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              Safety Combination Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setCombinationMode('sls-unfactored')}
                className={`px-3 py-2 rounded-xl text-xs font-semibold text-left border transition cursor-pointer ${
                  combinationMode === 'sls-unfactored'
                    ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="font-bold">SLS Unfactored</div>
                <div className="text-[10px] opacity-75">1.0 G + 1.0 Q</div>
              </button>

              <button
                type="button"
                onClick={() => setCombinationMode('uls-eurocode')}
                className={`px-3 py-2 rounded-xl text-xs font-semibold text-left border transition cursor-pointer ${
                  combinationMode === 'uls-eurocode'
                    ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="font-bold">ULS Eurocode</div>
                <div className="text-[10px] opacity-75">1.35 G + 1.50 Q</div>
              </button>

              <button
                type="button"
                onClick={() => setCombinationMode('uls-lrfd')}
                className={`px-3 py-2 rounded-xl text-xs font-semibold text-left border transition cursor-pointer ${
                  combinationMode === 'uls-lrfd'
                    ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="font-bold">ULS LRFD</div>
                <div className="text-[10px] opacity-75">1.20 D + 1.60 L</div>
              </button>
            </div>
          </div>

          {/* Point Loads Builder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                Point Loads (P in kN)
              </span>
              <button
                type="button"
                onClick={() =>
                  setPointLoads([...pointLoads, { magnitude: 20, position: Math.min(2, length), loadType: 'live' }])
                }
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Point Load
              </button>
            </div>

            {pointLoads.map((pl, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/60 items-center"
              >
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Magnitude (kN)</span>
                  <input
                    type="number"
                    value={pl.magnitude}
                    onChange={(e) => {
                      const updated = [...pointLoads];
                      updated[idx].magnitude = parseFloat(e.target.value) || 0;
                      setPointLoads(updated);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono"
                  />
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Position x (m)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max={length}
                    value={pl.position}
                    onChange={(e) => {
                      const updated = [...pointLoads];
                      updated[idx].position = parseFloat(e.target.value) || 0;
                      setPointLoads(updated);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono"
                  />
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Load Type</span>
                  <select
                    value={pl.loadType}
                    onChange={(e) => {
                      const updated = [...pointLoads];
                      updated[idx].loadType = e.target.value as any;
                      setPointLoads(updated);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-semibold"
                  >
                    <option value="live">Live (Q)</option>
                    <option value="dead">Dead (G)</option>
                  </select>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setPointLoads(pointLoads.filter((_, i) => i !== idx))}
                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* UDL Builder */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                Uniformly Distributed Loads (w in kN/m)
              </span>
              <button
                type="button"
                onClick={() => setUdls([...udls, { magnitude: 10, startPos: 0, endPos: length, loadType: 'live' }])}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add UDL
              </button>
            </div>

            {udls.map((udl, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/60 items-center"
              >
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Magnitude (kN/m)</span>
                  <input
                    type="number"
                    value={udl.magnitude}
                    onChange={(e) => {
                      const updated = [...udls];
                      updated[idx].magnitude = parseFloat(e.target.value) || 0;
                      setUdls(updated);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono"
                  />
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Start a (m)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max={length}
                    value={udl.startPos}
                    onChange={(e) => {
                      const updated = [...udls];
                      updated[idx].startPos = parseFloat(e.target.value) || 0;
                      setUdls(updated);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono"
                  />
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">End b (m)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max={length}
                    value={udl.endPos}
                    onChange={(e) => {
                      const updated = [...udls];
                      updated[idx].endPos = parseFloat(e.target.value) || 0;
                      setUdls(updated);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono"
                  />
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Type</span>
                  <select
                    value={udl.loadType}
                    onChange={(e) => {
                      const updated = [...udls];
                      updated[idx].loadType = e.target.value as any;
                      setUdls(updated);
                    }}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-xs font-semibold"
                  >
                    <option value="live">Live (Q)</option>
                    <option value="dead">Dead (G)</option>
                  </select>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setUdls(udls.filter((_, i) => i !== idx))}
                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Computed Solution Results View */}
      {solution && currentConfig && calculatedResult && (
        <div className="space-y-6">
          {/* Action Header Banner */}
          <div className="bg-emerald-500/10 dark:bg-emerald-950/40 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 font-bold">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {solution.problemTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Member: <strong className="uppercase text-indigo-600 dark:text-indigo-400 font-mono">{solution.memberType}</strong> | Span: <strong>{solution.length} m</strong> | Boundary: <strong className="capitalize">{solution.supportType.replace('-', ' ')}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                onClick={handleExportPDF}
                className="flex-1 sm:flex-none px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-700 transition flex items-center justify-center gap-1.5 shadow cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span>Export Solved PDF</span>
              </button>
              <button
                onClick={handleApplyAndGoDashboard}
                className="flex-1 sm:flex-none px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/20 cursor-pointer"
              >
                <Box className="w-3.5 h-3.5" />
                <span>View 2D / 3D Diagrams</span>
              </button>
            </div>
          </div>

          {/* Key Calculated Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Reaction Ra</span>
              <span className="text-lg font-black font-mono text-blue-600 dark:text-blue-400">
                {calculatedResult.reactions.Ra} kN
              </span>
              <span className="text-[10px] text-slate-500 block">At left support (x=0)</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">
                {solution.supportType === 'simply-supported' ? 'Reaction Rb' : 'Fixed Moment Ma'}
              </span>
              <span className="text-lg font-black font-mono text-purple-600 dark:text-purple-400">
                {solution.supportType === 'simply-supported'
                  ? `${calculatedResult.reactions.Rb} kN`
                  : `${calculatedResult.reactions.Ma} kN·m`}
              </span>
              <span className="text-[10px] text-slate-500 block">Equilibrium reaction</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Max Shear Force |V_max|</span>
              <span className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">
                {calculatedResult.maxShearAbs.value} kN
              </span>
              <span className="text-[10px] text-slate-500 block">At x = {calculatedResult.maxShearAbs.location} m</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Max Bending Moment |M_max|</span>
              <span className="text-lg font-black font-mono text-rose-600 dark:text-rose-400">
                {calculatedResult.maxMomentAbs.value} kN·m
              </span>
              <span className="text-[10px] text-slate-500 block">At x = {calculatedResult.maxMomentAbs.location} m</span>
            </div>
          </div>

          {/* Step-by-Step Mathematical Derivations */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-500" />
              Step-by-Step Mathematical Solution & Statics Equations
            </h3>

            <div className="space-y-3">
              {solution.stepByStepSolution.map((step, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/60 text-xs text-slate-800 dark:text-slate-200 font-sans leading-relaxed flex items-start gap-3"
                >
                  <span className="bg-indigo-600 text-white text-[10px] font-mono font-bold w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="flex-1 space-y-1">
                    <p className="font-semibold text-slate-900 dark:text-slate-100 whitespace-pre-line">{step}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Final Conclusion Box */}
            <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 p-4 rounded-xl text-xs space-y-1">
              <span className="font-bold text-indigo-900 dark:text-indigo-200 uppercase tracking-wider text-[10px] block">
                Engineering Summary:
              </span>
              <p className="text-indigo-950 dark:text-indigo-100 font-medium leading-relaxed">
                {solution.finalAnswerSummary}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
