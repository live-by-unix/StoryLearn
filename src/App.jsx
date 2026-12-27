import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Show, SignIn, SignUp, useAuth } from '@clerk/react';
import { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import LandingPage from './pages/LandingPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LearnPage from './pages/LearnPage.jsx';
import ReaderPage from './pages/ReaderPage.jsx';
import WritePage from './pages/WritePage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import VocabularyPage from './pages/VocabularyPage.jsx';
import ProgressPage from './pages/ProgressPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import { setTokenProvider } from './lib/api.js';

function AuthBridge() {
  const { getToken, isLoaded } = useAuth();
  useEffect(() => {
    if (isLoaded) setTokenProvider(() => getToken());
  }, [getToken, isLoaded]);
  return null;
}

function RequireAuth({ children }) {
  const location = useLocation();
  return (
    <>
      <Show when="signed-out">
        <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
      </Show>
      <Show when="signed-in">{children}</Show>
    </>
  );
}

export default function App() {
  return (
    <>
      <AuthBridge />
      <Routes>
        <Route path="/" element={<Layout><LandingPage /></Layout>} />
        <Route path="/sign-in/*" element={<Layout bare><SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" /></Layout>} />
        <Route path="/sign-up/*" element={<Layout bare><SignUp routing="path" path="/sign-up" signInUrl="/sign-in" /></Layout>} />

        <Route path="/dashboard" element={<Layout><RequireAuth><DashboardPage /></RequireAuth></Layout>} />
        <Route path="/learn" element={<Layout><RequireAuth><LearnPage /></RequireAuth></Layout>} />
        <Route path="/reader/:storyId" element={<Layout wide><RequireAuth><ReaderPage /></RequireAuth></Layout>} />
        <Route path="/write/:storyId" element={<Layout wide><RequireAuth><WritePage /></RequireAuth></Layout>} />
        <Route path="/results/:summaryId" element={<Layout wide><RequireAuth><ResultsPage /></RequireAuth></Layout>} />
        <Route path="/vocabulary" element={<Layout><RequireAuth><VocabularyPage /></RequireAuth></Layout>} />
        <Route path="/progress" element={<Layout><RequireAuth><ProgressPage /></RequireAuth></Layout>} />
        <Route path="/history" element={<Layout><RequireAuth><HistoryPage /></RequireAuth></Layout>} />
        <Route path="/settings" element={<Layout><RequireAuth><SettingsPage /></RequireAuth></Layout>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
