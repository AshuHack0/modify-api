import { HttpException, HttpStatus } from '@nestjs/common';

/** Error codes from the API reference (docs, section 4.1). */
export type ErrorCode =
  | 'bad_request'
  | 'validation_failed'
  | 'unauthorized'
  | 'forbidden'
  | 'invalid_edit_token'
  | 'not_found'
  | 'conflict'
  | 'incompatible_part'
  | 'payload_too_large'
  | 'unprocessable_photo'
  | 'rate_limited'
  | 'ai_budget_exhausted'
  | 'upstream_error'
  | 'not_configured'
  | 'not_implemented'
  | 'internal_error';

export interface ErrorDetail {
  field?: string;
  issue: string;
}

/** Throw this from services: `throw new ApiError(404, 'not_found', 'Vehicle not found.')`. */
export class ApiError extends HttpException {
  constructor(status: HttpStatus | number, code: ErrorCode, message: string, details?: ErrorDetail[]) {
    super({ code, message, details }, status);
  }
}

/** Placeholder for endpoints that are designed but not built yet. */
export const notImplemented = (what: string) =>
  new ApiError(HttpStatus.NOT_IMPLEMENTED, 'not_implemented', `${what} is not built yet.`);
