import { Injectable } from '@nestjs/common';
import { CircuitBreaker } from './circuit-breaker';
import {
  CircuitBreakerOptions,
  CircuitBreakerSnapshot,
} from './circuit-breaker.types';

@Injectable()
export class CircuitBreakerRegistry {
  private readonly breakers = new Map<string, CircuitBreaker>();

  get(name: string, options?: CircuitBreakerOptions): CircuitBreaker {
    const existing = this.breakers.get(name);
    if (existing) return existing;

    const breaker = new CircuitBreaker(name, options);
    this.breakers.set(name, breaker);
    return breaker;
  }

  find(name: string): CircuitBreaker | undefined {
    return this.breakers.get(name);
  }

  snapshots(): CircuitBreakerSnapshot[] {
    return [...this.breakers.values()].map((breaker) => breaker.snapshot());
  }

  reset(name: string): boolean {
    const breaker = this.find(name);
    if (!breaker) return false;
    breaker.reset();
    return true;
  }
}
