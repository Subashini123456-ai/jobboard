import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Jobs from './pages/Jobs';
import JobDetail from './pages/JobDetail';
import Auth from './pages/Auth';
import EmployerDashboard from './pages/EmployerDashboard';
import CandidateDashboard from './pages/CandidateDashboard';

function Protected({ role, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="page muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/dashboard" replace />;
  return children;
}

function DashboardRedirect() {
  const { user, ready } = useAuth();
  if (!ready) return <p className="page muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'employer' ? '/employer' : '/candidate'} replace />;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/employer" element={<Protected role="employer"><EmployerDashboard /></Protected>} />
          <Route path="/candidate" element={<Protected role="candidate"><CandidateDashboard /></Protected>} />
          <Route path="*" element={<div className="page"><h1>Page not found</h1><Link to="/jobs">Browse jobs</Link></div>} />
        </Routes>
      </main>
      <footer className="footer">Job Board · Built with React, Node.js and MongoDB</footer>
    </>
  );
}
