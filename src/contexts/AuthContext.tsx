import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  loading: boolean;
  authError: string | null;
  sessionExpiredNotice: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);
  const inMemoryTokenRef = useRef<string | null>(null);
  const inactivityTimerRef = useRef<number | null>(null);

  const logout = useCallback(async () => {
    inMemoryTokenRef.current = null;
    await signOut(auth);
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) {
      window.clearTimeout(inactivityTimerRef.current);
    }
    if (firebaseUser) {
      inactivityTimerRef.current = window.setTimeout(() => {
        setSessionExpiredNotice(true);
        void logout();
      }, INACTIVITY_TIMEOUT_MS);
    }
  }, [firebaseUser, logout]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          inMemoryTokenRef.current = await user.getIdToken();
          setSessionExpiredNotice(false);
        } catch (err) {
          console.error('Token retrieval failed:', err);
        }
      } else {
        inMemoryTokenRef.current = null;
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    const handleActivity = () => resetInactivityTimer();
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));
    resetInactivityTimer();
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      if (inactivityTimerRef.current) {
        window.clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [firebaseUser, resetInactivityTimer]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setSessionExpiredNotice(false);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      inMemoryTokenRef.current = await result.user.getIdToken();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Google Sign-In failed.';
      setAuthError(msg);
    }
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    inMemoryTokenRef.current = token;
    return token;
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        loading,
        authError,
        sessionExpiredNotice,
        signInWithGoogle,
        logout,
        getIdToken,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
