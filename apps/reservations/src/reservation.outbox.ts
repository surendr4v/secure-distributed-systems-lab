import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { v4 as uuid } from 'uuid';
import { RESERVATION_OUTBOX_STATUS } from './reservation.constants';
import {
  ReservationOutboxEvent,
  ReservationOutboxStats,
} from './reservation.types';

export type ReservationOutboxInput = Omit<
  ReservationOutboxEvent,
  | 'id'
  | 'createdAt'
  | 'previousHash'
  | 'integrityHash'
  | 'outboxStatus'
  | 'attempts'
  | 'nextAttemptAt'
  | 'sentAt'
  | 'lastError'
>;

const GENESIS_HASH = '0'.repeat(64);

export function reservationEventHash(event: ReservationOutboxEvent): string {
  const immutablePayload = {
    id: event.id,
    eventType: event.eventType,
    reservationId: event.reservationId,
    actor: event.actor,
    status: event.status,
    createdAt: event.createdAt,
    previousHash: event.previousHash,
  };
  return createHash('sha256')
    .update(JSON.stringify(immutablePayload))
    .digest('hex');
}

@Injectable()
export class ReservationOutbox {
  private readonly events = new Map<string, ReservationOutboxEvent>();
  private lastEventHash = GENESIS_HASH;

  constructor(private readonly maxAttempts = 5) {}

  enqueue(event: ReservationOutboxInput): ReservationOutboxEvent {
    const now = new Date().toISOString();
    const complete: ReservationOutboxEvent = {
      ...event,
      id: uuid(),
      createdAt: now,
      previousHash: this.lastEventHash,
      integrityHash: '',
      outboxStatus: RESERVATION_OUTBOX_STATUS.pending,
      attempts: 0,
      nextAttemptAt: now,
    };
    complete.integrityHash = reservationEventHash(complete);
    this.lastEventHash = complete.integrityHash;
    this.events.set(complete.id, complete);
    return this.copy(complete);
  }

  list(): ReservationOutboxEvent[] {
    return [...this.events.values()].map((event) => this.copy(event));
  }

  listPending(): ReservationOutboxEvent[] {
    return this.list().filter((event) => event.outboxStatus === 'pending');
  }

  listDue(now = Date.now()): ReservationOutboxEvent[] {
    return this.listPending().filter(
      (event) => new Date(event.nextAttemptAt).getTime() <= now,
    );
  }

  verifyEvent(event: ReservationOutboxEvent): boolean {
    return event.integrityHash === reservationEventHash(event);
  }

  verifyChain(): boolean {
    let previousHash = GENESIS_HASH;
    for (const event of this.events.values()) {
      if (event.previousHash !== previousHash || !this.verifyEvent(event)) {
        return false;
      }
      previousHash = event.integrityHash;
    }
    return previousHash === this.lastEventHash;
  }

  find(id: string): ReservationOutboxEvent | undefined {
    const event = this.events.get(id);
    return event ? this.copy(event) : undefined;
  }

  markSent(id: string): boolean {
    const event = this.events.get(id);
    if (!event || event.outboxStatus === 'sent') return false;
    event.outboxStatus = 'sent';
    event.sentAt = new Date().toISOString();
    event.lastError = undefined;
    return true;
  }

  markFailed(id: string, error: string): boolean {
    const event = this.events.get(id);
    if (!event || event.outboxStatus === 'sent') return false;

    event.attempts += 1;
    event.lastError = error.trim() || 'Delivery failed';
    if (event.attempts >= this.maxAttempts) {
      event.outboxStatus = 'dead_letter';
      event.nextAttemptAt = new Date().toISOString();
    } else {
      event.outboxStatus = 'pending';
      const delayMs = 100 * 2 ** (event.attempts - 1);
      event.nextAttemptAt = new Date(Date.now() + delayMs).toISOString();
    }
    return true;
  }

  retry(id: string): boolean {
    const event = this.events.get(id);
    if (!event) return false;
    event.outboxStatus = 'pending';
    event.attempts = 0;
    event.nextAttemptAt = new Date().toISOString();
    event.sentAt = undefined;
    event.lastError = undefined;
    return true;
  }

  getStats(): ReservationOutboxStats {
    const events = [...this.events.values()];
    return {
      count: events.length,
      pending: events.filter((event) => event.outboxStatus === 'pending')
        .length,
      sent: events.filter((event) => event.outboxStatus === 'sent').length,
      deadLetter: events.filter((event) => event.outboxStatus === 'dead_letter')
        .length,
    };
  }

  private copy(event: ReservationOutboxEvent): ReservationOutboxEvent {
    return { ...event };
  }
}
