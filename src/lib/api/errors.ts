export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "MFA_REQUIRED"
  | "ACCOUNT_LOCKED"
  | "ACCOUNT_BLOCKED"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 422,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  MFA_REQUIRED: 401,
  ACCOUNT_LOCKED: 429,
  ACCOUNT_BLOCKED: 403,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
};

/** A failure that is safe to show to the caller. Anything else becomes a generic 500. */
export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: ApiErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.details = details;
  }
}
