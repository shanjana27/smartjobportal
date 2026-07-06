import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './Components/ProtectedRoute';

// Public
import Landing from './Pages/Landing';
import Login from './Pages/Login';
import Signup from './Pages/Signup';

// Worker
import WorkerDashboard from './Pages/WorkerDashboard';
import WorkerProfile from './Pages/WorkerProfile';
import Jobs from './Pages/Jobs';
import SavedJobs from './Pages/SavedJobs';
import MyApplications from './Pages/MyApplications';
import WorkerHistory from './Pages/WorkerHistory';

// Employer
import EmployerDashboard from './Pages/EmployerDashboard';
import EmployerProfile from './Pages/EmployerProfile';
import PostJob from './Pages/PostJob';
import Applications from './Pages/Applications';
import EmployerHistory from './Pages/EmployerHistory';
import FavoriteWorkers from './Pages/FavoriteWorkers';

// Shared
import UserAccount from './Pages/UserAccount';
import Chat from './Pages/Chat';
import EarningsSummary from './Pages/EarningsSummary';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Worker Routes */}
        <Route path="/worker-dashboard" element={
          <ProtectedRoute role="worker"><WorkerDashboard /></ProtectedRoute>
        } />
        <Route path="/worker-profile" element={
          <ProtectedRoute role="worker"><WorkerProfile /></ProtectedRoute>
        } />
        <Route path="/jobs" element={
          <ProtectedRoute role="worker"><Jobs /></ProtectedRoute>
        } />
        <Route path="/saved-jobs" element={
          <ProtectedRoute role="worker"><SavedJobs /></ProtectedRoute>
        } />
        <Route path="/my-applications" element={
          <ProtectedRoute role="worker"><MyApplications /></ProtectedRoute>
        } />
        <Route path="/worker-history" element={
          <ProtectedRoute role="worker"><WorkerHistory /></ProtectedRoute>
        } />
        <Route path="/earnings" element={
          <ProtectedRoute role="worker"><EarningsSummary /></ProtectedRoute>
        } />

        {/* Employer Routes */}
        <Route path="/employer-dashboard" element={
          <ProtectedRoute role="employer"><EmployerDashboard /></ProtectedRoute>
        } />
        <Route path="/employer-profile" element={
          <ProtectedRoute role="employer"><EmployerProfile /></ProtectedRoute>
        } />
        <Route path="/post-job" element={
          <ProtectedRoute role="employer"><PostJob /></ProtectedRoute>
        } />
        <Route path="/applications" element={
          <ProtectedRoute role="employer"><Applications /></ProtectedRoute>
        } />
        <Route path="/employer-history" element={
          <ProtectedRoute role="employer"><EmployerHistory /></ProtectedRoute>
        } />
        <Route path="/favorite-workers" element={
          <ProtectedRoute role="employer"><FavoriteWorkers /></ProtectedRoute>
        } />

        {/* Shared */}
        <Route path="/account" element={
          <ProtectedRoute><UserAccount /></ProtectedRoute>
        } />
        <Route path="/chat" element={
          <ProtectedRoute><Chat /></ProtectedRoute>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
