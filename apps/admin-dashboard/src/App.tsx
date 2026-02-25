import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from './store/useStore.js';
import { UserRole } from '@jukebox/shared';
import LoginPage from './pages/LoginPage.js';
import DashboardPage from './pages/DashboardPage.js';
import MachinesPage from './pages/MachinesPage.js';
import MachineDetailPage from './pages/MachineDetailPage.js';
import VenuesPage from './pages/VenuesPage.js';
import VenueDetailPage from './pages/VenueDetailPage.js';
import RevenuePage from './pages/RevenuePage.js';
import AlertsPage from './pages/AlertsPage.js';
import UsersPage from './pages/UsersPage.js';
import Sidebar from './components/Sidebar.js';

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: UserRole[] }) {
  const user = useStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role as UserRole)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    <div className="flex min-h-screen bg-surface relative">
      {/* Ambient background image */}
      <div
        className="bg-ambient-image"
        style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=1200&q=60)' }}
      />
      {/* Ambient background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-[600px] h-[600px] rounded-full -top-60 -right-60 opacity-40" style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.12) 0%, transparent 70%)' }} />
        <div className="absolute w-[500px] h-[500px] rounded-full -bottom-40 -left-40 opacity-30" style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)' }} />
        <div className="absolute w-[400px] h-[400px] rounded-full top-1/3 right-1/4 opacity-20" style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 70%)' }} />
      </div>
      <Sidebar />
      <main className="flex-1 p-6 ml-64 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route path="/" element={<ProtectedRoute><AdminLayout><DashboardPage /></AdminLayout></ProtectedRoute>} />
      <Route path="/machines" element={<ProtectedRoute><AdminLayout><MachinesPage /></AdminLayout></ProtectedRoute>} />
      <Route path="/machines/:id" element={<ProtectedRoute><AdminLayout><MachineDetailPage /></AdminLayout></ProtectedRoute>} />
      <Route path="/venues" element={<ProtectedRoute roles={[UserRole.ADMIN, UserRole.EMPLOYEE]}><AdminLayout><VenuesPage /></AdminLayout></ProtectedRoute>} />
      <Route path="/venues/:id" element={<ProtectedRoute roles={[UserRole.ADMIN, UserRole.EMPLOYEE, UserRole.BAR_OWNER]}><AdminLayout><VenueDetailPage /></AdminLayout></ProtectedRoute>} />
      <Route path="/revenue" element={<ProtectedRoute roles={[UserRole.ADMIN, UserRole.BAR_OWNER]}><AdminLayout><RevenuePage /></AdminLayout></ProtectedRoute>} />
      <Route path="/alerts" element={<ProtectedRoute><AdminLayout><AlertsPage /></AdminLayout></ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute roles={[UserRole.ADMIN]}><AdminLayout><UsersPage /></AdminLayout></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
