import { Injectable } from '@nestjs/common';
import { ReservationOutboxEvent } from './reservation.types';
import { reservationEventHash } from './reservation.outbox';

export type ReservationEventHandler = (
  event: ReservationOutboxEvent,
) => void | Promise<void>;

export interface ReservationEventBrokerStats {
  accepted: number;
  subscribers: number;
}

@Injectable()
export class ReservationEventBroker {
  private readonly handlers = new Set<ReservationEventHandler>();
  private readonly messages = new Map<string, ReservationOutboxEvent>();
  private readonly acceptedEventIds = new Set<string>();
  private readonly inFlight = new Map<string, Promise<boolean>>();
  private readonly deliveredHandlers = new Map<
    string,
    Set<ReservationEventHandler>
  >();

  subscribe(handler: ReservationEventHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  async publish(event: ReservationOutboxEvent): Promise<boolean> {
    if (event.integrityHash !== reservationEventHash(event)) {
      throw new Error(`Integrity check failed for event ${event.id}`);
    }
    if (this.acceptedEventIds.has(event.id)) return false;
    this.messages.set(event.id, { ...event });

    const active = this.inFlight.get(event.id);
    if (active) return active;

    const delivery = this.deliver(event);
    this.inFlight.set(event.id, delivery);
    try {
      return await delivery;
    } finally {
      this.inFlight.delete(event.id);
    }
  }

  getStats(): ReservationEventBrokerStats {
    return {
      accepted: this.acceptedEventIds.size,
      subscribers: this.handlers.size,
    };
  }

  private async deliver(event: ReservationOutboxEvent): Promise<boolean> {
    let completed = this.deliveredHandlers.get(event.id);
    if (!completed) {
      completed = new Set<ReservationEventHandler>();
      this.deliveredHandlers.set(event.id, completed);
    }
    for (const handler of this.handlers) {
      if (completed.has(handler)) continue;
      await handler({ ...event });
      completed.add(handler);
    }
    this.acceptedEventIds.add(event.id);
    this.deliveredHandlers.delete(event.id);
    return true;
  }
}
