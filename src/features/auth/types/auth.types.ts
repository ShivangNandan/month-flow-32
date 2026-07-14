import type { ReactNode } from "react";

export type AuthUser = {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  createdAt: string | null;
};

export type SignInCredentials = {
  email: string;
  password: string;
};

export type SignUpCredentials = SignInCredentials & {
  fullName: string;
};

export type PasswordResetRequest = {
  email: string;
};

export type PasswordUpdateRequest = {
  password: string;
};

export type AuthActionError = {
  message: string;
};

export type AuthActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: AuthActionError };

export type AuthContextValue = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (credentials: SignInCredentials) => Promise<AuthActionResult<AuthUser | null>>;
  signUp: (credentials: SignUpCredentials) => Promise<AuthActionResult<AuthUser | null>>;
  signInWithGoogle: () => Promise<AuthActionResult<void>>;
  signOut: () => Promise<AuthActionResult<void>>;
  resetPassword: (request: PasswordResetRequest) => Promise<AuthActionResult<void>>;
  updatePassword: (request: PasswordUpdateRequest) => Promise<AuthActionResult<AuthUser | null>>;
  refreshSession: () => Promise<AuthActionResult<AuthUser | null>>;
};

export type AuthProviderProps = {
  children: ReactNode;
};
