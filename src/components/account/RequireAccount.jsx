import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { accountRedirect } from '../../hooks/useRequireAccount.js';

export default function RequireAccount() {
  const { profile } = useAuth();
  const location = useLocation();
  return profile ? <Outlet /> : <Navigate to="/account" state={accountRedirect(location)} replace />;
}
