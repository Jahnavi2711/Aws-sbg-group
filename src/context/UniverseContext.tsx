import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { MemberUser, PublicUniverseData, SessionUser } from "../types/universe";

interface UniverseContextValue {
  data: PublicUniverseData | null;
  loading: boolean;
  error: string | null;
  refreshUniverse: () => Promise<void>;
  user: SessionUser | null;
  authChecked: boolean;
  setUser: React.Dispatch<React.SetStateAction<SessionUser | null>>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  memberUser: MemberUser | null;
  memberAuthChecked: boolean;
  setMemberUser: React.Dispatch<React.SetStateAction<MemberUser | null>>;
  logoutMember: () => Promise<void>;
  toggleEventRsvp: (eventId: string) => Promise<void>;
}

const UniverseContext = createContext<UniverseContextValue | undefined>(undefined);

export function UniverseProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PublicUniverseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [memberUser, setMemberUser] = useState<MemberUser | null>(null);
  const [memberAuthChecked, setMemberAuthChecked] = useState(false);

  const refreshUniverse = useCallback(async () => {
    try {
      setError(null);
      const res = await api.getUniverse();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load AWS Student Builder Group data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.getSession();
      setUser(res.authenticated ? res.user : null);
    } catch {
      setUser(null);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  const refreshMemberSession = useCallback(async () => {
    try {
      const res = await api.getMemberSession();
      setMemberUser(res.authenticated ? res.user : null);
    } catch {
      setMemberUser(null);
    } finally {
      setMemberAuthChecked(true);
    }
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  const logoutMember = useCallback(async () => {
    await api.logoutMember();
    setMemberUser(null);
  }, []);

  const toggleEventRsvp = useCallback(
    async (eventId: string) => {
      const res = await api.toggleEventRsvp(eventId);
      setMemberUser(res.user);
      await refreshUniverse();
    },
    [refreshUniverse]
  );

  useEffect(() => {
    void refreshUniverse();
    void refreshSession();
    void refreshMemberSession();
  }, [refreshUniverse, refreshSession, refreshMemberSession]);

  return (
    <UniverseContext.Provider
      value={{
        data,
        loading,
        error,
        refreshUniverse,
        user,
        authChecked,
        setUser,
        refreshSession,
        logout,
        memberUser,
        memberAuthChecked,
        setMemberUser,
        logoutMember,
        toggleEventRsvp,
      }}
    >
      {children}
    </UniverseContext.Provider>
  );
}

export function useUniverse() {
  const ctx = useContext(UniverseContext);
  if (!ctx) throw new Error("useUniverse must be used inside UniverseProvider");
  return ctx;
}
