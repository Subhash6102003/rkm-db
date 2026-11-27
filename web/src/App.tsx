import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { PipelinePage } from './pages/PipelinePage';
import { ArchitecturePage } from './pages/ArchitecturePage';
import { SubsystemsPage } from './pages/SubsystemsPage';
import { QuickstartPage } from './pages/QuickstartPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { supabase, syncSupabaseSession } from './lib/auth';

export function App() {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');

  useEffect(() => {
    void syncSupabaseSession();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void syncSupabaseSession();
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#07080b] text-[#f4f6f9]">
      {!isDashboard && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/pipeline" element={<PipelinePage />} />
          <Route path="/playground" element={<Navigate to="/pipeline" replace />} />
          <Route path="/architecture" element={<ArchitecturePage />} />
          <Route path="/subsystems" element={<SubsystemsPage />} />
          <Route path="/quickstart" element={<QuickstartPage />} />
          <Route path="/login" element={<AuthPage initialMode="login" />} />
          <Route path="/signup" element={<AuthPage initialMode="signup" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      {!isDashboard && <Footer />}
      <SpeedInsights />
    </div>
  );
}

export default App;
