import React, { useState, useEffect, useMemo } from 'react';
import { BeamConfig, AnalysisResult } from './types/engineering';
import { analyzeBeam } from './utils/beamAnalysis';
import { Navbar } from './components/Navbar';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { WidgetsView } from './components/WidgetsView';
import { ShearForceView } from './components/ShearForceView';
import { BendingMomentView } from './components/BendingMomentView';
import { DeflectionView } from './components/DeflectionView';
import { UnitConverterView } from './components/UnitConverterView';
import { FormulasView } from './components/FormulasView';
import { BeamWireframeViewer } from './components/BeamWireframeViewer';
import { ExecutiveSummaryView } from './components/ExecutiveSummaryView';
import { AIQuestionSolverView } from './components/AIQuestionSolverView';
import { AIChatbotView } from './components/AIChatbotView';
import { FloatingChatbotWidget } from './components/FloatingChatbotWidget';
import { SavedCasesModal } from './components/SavedCasesModal';
import { StampedCreditsModal } from './components/StampedCreditsModal';
import { CEngStampConfig } from './components/CEngDigitalStamp';
import { ColumnAnalysisView } from './components/ColumnAnalysisView';
import { TrussAnalysisView } from './components/TrussAnalysisView';
import { SlabReinforcementView } from './components/SlabReinforcementView';
import { AxialForceView } from './components/AxialForceView';
import { FoundationFootingView } from './components/FoundationFootingView';
import { AuthScreen } from './components/AuthScreen';
import { auth, onAuthStateChanged, signOut, User } from './lib/firebase';
import { exportToPDF, exportToCSV } from './utils/exportUtils';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [darkMode, setDarkMode] = useState<boolean>(true); // Default to dark mode for modern dark engineering look
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [savedModalOpen, setSavedModalOpen] = useState<boolean>(false);
  const [creditsModalOpen, setCreditsModalOpen] = useState<boolean>(false);
  const [selectedX, setSelectedX] = useState<number | null>(null);

  // C.Eng Stamped PDF Credits & Stamp Settings
  const [stampCredits, setStampCredits] = useState<number>(() => {
    const saved = localStorage.getItem('ceng_credits');
    return saved !== null ? parseInt(saved, 10) : 3; // 3 free credits
  });

  const [stampConfig, setStampConfig] = useState<CEngStampConfig>(() => {
    const saved = localStorage.getItem('ceng_stamp_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    return {
      engineerName: 'EUR ING JOHN DOE, CENG',
      licenseNumber: 'CEng #892014 / PE #48192-CA',
      institution: 'INSTITUTION OF CIVIL ENGINEERS',
      jurisdiction: 'UNITED KINGDOM & GLOBAL',
      stampColor: 'navy',
      digitalSignatureText: 'J. Doe, CEng MICE',
    };
  });

  // Persist credits & stamp config to localStorage
  useEffect(() => {
    localStorage.setItem('ceng_credits', stampCredits.toString());
  }, [stampCredits]);

  useEffect(() => {
    localStorage.setItem('ceng_stamp_config', JSON.stringify(stampConfig));
  }, [stampConfig]);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [showAuthScreen, setShowAuthScreen] = useState<boolean>(false);

  // Default Beam Configuration
  const [beamConfig, setBeamConfig] = useState<BeamConfig>({
    length: 10,
    supportType: 'simply-supported',
    pointLoads: [
      { id: 'p1', magnitude: 40, position: 7 },
    ],
    udls: [
      { id: 'u1', magnitude: 12, startPos: 1, endPos: 6 },
    ],
  });

  // Track Auth State (Firebase Auth + Local Engineer Session fallback)
  useEffect(() => {
    const checkLocalUser = () => {
      const localJson = localStorage.getItem('civil_engineer_user');
      if (localJson) {
        try {
          return JSON.parse(localJson);
        } catch (e) {
          // ignore error
        }
      }
      const defaultUser = {
        uid: 'eng_default_' + Date.now(),
        email: 'engineer@workspace.com',
        displayName: 'Licensed Engineer',
      };
      localStorage.setItem('civil_engineer_user', JSON.stringify(defaultUser));
      return defaultUser;
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
      } else {
        const localUser = checkLocalUser();
        setCurrentUser(localUser);
      }
      setAuthLoading(false);
    });

    const handleCustomAuthChange = (e: any) => {
      if (e.detail) {
        setCurrentUser(e.detail);
      }
    };

    window.addEventListener('civil_engineer_auth_change', handleCustomAuthChange);

    return () => {
      unsubscribe();
      window.removeEventListener('civil_engineer_auth_change', handleCustomAuthChange);
    };
  }, []);

  // Apply Dark Mode class to <html> element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Compute beam reactions, SFD & BMD in real-time
  const result: AnalysisResult = useMemo(() => {
    return analyzeBeam(beamConfig);
  }, [beamConfig]);

  const handleReset = () => {
    setBeamConfig({
      length: 10,
      supportType: 'simply-supported',
      pointLoads: [{ id: 'p1', magnitude: 40, position: 7 }],
      udls: [{ id: 'u1', magnitude: 12, startPos: 1, endPos: 6 }],
    });
    setSelectedX(null);
  };

  const handleSignOut = async () => {
    localStorage.removeItem('civil_engineer_user');
    try {
      await signOut(auth);
    } catch (e) {
      // ignore signout error
    }
    setCurrentUser(null);
    setShowAuthScreen(true);
  };

  // If loading auth state, show a smooth loading indicator
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 font-sans">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-mono text-slate-400">Loading Civil Engineering Suite & Auth...</p>
      </div>
    );
  }

  // Account creation & login modal condition
  const requiresAuth = showAuthScreen;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors">
      {/* Account Creation & Login Modal / Gate */}
      {requiresAuth && (
        <AuthScreen
          onSuccess={() => {
            setShowAuthScreen(false);
          }}
        />
      )}

      {/* Top Navigation Bar */}
      <Navbar
        currentUser={currentUser}
        onSignOut={handleSignOut}
        onOpenAuth={() => setShowAuthScreen(true)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
        onOpenMobileMenu={() => setMobileOpen(true)}
        onExportPDF={() => exportToPDF(beamConfig, result)}
        onExportCSV={() => exportToCSV(beamConfig, result)}
        credits={stampCredits}
        onOpenCreditsModal={() => setCreditsModalOpen(true)}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Sidebar Navigation */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        {/* Main Content Workspace */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              config={beamConfig}
              result={result}
              onChangeConfig={setBeamConfig}
              onReset={handleReset}
              onOpenSavedModal={() => setSavedModalOpen(true)}
              selectedX={selectedX}
              onSelectPosition={setSelectedX}
              onNavigateToConverter={() => setActiveTab('converter')}
              onNavigateToSummary={() => setActiveTab('summary')}
              onNavigateToSolver={() => setActiveTab('solver')}
              onNavigateToTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'widgets' && (
            <WidgetsView
              config={beamConfig}
              result={result}
              onChangeConfig={setBeamConfig}
              onNavigateToConverter={() => setActiveTab('converter')}
              onNavigateToSolver={() => setActiveTab('solver')}
            />
          )}

          {activeTab === 'chatbot' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>AI Structural Engineering Assistant Chatbot</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ask questions on structural mechanics, statics, beam calculations, textbook problem solving, or code compliance.
                </p>
              </div>

              <AIChatbotView config={beamConfig} result={result} />
            </div>
          )}

          {activeTab === 'solver' && (
            <AIQuestionSolverView
              onApplyConfig={setBeamConfig}
              onNavigateToDashboard={() => setActiveTab('dashboard')}
              onNavigateToWireframe={() => setActiveTab('wireframe')}
            />
          )}

          {activeTab === 'shear' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Shear Force Calculator & Diagram (SFD)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Detailed shear equilibrium analysis, support reactions, step transitions, and peak shear values.
                  </p>
                </div>
              </div>

              <ShearForceView
                config={beamConfig}
                result={result}
                selectedX={selectedX}
                onSelectPosition={setSelectedX}
              />
            </div>
          )}

          {activeTab === 'moment' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Bending Moment Calculator & Diagram (BMD)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Bending moment distribution M(x), sagging/hogging curves, zero-shear inflection peaks, and critical sections.
                  </p>
                </div>
              </div>

              <BendingMomentView
                config={beamConfig}
                result={result}
                selectedX={selectedX}
                onSelectPosition={setSelectedX}
              />
            </div>
          )}

          {activeTab === 'deflection' && (
            <DeflectionView
              config={beamConfig}
              onUpdateConfig={setBeamConfig}
              result={result}
              selectedX={selectedX}
              onSelectPosition={setSelectedX}
            />
          )}

          {activeTab === 'wireframe' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    3D CAD Structural Wireframe Model
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    3D isometric skeletal wireframe, finite element mesh nodes, cross-section profiles (I-beam, hollow tube, pipe), and rotation views.
                  </p>
                </div>
              </div>

              <BeamWireframeViewer
                config={beamConfig}
                result={result}
                selectedX={selectedX}
                onSelectPosition={setSelectedX}
              />
            </div>
          )}

          {activeTab === 'columns' && <ColumnAnalysisView />}

          {activeTab === 'trusses' && <TrussAnalysisView />}

          {activeTab === 'slabs' && <SlabReinforcementView />}

          {activeTab === 'axial' && <AxialForceView config={beamConfig} result={result} />}

          {activeTab === 'footings' && <FoundationFootingView />}

          {activeTab === 'summary' && (
            <ExecutiveSummaryView
              config={beamConfig}
              result={result}
              selectedSection={null}
              currentUserEmail={currentUser?.email}
              credits={stampCredits}
              onDeductCredit={() => setStampCredits((prev) => Math.max(0, prev - 1))}
              onOpenCreditsModal={() => setCreditsModalOpen(true)}
              stampConfig={stampConfig}
            />
          )}

          {activeTab === 'converter' && <UnitConverterView />}

          {activeTab === 'formulas' && <FormulasView />}
        </main>
      </div>

      {/* Local Storage Saved Cases Dialog */}
      <SavedCasesModal
        isOpen={savedModalOpen}
        onClose={() => setSavedModalOpen(false)}
        currentConfig={beamConfig}
        onLoadCase={setBeamConfig}
      />

      {/* Chartered Engineer (C.Eng) Stamped Report Credits & Stamp Config Modal */}
      <StampedCreditsModal
        isOpen={creditsModalOpen}
        onClose={() => setCreditsModalOpen(false)}
        credits={stampCredits}
        onAddCredits={(amount) => setStampCredits((prev) => prev + amount)}
        stampConfig={stampConfig}
        onUpdateStampConfig={(newConfig) => setStampConfig(newConfig)}
      />

      {/* Floating AI Assistant Chatbot Widget */}
      <FloatingChatbotWidget
        config={beamConfig}
        result={result}
      />
    </div>
  );
}
