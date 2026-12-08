import {
  formatTraceparent,
  traceContextFromHeaders,
  traceContextStorage,
} from './trace-context';

describe('trace context', () => {
  it('accepts a valid W3C traceparent', () => {
    const context = traceContextFromHeaders({
      traceparent: '00-0123456789abcdef0123456789abcdef-0123456789abcdef-01',
    });
    expect(context.traceId).toBe('0123456789abcdef0123456789abcdef');
    expect(formatTraceparent(context)).toMatch(/^00-/);
  });

  it('generates and exposes an async-local context', () => {
    const context = traceContextFromHeaders({});
    traceContextStorage.run(context, () => {
      expect(traceContextStorage.getStore()?.traceId).toBe(context.traceId);
    });
  });
});
