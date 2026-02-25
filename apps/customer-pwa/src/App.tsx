import { Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store/useStore.js';
import LoginPage from './pages/LoginPage.js';
import RegisterPage from './pages/RegisterPage.js';
import SongsPage from './pages/SongsPage.js';
import QueuePage from './pages/QueuePage.js';
import WalletPage from './pages/WalletPage.js';
import ProfilePage from './pages/ProfilePage.js';
import JukeboxLanding from './pages/JukeboxLanding.js';
import Layout from './components/Layout.js';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const user = useStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/j/:machineId" element={<JukeboxLanding />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected routes */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/songs" element={<SongsPage />} />
        <Route path="/queue" element={<QueuePage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
