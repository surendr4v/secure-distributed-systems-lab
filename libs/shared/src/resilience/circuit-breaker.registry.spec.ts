import { CircuitBreakerRegistry } from './circuit-breaker.registry';

describe('CircuitBreakerRegistry', () => {
  it('returns the same breaker for a name', () => {
    const registry = new CircuitBreakerRegistry();
    const first = registry.get('broker', { failureThreshold: 3 });
    const second = registry.get('broker');

    expect(second).toBe(first);
  });

  it('lists snapshots and resets named breakers', () => {
    const registry = new CircuitBreakerRegistry();
    const breaker = registry.get('audit');
    breaker.forceOpen();

    expect(registry.snapshots()).toEqual([
      expect.objectContaining({ name: 'audit', state: 'open' }),
    ]);
    expect(registry.reset('audit')).toBe(true);
    expect(registry.find('audit')?.snapshot().state).toBe('closed');
    expect(registry.reset('missing')).toBe(false);
  });
});
