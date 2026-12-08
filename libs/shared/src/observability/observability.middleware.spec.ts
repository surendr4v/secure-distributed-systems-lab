import { ObservabilityMiddleware } from './observability.middleware';

describe('ObservabilityMiddleware', () => {
  it('adds trace headers and continues', () => {
    const middleware = new ObservabilityMiddleware();
    const req: any = {
      headers: { 'x-trace-id': '0123456789abcdef0123456789abcdef' },
    };
    const headers: Record<string, string> = {};
    const res: any = {
      setHeader: (name: string, value: string) => {
        headers[name] = value;
      },
    };
    const next = jest.fn();

    middleware.use(req, res, next);

    expect(headers['x-trace-id']).toBe('0123456789abcdef0123456789abcdef');
    expect(headers.traceparent).toMatch(/^00-/);
    expect(next).toHaveBeenCalled();
  });
});
