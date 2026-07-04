import { createContext } from "react";

import type { AuthContextValue } from "../types/auth.types";

/**
 * Internal React context for authentication state.
 * Allowed callers: AuthProvider and useAuth only.
 * Do not call from UI components, routes, repositories, or services.
 */
export const AuthContext = createContext<AuthContextValue | null>(null);
