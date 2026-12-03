import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAdmin = false,
}) => {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();

  // While Firebase authentication state is being restored, display a clean loader
  // This prevents unneeded redirects to /login on page refresh!
  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 border-3 border-[#3D5238] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs font-heading font-medium text-stone-500 tracking-wide">
          Memeriksa sesi LOKA...
        </p>
      </div>
    );
  }

  // If user is not authenticated, redirect to /login and record the intended destination in location.state
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If this route requires admin privileges and the user is not an admin, redirect to public homepage
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
