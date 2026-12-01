import { Injectable } from '@nestjs/common';

export interface ReservationOutboxEvent {
  eventType: string;
  reservationId: string;
  actor: string;
  status: string;
  createdAt: string;
}

@Injectable()
export class ReservationOutbox {
  private readonly events: ReservationOutboxEvent[] = [];

  enqueue(
    event: Omit<ReservationOutboxEvent, 'createdAt'>,
  ): ReservationOutboxEvent {
    const complete = { ...event, createdAt: new Date().toISOString() };
    this.events.push(complete);
    return complete;
  }

  list(): ReservationOutboxEvent[] {
    return [...this.events];
  }
}
