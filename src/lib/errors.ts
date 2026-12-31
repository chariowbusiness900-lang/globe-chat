export type AppErrorCode =
  "rate_limited" | "too_long" | "read_only" | "unreachable" | "not_found" | "forbidden" | "unknown";

/** Erreur métier issue de la base du chef ou du transport. */
export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export function messageForAppError(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Une erreur inattendue est survenue.";
}
