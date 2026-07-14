import { toBackendError, type BackendError } from "./backend-error";

export type ServiceResult<T> = { ok: true; data: T } | { ok: false; error: BackendError };

export function serviceSuccess<T>(data: T): ServiceResult<T> {
  return { ok: true, data };
}

export function serviceFailure(error: unknown): ServiceResult<never> {
  return { ok: false, error: toBackendError(error) };
}

export async function captureServiceResult<T>(task: () => Promise<T>): Promise<ServiceResult<T>> {
  try {
    return serviceSuccess(await task());
  } catch (error) {
    return serviceFailure(error);
  }
}
