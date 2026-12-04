import { CircuitBreakerRegistry } from '../../../libs/shared/src/resilience/circuit-breaker.registry';
import { ReservationResilienceController } from './resilience.controller';

describe('ReservationResilienceController', () => {
  it('lists, finds, and resets circuit breakers', () => {
    const registry = new CircuitBreakerRegistry();
    const controller = new ReservationResilienceController(registry);
    registry.get('ledger').forceOpen();

    expect(controller.list()).toEqual([
      expect.objectContaining({ name: 'ledger', state: 'open' }),
    ]);
    expect(controller.find('ledger')).toEqual(
      expect.objectContaining({ name: 'ledger', state: 'open' }),
    );
    expect(controller.reset('ledger')).toEqual({ name: 'ledger', reset: true });
    expect(controller.find('missing')).toBeNull();
  });
});
