import { useContext } from "react";

import { AuthContext } from "../context/auth-context";

/**
 * Public hook for UI access to authentication state and actions.
 * Allowed callers: UI components, route components, and route guards.
 * Do not call from repositories, services, mappers, or non-React modules.
 */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}
