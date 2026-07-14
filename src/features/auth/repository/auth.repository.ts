import type { Subscription } from "@supabase/supabase-js";

import { getSupabaseClient, requireSupabaseClient } from "@/lib/supabase";
import {
  captureServiceResult,
  serviceSuccess,
  type ServiceResult,
} from "@/services/service-result";

export type AuthRepositoryUser = {
  id: string;
  email: string | null;
  userMetadata: Record<string, unknown>;
  createdAt: string | null;
};

export type AuthRepositorySession = {
  user: AuthRepositoryUser | null;
};

type AuthChangeCallback = (session: AuthRepositorySession | null) => void;

function mapRepositoryUser(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
  created_at?: string;
}): AuthRepositoryUser {
  return {
    id: user.id,
    email: user.email ?? null,
    userMetadata: user.user_metadata ?? {},
    createdAt: user.created_at ?? null,
  };
}

function mapRepositorySession(
  session: {
    user?: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
      created_at?: string;
    };
  } | null,
): AuthRepositorySession | null {
  if (!session?.user) return null;
  return { user: mapRepositoryUser(session.user) };
}

/**
 * Auth repository for direct Supabase Auth communication.
 * Allowed callers: auth service only.
 * Do not call from UI components, hooks, routes, or context.
 */
export const authRepository = {
  signUp(
    email: string,
    password: string,
    fullName: string,
  ): Promise<ServiceResult<AuthRepositorySession | null>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient().auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });

      if (error) throw error;
      return mapRepositorySession(data.session ?? (data.user ? { user: data.user } : null));
    });
  },

  signIn(email: string, password: string): Promise<ServiceResult<AuthRepositorySession | null>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient().auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return mapRepositorySession(data.session);
    });
  },

  signInWithGoogle(redirectTo: string): Promise<ServiceResult<void>> {
    return captureServiceResult(async () => {
      const { error } = await requireSupabaseClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });

      if (error) throw error;
    });
  },

  signOut(): Promise<ServiceResult<void>> {
    return captureServiceResult(async () => {
      const { error } = await requireSupabaseClient().auth.signOut();
      if (error) throw error;
    });
  },

  resetPassword(email: string, redirectTo: string): Promise<ServiceResult<void>> {
    return captureServiceResult(async () => {
      const { error } = await requireSupabaseClient().auth.resetPasswordForEmail(email, {
        redirectTo,
      });

      if (error) throw error;
    });
  },

  updatePassword(password: string): Promise<ServiceResult<AuthRepositorySession | null>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient().auth.updateUser({ password });
      if (error) throw error;
      return mapRepositorySession(data.user ? { user: data.user } : null);
    });
  },

  getCurrentSession(): Promise<ServiceResult<AuthRepositorySession | null>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient().auth.getSession();
      if (error) throw error;
      return mapRepositorySession(data.session);
    });
  },

  getCurrentUser(): Promise<ServiceResult<AuthRepositoryUser | null>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient().auth.getUser();
      if (error) throw error;
      return data.user ? mapRepositoryUser(data.user) : null;
    });
  },

  refreshSession(): Promise<ServiceResult<AuthRepositorySession | null>> {
    return captureServiceResult(async () => {
      const { data, error } = await requireSupabaseClient().auth.refreshSession();
      if (error) throw error;
      return mapRepositorySession(data.session);
    });
  },

  listenToAuthChanges(callback: AuthChangeCallback): ServiceResult<() => void> {
    try {
      const client = getSupabaseClient();

      if (!client) {
        callback(null);
        return serviceSuccess(() => {});
      }

      const { data } = client.auth.onAuthStateChange((_event, session) => {
        callback(mapRepositorySession(session));
      });

      const subscription: Subscription = data.subscription;
      return serviceSuccess(() => subscription.unsubscribe());
    } catch (error) {
      return {
        ok: false,
        error: {
          code: "unknown_error",
          message: "Unable to listen for auth changes.",
          cause: error,
        },
      };
    }
  },
};
