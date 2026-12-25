import type { RoleCode } from '@jam-atlas/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest, ensureCsrfToken, setCsrfToken } from '../lib/api-client';

export interface UserRoleEntry {
  id: string;
  roleCode: RoleCode;
  eventId: string | null;
  event: {
    id: string;
    slug: string;
    title: string;
    status: string;
  } | null;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  bio: string | null;
  status: 'active' | 'inactive';
  mustChangePassword: boolean;
  roleAssignments: UserRoleEntry[];
}

export interface ActiveContextValue {
  roleCode: RoleCode | null;
  eventId: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  activeContext: ActiveContextValue;
  setActiveContext: (next: ActiveContextValue) => void;
  refreshUser: () => Promise<AuthUser | null>;
  applyAuthenticatedUser: (user: AuthUser | null, csrfToken?: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function deriveDefaultContext(user: AuthUser | null): ActiveContextValue {
  if (!user || user.roleAssignments.length === 0) {
    return { roleCode: null, eventId: null };
  }
  const first = user.roleAssignments[0]!;
  return { roleCode: first.roleCode, eventId: first.eventId };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeContext, setActiveContext] = useState<ActiveContextValue>({
    roleCode: null,
    eventId: null,
  });

  const applyAuthenticatedUser = useCallback((nextUser: AuthUser | null, csrfToken?: string) => {
    if (csrfToken) {
      setCsrfToken(csrfToken);
    } else {
      setCsrfToken(null);
    }
    setUser(nextUser);
    setActiveContext((prev) => {
      if (!nextUser) return { roleCode: null, eventId: null };
      const stillValid = nextUser.roleAssignments.some(
        (r) => r.roleCode === prev.roleCode && r.eventId === prev.eventId,
      );
      return stillValid ? prev : deriveDefaultContext(nextUser);
    });
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      await ensureCsrfToken();
      const data = await apiRequest<{ user: AuthUser | null }>('/api/auth/me');
      applyAuthenticatedUser(data.user);
      return data.user;
    } catch {
      applyAuthenticatedUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [applyAuthenticatedUser]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      applyAuthenticatedUser(null);
      setCsrfToken(null);
      await ensureCsrfToken().catch(() => {});
    }
  }, [applyAuthenticatedUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      activeContext,
      setActiveContext,
      refreshUser,
      applyAuthenticatedUser,
      logout,
    }),
    [user, loading, activeContext, refreshUser, applyAuthenticatedUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth yalnizca AuthProvider icinde kullanilabilir.');
  }
  return ctx;
}
