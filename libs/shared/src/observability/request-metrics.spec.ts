import { httpRequestCounter, httpRequestDuration } from './request-metrics';

describe('request metrics', () => {
  it('records counter and duration metrics', () => {
    httpRequestCounter.inc({ method: 'GET', route: '/health', status: '200' });
    httpRequestDuration.observe(
      { method: 'GET', route: '/health', status: '200' },
      0.01,
    );

    expect(httpRequestCounter).toBeDefined();
    expect(httpRequestDuration).toBeDefined();
  });
});
