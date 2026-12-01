export class ReservationOverlapError extends Error {
  constructor() {
    super('The room is already reserved for the requested dates');
    this.name = 'ReservationOverlapError';
  }
}

export class ReservationStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ReservationStateError';
  }
}
