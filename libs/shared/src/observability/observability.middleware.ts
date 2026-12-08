import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import {
  formatTraceparent,
  traceContextFromHeaders,
  traceContextStorage,
} from './trace-context';

@Injectable()
export class ObservabilityMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const context = traceContextFromHeaders(
      req.headers as Record<string, unknown>,
    );
    (req as Request & { traceContext: typeof context }).traceContext = context;
    res.setHeader('x-trace-id', context.traceId);
    res.setHeader('traceparent', formatTraceparent(context));

    traceContextStorage.run(context, () => next());
  }
}
