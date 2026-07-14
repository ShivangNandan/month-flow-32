import { useCallback, useEffect, useMemo, useState } from "react";

import { authService } from "../services/auth.service";
import type {
  AuthActionResult,
  AuthContextValue,
  AuthProviderProps,
  AuthUser,
  PasswordResetRequest,
  PasswordUpdateRequest,
  SignInCredentials,
  SignUpCredentials,
} from "../types/auth.types";
import { AuthContext } from "./auth-context";

/**
 * AuthProvider owns session initialization and application auth state.
 * Allowed callers: root application setup only.
 * Do not call from pages, feature components, repositories, or services.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let unsubscribe: (() => void) | undefined;

    async function initializeSession() {
      const result = await authService.getCurrentSession();
      if (!isMounted) return;

      if (result.ok) {
        setUser(result.data);
      }

      const listener = authService.listenToAuthChanges((nextUser) => {
        setUser(nextUser);
      });

      if (listener.ok) {
        unsubscribe = listener.data;
      }

      setIsLoading(false);
    }

    void initializeSession();

    return () => {
      isMounted = false;
      unsubscribe?.();
    };
  }, []);

  const runAuthAction = useCallback(
    async <T,>(
      action: () => Promise<AuthActionResult<T>>,
      nextUser?: (data: T) => AuthUser | null,
    ) => {
      const result = await action();

      if (result.ok && nextUser) {
        setUser(nextUser(result.data));
      }

      return result;
    },
    [],
  );

  const signIn = useCallback(
    (credentials: SignInCredentials) =>
      runAuthAction(
        () => authService.signIn(credentials),
        (data) => data,
      ),
    [runAuthAction],
  );

  const signUp = useCallback(
    (credentials: SignUpCredentials) =>
      runAuthAction(
        () => authService.signUp(credentials),
        (data) => data,
      ),
    [runAuthAction],
  );

  const signInWithGoogle = useCallback(() => authService.signInWithGoogle(), []);

  const signOut = useCallback(async () => {
    const result = await authService.signOut();
    if (result.ok) {
      setUser(null);
    }
    return result;
  }, []);

  const resetPassword = useCallback(
    (request: PasswordResetRequest) => authService.resetPassword(request),
    [],
  );

  const updatePassword = useCallback(
    (request: PasswordUpdateRequest) =>
      runAuthAction(
        () => authService.updatePassword(request),
        (data) => data,
      ),
    [runAuthAction],
  );

  const refreshSession = useCallback(
    () =>
      runAuthAction(
        () => authService.refreshSession(),
        (data) => data,
      ),
    [runAuthAction],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      resetPassword,
      updatePassword,
      refreshSession,
    }),
    [
      isLoading,
      refreshSession,
      resetPassword,
      signIn,
      signInWithGoogle,
      signOut,
      signUp,
      updatePassword,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
