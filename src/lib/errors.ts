/**
 * Errors raised by the Redux data layer (src/services). They carry the same
 * status and code values the backend used, so the screens handle them the
 * same way: VALIDATION_ERROR with field messages, 404 not found, 409 conflicts.
 */

export interface FieldIssue {
  field: string;
  message: string;
}

export class DomainError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'DomainError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** Field errors from a VALIDATION_ERROR, keyed by field name. */
  get fieldErrors(): Record<string, string> {
    if (this.code !== 'VALIDATION_ERROR' || !Array.isArray(this.details)) return {};
    const out: Record<string, string> = {};
    for (const issue of this.details as FieldIssue[]) {
      if (issue.field && !out[issue.field]) out[issue.field] = issue.message;
    }
    return out;
  }
}

export const notFound = (what: string, code: string) => new DomainError(404, code, `${what} not found`);
export const conflict = (message: string, code: string, details?: unknown) => new DomainError(409, code, message, details);
export const unprocessable = (message: string, code: string, details?: unknown) => new DomainError(422, code, message, details);
export const badRequest = (message: string, code: string) => new DomainError(400, code, message);

/** A user-facing message for any thrown value. */
export function errorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err instanceof Error) return err.message;
  return fallback;
}

/**
 * Collects field problems and throws one VALIDATION_ERROR, like the backend's
 * schema check. `check(cond, field, message)` records a problem when cond is false.
 */
export function validator() {
  const issues: FieldIssue[] = [];
  return {
    check(ok: boolean, field: string, message: string) {
      if (!ok && !issues.some((i) => i.field === field)) issues.push({ field, message });
    },
    done() {
      if (issues.length) throw new DomainError(422, 'VALIDATION_ERROR', issues[0].message, issues);
    },
  };
}
