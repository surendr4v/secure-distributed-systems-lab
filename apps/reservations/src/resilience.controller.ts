import { Controller, Get, Param, Patch } from '@nestjs/common';
import { CircuitBreakerRegistry } from '../../../libs/shared/src/resilience/circuit-breaker.registry';

@Controller('resilience')
export class ReservationResilienceController {
  constructor(private readonly registry: CircuitBreakerRegistry) {}

  @Get('circuit-breakers')
  list() {
    return this.registry.snapshots();
  }

  @Get('circuit-breakers/:name')
  find(@Param('name') name: string) {
    const breaker = this.registry.find(name);
    return breaker?.snapshot() ?? null;
  }

  @Patch('circuit-breakers/:name/reset')
  reset(@Param('name') name: string) {
    const reset = this.registry.reset(name);
    return { name, reset };
  }
}
