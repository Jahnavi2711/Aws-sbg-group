import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";
import type {
  EventRegistrationRecord,
  MemberUser,
  PublicUniverseData,
  SessionUser,
} from "../types/universe";

interface EventRegistrationPayload {
  fullName: string;
  phone: string;
  department: string;
  year: string;
  rollNumber?: string;
  experienceLevel: "Beginner" | "Intermediate" | "Advanced";
  notes?: string;
  agreedToGuidelines: boolean;
}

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
  myRegistrations: EventRegistrationRecord[];
  memberAuthChecked: boolean;
  setMemberUser: React.Dispatch<React.SetStateAction<MemberUser | null>>;
  refreshMemberSession: () => Promise<void>;
  logoutMember: () => Promise<void>;
  registerForEvent: (eventId: string, payload: EventRegistrationPayload) => Promise<EventRegistrationRecord>;
  cancelEventRegistration: (eventId: string) => Promise<void>;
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
  const [myRegistrations, setMyRegistrations] = useState<EventRegistrationRecord[]>([]);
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
      setMyRegistrations(res.authenticated && res.registrations ? res.registrations : []);
    } catch {
      setMemberUser(null);
      setMyRegistrations([]);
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
    setMyRegistrations([]);
  }, []);

  const registerForEvent = useCallback(
    async (eventId: string, payload: EventRegistrationPayload) => {
      const res = await api.registerForEvent(eventId, payload);
      setMemberUser(res.user);
      setMyRegistrations(res.registrations || []);
      await refreshUniverse();
      return res.registration;
    },
    [refreshUniverse]
  );

  const cancelEventRegistration = useCallback(
    async (eventId: string) => {
      const res = await api.cancelEventRegistration(eventId);
      setMemberUser(res.user);
      setMyRegistrations(res.registrations || []);
      await refreshUniverse();
    },
    [refreshUniverse]
  );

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

  useEffect(() => {
    const syncState = () => {
      if (document.visibilityState === "hidden") return;
      void refreshUniverse();
      void refreshMemberSession();
    };
    window.addEventListener("focus", syncState);
    document.addEventListener("visibilitychange", syncState);
    const intervalId = window.setInterval(syncState, 12_000);
    return () => {
      window.removeEventListener("focus", syncState);
      document.removeEventListener("visibilitychange", syncState);
      window.clearInterval(intervalId);
    };
  }, [refreshUniverse, refreshMemberSession]);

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
        myRegistrations,
        memberAuthChecked,
        setMemberUser,
        refreshMemberSession,
        logoutMember,
        registerForEvent,
        cancelEventRegistration,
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
