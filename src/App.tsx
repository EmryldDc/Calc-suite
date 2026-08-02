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
import { SavedCasesModal } from './components/SavedCasesModal';
import { AuthScreen } from './components/AuthScreen';
import { auth, onAuthStateChanged, signOut, User } from './lib/firebase';
import { exportToPDF, exportToCSV } from './utils/exportUtils';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [darkMode, setDarkMode] = useState<boolean>(true); // Default to dark mode for modern dark engineering look
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [savedModalOpen, setSavedModalOpen] = useState<boolean>(false);
  const [selectedX, setSelectedX] = useState<number | null>(null);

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

          {activeTab === 'summary' && (
            <ExecutiveSummaryView
              config={beamConfig}
              result={result}
              selectedSection={null}
              currentUserEmail={currentUser?.email}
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
    </div>
  );
}
