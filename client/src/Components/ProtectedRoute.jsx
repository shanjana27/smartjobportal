import { Navigate } from 'react-router-dom';
import { getCurrentUser } from '../utils/profileStorage';

function ProtectedRoute({ children, role }) {
  const user = getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'worker' ? '/worker-dashboard' : '/employer-dashboard'} replace />;
  }
  return children;
}

export default ProtectedRoute;
