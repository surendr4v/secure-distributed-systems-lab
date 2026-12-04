export class CircuitBreakerOpenError extends Error {
  constructor(public readonly breakerName: string) {
    super(`Circuit breaker '${breakerName}' is open`);
    this.name = 'CircuitBreakerOpenError';
  }
}
