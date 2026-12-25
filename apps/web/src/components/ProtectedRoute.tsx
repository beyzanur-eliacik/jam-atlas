import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({
  children,
  allowDuringPasswordChange = false,
}: {
  children: ReactNode;
  allowDuringPasswordChange?: boolean;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="card" role="status" aria-live="polite">
        Oturum doğrulanıyor...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.mustChangePassword && !allowDuringPasswordChange) {
    return <Navigate to="/change-password" replace />;
  }

  return <>{children}</>;
}
