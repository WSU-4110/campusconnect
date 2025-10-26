import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onIdTokenChanged,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth } from '../firebase';

const AuthContext = createContext({
  user: null,
  loading: true,
  idToken: null,
  refreshIdToken: async () => null,
  signOut: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [idToken, setIdToken] = useState(null);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const token = await firebaseUser.getIdToken();
        setIdToken(token);
      } else {
        setUser(null);
        setIdToken(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      idToken,
      refreshIdToken: async () => {
        if (!auth.currentUser) return null;
        const fresh = await auth.currentUser.getIdToken(true);
        setIdToken(fresh);
        return fresh;
      },
      signOut: () => firebaseSignOut(auth),
    }),
    [user, loading, idToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
