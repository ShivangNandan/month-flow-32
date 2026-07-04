export type BackendErrorCode =
  "configuration_error" | "network_error" | "auth_error" | "validation_error" | "unknown_error";

export type BackendError = {
  code: BackendErrorCode;
  message: string;
  cause?: unknown;
};

const DEFAULT_ERROR_MESSAGE = "Something went wrong. Please try again.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readMessage(error: unknown): string | undefined {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (isRecord(error) && typeof error.message === "string") return error.message;
  return undefined;
}

export function toBackendError(error: unknown, fallback = DEFAULT_ERROR_MESSAGE): BackendError {
  const message = readMessage(error) ?? fallback;

  if (message.toLowerCase().includes("supabase is not configured")) {
    return { code: "configuration_error", message, cause: error };
  }

  if (isRecord(error) && typeof error.status === "number") {
    if (error.status === 401 || error.status === 403) {
      return { code: "auth_error", message, cause: error };
    }

    if (error.status === 400 || error.status === 422) {
      return { code: "validation_error", message, cause: error };
    }
  }

  if (message.toLowerCase().includes("failed to fetch")) {
    return { code: "network_error", message, cause: error };
  }

  return { code: "unknown_error", message, cause: error };
}
