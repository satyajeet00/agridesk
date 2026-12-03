import { ApiError } from "./api";
import { msgs } from "@/i18n";

/** Backend error codes map to text in i18n/messages/common.ts (errors). */


export function errorCode(err: unknown): string | null {
  if (err instanceof ApiError) {
    const body = err.body as { error?: string } | null;
    return body?.error ?? (err.status === 0 ? "network_error" : null);
  }
  return null;
}

/** Field-level errors from a 400 validation_failed response. */
export function fieldErrors(err: unknown): Record<string, string> {
  if (err instanceof ApiError) {
    const body = err.body as { fields?: Record<string, string> } | null;
    return body?.fields ?? {};
  }
  return {};
}

export function errorMessage(err: unknown, fallback?: string): string {
  const code = errorCode(err);
  const m = msgs();
  return (code && m.errors[code]) || fallback || m.common.somethingWrong;
}
