import { useState, useEffect, useCallback } from 'react';

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export function useSpotifyAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  const checkAuth = useCallback(async () => {
    try {
      const result = await window.electronAPI?.getStoredToken();
      if (result?.token) {
        setAuthState({ isAuthenticated: true, isLoading: false, error: null });
      } else {
        setAuthState({ isAuthenticated: false, isLoading: false, error: null });
      }
    } catch (e) {
      setAuthState({ isAuthenticated: false, isLoading: false, error: 'Failed to check auth' });
    }
  }, []);

  const startAuth = useCallback(async (customClientId?: string) => {
    setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      await window.electronAPI?.startAuth(customClientId);
      // Auth completes via event listener
    } catch (e) {
      setAuthState({ isAuthenticated: false, isLoading: false, error: 'Failed to start auth' });
    }
  }, []);

  const setCustomClientId = useCallback(async (clientId: string) => {
    try {
      await window.electronAPI?.setCustomClientId(clientId);
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Failed to save client ID' };
    }
  }, []);

  // Listen for auth completion
  useEffect(() => {
    const handleAuthComplete = (success: boolean) => {
      if (success) {
        setAuthState({ isAuthenticated: true, isLoading: false, error: null });
      } else {
        setAuthState({ isAuthenticated: false, isLoading: false, error: 'Authentication failed' });
      }
    };

    window.electronAPI?.onAuthComplete(handleAuthComplete);

    return () => {
      window.electronAPI?.removeAllListeners('auth:complete');
    };
  }, []);

  // Initial auth check
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return {
    ...authState,
    startAuth,
    setCustomClientId,
    checkAuth,
  };
}
