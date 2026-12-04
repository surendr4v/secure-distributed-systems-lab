import { Module } from '@nestjs/common';
import { CircuitBreakerRegistry } from './circuit-breaker.registry';

@Module({
  providers: [CircuitBreakerRegistry],
  exports: [CircuitBreakerRegistry],
})
export class ResilienceModule {}
