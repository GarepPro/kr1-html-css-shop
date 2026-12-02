import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function accountRedirect({ pathname, search, hash }) {
  return { returnTo: pathname + search + hash };
}

export function useRequireAccount() {
  const { profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  return () => {
    if (profile) return true;
    navigate('/account', { state: accountRedirect(location) });
    return false;
  };
}
