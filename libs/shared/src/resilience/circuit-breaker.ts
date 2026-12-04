import { CircuitBreakerOpenError } from './circuit-breaker.errors';
import {
  CircuitBreakerOptions,
  CircuitBreakerSnapshot,
  CircuitBreakerState,
} from './circuit-breaker.types';

export class CircuitBreaker {
  private state: CircuitBreakerState = 'closed';
  private failureCount = 0;
  private successCount = 0;
  private openedAt?: number;
  private readonly failureThreshold: number;
  private readonly successThreshold: number;
  private readonly resetTimeoutMs: number;

  constructor(
    public readonly name: string,
    options: CircuitBreakerOptions = {},
  ) {
    this.failureThreshold = options.failureThreshold ?? 5;
    this.successThreshold = options.successThreshold ?? 2;
    this.resetTimeoutMs = options.resetTimeoutMs ?? 30_000;
  }

  async execute<T>(operation: () => T | Promise<T>): Promise<T> {
    this.promoteHalfOpenIfReady();
    if (this.state === 'open') {
      throw new CircuitBreakerOpenError(this.name);
    }

    try {
      const result = await operation();
      this.recordSuccess();
      return result;
    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  snapshot(): CircuitBreakerSnapshot {
    return {
      name: this.name,
      state: this.state,
      failureCount: this.failureCount,
      successCount: this.successCount,
      openedAt:
        this.openedAt === undefined
          ? undefined
          : new Date(this.openedAt).toISOString(),
    };
  }

  forceOpen(): void {
    this.state = 'open';
    this.openedAt = Date.now();
  }

  reset(): void {
    this.state = 'closed';
    this.failureCount = 0;
    this.successCount = 0;
    this.openedAt = undefined;
  }

  private promoteHalfOpenIfReady(): void {
    if (
      this.state === 'open' &&
      this.openedAt !== undefined &&
      Date.now() - this.openedAt >= this.resetTimeoutMs
    ) {
      this.state = 'half_open';
      this.successCount = 0;
    }
  }

  private recordSuccess(): void {
    if (this.state === 'half_open') {
      this.successCount += 1;
      if (this.successCount >= this.successThreshold) this.reset();
      return;
    }
    this.failureCount = 0;
  }

  private recordFailure(): void {
    this.failureCount += 1;
    if (
      this.state === 'half_open' ||
      this.failureCount >= this.failureThreshold
    ) {
      this.state = 'open';
      this.openedAt = Date.now();
      this.successCount = 0;
    }
  }
}
