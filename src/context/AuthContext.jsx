import { createContext, useContext, useState } from 'react';
import { authenticate, endSession, readActiveProfile } from '../data/account-auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(readActiveProfile);

  function signIn(credentials) {
    const error = authenticate(credentials);
    if (!error) setProfile(readActiveProfile());
    return error;
  }

  function signOut() {
    endSession();
    setProfile(null);
  }

  return <AuthContext.Provider value={{ profile, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
