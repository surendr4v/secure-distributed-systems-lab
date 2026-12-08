import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { httpRequestCounter, httpRequestDuration } from './request-metrics';

@Injectable()
export class ObservabilityInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const started = process.hrtime.bigint();
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    let status = 200;
    const record = () => {
      const route =
        (req.route?.path as string | undefined) || req.path || 'unknown';
      const elapsed = Number(process.hrtime.bigint() - started) / 1e9;
      httpRequestCounter.inc({
        method: req.method,
        route,
        status: String(status),
      });
      httpRequestDuration.observe(
        { method: req.method, route, status: String(status) },
        elapsed,
      );
    };

    return next.handle().pipe(
      catchError((error) => {
        status = error?.status || res.statusCode || 500;
        return throwError(() => error);
      }),
      finalize(() => {
        if (res.statusCode >= 100) status = res.statusCode || status;
        record();
      }),
    );
  }
}
