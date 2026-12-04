import { CircuitBreaker } from './circuit-breaker';
import { CircuitBreakerOpenError } from './circuit-breaker.errors';

describe('CircuitBreaker', () => {
  it('opens after the configured failure threshold', async () => {
    const breaker = new CircuitBreaker('ledger', {
      failureThreshold: 2,
      resetTimeoutMs: 100,
    });

    await expect(
      breaker.execute(() => Promise.reject(new Error('offline'))),
    ).rejects.toThrow('offline');
    await expect(
      breaker.execute(() => Promise.reject(new Error('offline'))),
    ).rejects.toThrow('offline');

    expect(breaker.snapshot().state).toBe('open');
    await expect(breaker.execute(() => 'blocked')).rejects.toBeInstanceOf(
      CircuitBreakerOpenError,
    );
  });

  it('moves to half-open and closes after successful probes', async () => {
    jest.spyOn(Date, 'now').mockReturnValueOnce(0).mockReturnValue(100);
    const breaker = new CircuitBreaker('risk', {
      failureThreshold: 1,
      successThreshold: 2,
      resetTimeoutMs: 10,
    });

    await expect(
      breaker.execute(() => Promise.reject(new Error('down'))),
    ).rejects.toThrow();
    await expect(breaker.execute(() => 'probe-1')).resolves.toBe('probe-1');
    await expect(breaker.execute(() => 'probe-2')).resolves.toBe('probe-2');

    expect(breaker.snapshot().state).toBe('closed');
    jest.restoreAllMocks();
  });

  it('can be forced open and reset', () => {
    const breaker = new CircuitBreaker('payments');
    breaker.forceOpen();
    expect(breaker.snapshot().state).toBe('open');
    breaker.reset();
    expect(breaker.snapshot()).toMatchObject({
      state: 'closed',
      failureCount: 0,
      successCount: 0,
    });
  });
});
