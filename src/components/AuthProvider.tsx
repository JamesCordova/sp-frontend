"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import { api, ApiError } from "@/lib/api";
import type { Me } from "@/lib/types";

type AuthContextValue = {
  loading: boolean;
  session: Session | null;
  token: string | null;
  me: Me | null;
  meLoading: boolean;
  meError: string | null;
  refreshMe: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [meLoading, setMeLoading] = useState(false);
  const [meError, setMeError] = useState<string | null>(null);
  const lastFetchedFor = useRef<string | null>(null);

  const loadMe = useCallback(async (token: string) => {
    setMeLoading(true);
    setMeError(null);
    try {
      const result = await api.get<Me>("/me", token);
      setMe(result);
    } catch (err) {
      setMe(null);
      setMeError(err instanceof ApiError ? err.message : "No se pudo cargar el perfil.");
    } finally {
      setMeLoading(false);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
      if (!nextSession) {
        setMe(null);
        lastFetchedFor.current = null;
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const token = session?.access_token ?? null;
    if (token && lastFetchedFor.current !== token) {
      lastFetchedFor.current = token;
      loadMe(token);
    }
  }, [session, loadMe]);

  const refreshMe = useCallback(async () => {
    if (session?.access_token) await loadMe(session.access_token);
  }, [session, loadMe]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setMe(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        token: session?.access_token ?? null,
        me,
        meLoading,
        meError,
        refreshMe,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
