import { toBackendError, type BackendError } from "@/services/backend-error";

import { authRepository } from "../repository/auth.repository";
import type {
  AuthActionResult,
  AuthUser,
  PasswordResetRequest,
  PasswordUpdateRequest,
  SignInCredentials,
  SignUpCredentials,
} from "../types/auth.types";
import { mapAuthRepositorySession, mapAuthRepositoryUser } from "../utils/auth.mapper";

const AUTH_FALLBACK_MESSAGE = "We could not complete that request. Please try again.";

function getAppOrigin() {
  if (typeof window === "undefined") return "";
  return window.location.origin;
}

function toFriendlyAuthError(error: BackendError): AuthActionResult<never> {
  const message = error.message.toLowerCase();

  if (error.code === "configuration_error") {
    return { ok: false, error: { message: "Authentication is not configured yet." } };
  }

  if (message.includes("invalid login credentials")) {
    return { ok: false, error: { message: "The email or password is incorrect." } };
  }

  if (message.includes("email not confirmed")) {
    return { ok: false, error: { message: "Please confirm your email before signing in." } };
  }

  if (message.includes("user already registered") || message.includes("already registered")) {
    return { ok: false, error: { message: "An account with this email already exists." } };
  }

  if (message.includes("password")) {
    return { ok: false, error: { message: "Please use a stronger password." } };
  }

  return { ok: false, error: { message: error.message || AUTH_FALLBACK_MESSAGE } };
}

function fromRepositoryError<T>(error: unknown): AuthActionResult<T> {
  return toFriendlyAuthError(toBackendError(error, AUTH_FALLBACK_MESSAGE));
}

/**
 * Auth service for provider-independent authentication business logic.
 * Allowed callers: AuthContext and auth-focused tests.
 * Do not call from UI components, routes, or generic application services.
 */
export const authService = {
  async signUp(credentials: SignUpCredentials): Promise<AuthActionResult<AuthUser | null>> {
    const result = await authRepository.signUp(
      credentials.email,
      credentials.password,
      credentials.fullName,
    );
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: mapAuthRepositorySession(result.data) };
  },

  async signIn(credentials: SignInCredentials): Promise<AuthActionResult<AuthUser | null>> {
    const result = await authRepository.signIn(credentials.email, credentials.password);
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: mapAuthRepositorySession(result.data) };
  },

  async signInWithGoogle(): Promise<AuthActionResult<void>> {
    const result = await authRepository.signInWithGoogle(`${getAppOrigin()}/`);
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: undefined };
  },

  async signOut(): Promise<AuthActionResult<void>> {
    const result = await authRepository.signOut();
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: undefined };
  },

  async resetPassword(request: PasswordResetRequest): Promise<AuthActionResult<void>> {
    const result = await authRepository.resetPassword(
      request.email,
      `${getAppOrigin()}/reset-password`,
    );
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: undefined };
  },

  async updatePassword(request: PasswordUpdateRequest): Promise<AuthActionResult<AuthUser | null>> {
    const result = await authRepository.updatePassword(request.password);
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: mapAuthRepositorySession(result.data) };
  },

  async getCurrentSession(): Promise<AuthActionResult<AuthUser | null>> {
    const result = await authRepository.getCurrentSession();
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: mapAuthRepositorySession(result.data) };
  },

  async getCurrentUser(): Promise<AuthActionResult<AuthUser | null>> {
    const result = await authRepository.getCurrentUser();
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: mapAuthRepositoryUser(result.data) };
  },

  async refreshSession(): Promise<AuthActionResult<AuthUser | null>> {
    const result = await authRepository.refreshSession();
    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: mapAuthRepositorySession(result.data) };
  },

  listenToAuthChanges(callback: (user: AuthUser | null) => void): AuthActionResult<() => void> {
    const result = authRepository.listenToAuthChanges((session) => {
      callback(mapAuthRepositorySession(session));
    });

    if (!result.ok) return fromRepositoryError(result.error);
    return { ok: true, data: result.data };
  },
};
