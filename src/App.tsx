import { useCallback, useEffect, useState } from 'react';
import { ROLES, type PublicUser } from '../shared/validation';
import { apiFetch, setAuthToken, setUnauthorizedHandler } from './lib/api';
import { AuthView } from './components/AuthView';
import { AdminDashboard } from './components/AdminDashboard';
import { UserDashboard } from './components/UserDashboard';
import { OwnerDashboard } from './components/OwnerDashboard';

export default function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [initializing, setInitializing] = useState(true);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await apiFetch<{ hasAdmin: boolean }>('/api/auth/status');
      setHasAdmin(res.hasAdmin);
    } catch {
      setHasAdmin(true);
    } finally {
      setInitializing(false);
    }
  }, []);

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    setUnauthorizedHandler(handleLogout);
    refreshStatus();
    return () => setUnauthorizedHandler(null);
  }, [handleLogout, refreshStatus]);

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading StorePulse...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        hasAdmin={hasAdmin}
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
          setHasAdmin(true);
        }}
      />
    );
  }

  if (user.role === ROLES.SYSTEM_ADMIN) {
    return <AdminDashboard currentUser={user} onLogout={handleLogout} />;
  }

  if (user.role === ROLES.STORE_OWNER) {
    return <OwnerDashboard currentUser={user} onLogout={handleLogout} />;
  }

  return <UserDashboard currentUser={user} onLogout={handleLogout} />;
}
