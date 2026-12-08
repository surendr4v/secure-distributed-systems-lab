import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes } from 'node:crypto';

export interface TraceContext {
  traceId: string;
  spanId: string;
}

export const traceContextStorage = new AsyncLocalStorage<TraceContext>();

export function newTraceId(): string {
  return randomBytes(16).toString('hex');
}

export function newSpanId(): string {
  return randomBytes(8).toString('hex');
}

export function traceContextFromHeaders(
  headers: Record<string, unknown>,
): TraceContext {
  const traceparent = headers['traceparent'];
  if (typeof traceparent === 'string') {
    const parts = traceparent.split('-');
    if (
      parts.length === 4 &&
      /^[0]{2}$/.test(parts[0]) &&
      /^[0-9a-f]{32}$/i.test(parts[1]) &&
      /^[0-9a-f]{16}$/i.test(parts[2])
    ) {
      return { traceId: parts[1].toLowerCase(), spanId: newSpanId() };
    }
  }

  const traceIdHeader = headers['x-trace-id'];
  const traceId =
    typeof traceIdHeader === 'string' && /^[0-9a-f]{32}$/i.test(traceIdHeader)
      ? traceIdHeader.toLowerCase()
      : newTraceId();

  return { traceId, spanId: newSpanId() };
}

export function formatTraceparent(context: TraceContext): string {
  return `00-${context.traceId}-${context.spanId}-01`;
}
