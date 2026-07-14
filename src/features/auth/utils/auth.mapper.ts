import type { AuthUser } from "../types/auth.types";
import type { AuthRepositorySession, AuthRepositoryUser } from "../repository/auth.repository";

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

export function mapAuthRepositoryUser(user: AuthRepositoryUser | null): AuthUser | null {
  if (!user?.email) return null;

  return {
    id: user.id,
    email: user.email,
    fullName: readString(user.userMetadata.full_name) ?? readString(user.userMetadata.name),
    avatarUrl: readString(user.userMetadata.avatar_url) ?? readString(user.userMetadata.picture),
    createdAt: user.createdAt,
  };
}

export function mapAuthRepositorySession(session: AuthRepositorySession | null): AuthUser | null {
  return mapAuthRepositoryUser(session?.user ?? null);
}
