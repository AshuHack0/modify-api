import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ErrorCode, ErrorDetail } from './errors';

const DEFAULT_CODES: Record<number, ErrorCode> = {
  400: 'bad_request',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  413: 'payload_too_large',
  422: 'unprocessable_photo',
  429: 'rate_limited',
  501: 'not_implemented',
  502: 'upstream_error',
  503: 'not_configured',
};

/** Turns every error into `{ error: { code, message, details }, requestId }`. */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly log = new Logger('HttpError');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const req = host.switchToHttp().getRequest<Request & { requestId?: string }>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: ErrorCode = 'internal_error';
    let message = 'Something went wrong.';
    let details: ErrorDetail[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = DEFAULT_CODES[status] ?? 'internal_error';
      const body = exception.getResponse() as string | Record<string, unknown>;
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body.code === 'string') {
        code = body.code as ErrorCode;
        message = String(body.message ?? message);
        details = body.details as ErrorDetail[] | undefined;
      } else if (Array.isArray(body.message)) {
        // class-validator output from the ValidationPipe.
        code = 'validation_failed';
        message = 'Some fields are not valid.';
        details = (body.message as string[]).map((m) => ({ field: m.split(' ')[0], issue: m }));
      } else if (typeof body.message === 'string') {
        message = body.message;
      }
    } else {
      this.log.error(exception);
    }

    res.status(status).json({ error: { code, message, details }, requestId: req.requestId });
  }
}
