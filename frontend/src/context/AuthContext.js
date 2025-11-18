import React, { useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

const AuthContext = React.createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        fetch(`http://localhost:8080/api/user_profile.php?user_id=${firebaseUser.uid}`)
          .then(res => res.json())
          .then(data => {
            const profile = data?.data?.user || data;
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              name: profile?.name || firebaseUser.displayName || "",
              moderator: profile?.moderator ?? 0,
              verified: profile?.verified ?? 0,
              profile_image: profile?.profile_image ?? null
            });
            setLoading(false);
          })
          .catch(() => {
            // fallback to firebase only
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              name: firebaseUser.displayName || "",
              moderator: 0
            });
            setLoading(false);
          });
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const value = { user, loading };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
