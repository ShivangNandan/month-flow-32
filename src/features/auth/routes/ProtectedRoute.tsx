import { Navigate, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useAuth } from "../hooks/useAuth";

const PUBLIC_AUTH_PATHS = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
]);

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen bg-background px-4 grid place-items-center">
      <div className="text-center">
        <div className="mx-auto size-10 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
        <p className="mt-4 text-sm text-muted-foreground">Checking your session...</p>
      </div>
    </div>
  );
}

/**
 * Reusable route guard for authenticated application areas.
 * Allowed callers: routing hierarchy and root layout only.
 * Do not call from feature services, repositories, or page business logic.
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isPublicAuthPath = PUBLIC_AUTH_PATHS.has(pathname);

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated && !isPublicAuthPath) {
    return <Navigate to="/login" replace />;
  }

  if (
    isAuthenticated &&
    (pathname === "/login" || pathname === "/signup" || pathname === "/forgot-password" || pathname === "/reset-password")
  ) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
