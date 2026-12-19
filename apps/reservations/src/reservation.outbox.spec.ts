import { ReservationOutbox } from './reservation.outbox';

describe('ReservationOutbox', () => {
  it('records immutable event history in insertion order', () => {
    const outbox = new ReservationOutbox();
    const created = outbox.enqueue({
      eventType: 'RESERVATION_CREATED',
      reservationId: 'reservation-1',
      actor: 'guest-1',
      status: 'pending',
    });

    expect(created.createdAt).toBeTruthy();
    expect(created.id).toBeTruthy();
    expect(outbox.list()).toEqual([created]);
  });

  it('returns a copy of the event list', () => {
    const outbox = new ReservationOutbox();
    const events = outbox.list();
    events.push({
      id: 'fake',
      eventType: 'RESERVATION_CANCELLED',
      reservationId: 'reservation-1',
      actor: 'system',
      status: 'cancelled',
      createdAt: new Date().toISOString(),
      previousHash: '0'.repeat(64),
      integrityHash: '0'.repeat(64),
      outboxStatus: 'pending',
      attempts: 0,
      nextAttemptAt: new Date().toISOString(),
    });

    expect(outbox.list()).toHaveLength(0);
  });

  it('tracks sent events and outbox statistics', () => {
    const outbox = new ReservationOutbox();
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CREATED',
      reservationId: 'reservation-1',
      actor: 'guest-1',
      status: 'pending',
    });

    expect(outbox.markSent(event.id)).toBe(true);
    expect(outbox.find(event.id)?.outboxStatus).toBe('sent');
    expect(outbox.getStats()).toEqual({
      count: 1,
      pending: 0,
      sent: 1,
      deadLetter: 0,
    });
  });

  it('moves events to dead letter after max attempts', () => {
    const outbox = new ReservationOutbox(2);
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CONFIRMED',
      reservationId: 'reservation-1',
      actor: 'operator',
      status: 'confirmed',
    });

    outbox.markFailed(event.id, 'first failure');
    expect(outbox.find(event.id)?.outboxStatus).toBe('pending');
    outbox.markFailed(event.id, 'second failure');

    const dead = outbox.find(event.id);
    expect(dead?.outboxStatus).toBe('dead_letter');
    expect(dead?.attempts).toBe(2);
    expect(dead?.lastError).toBe('second failure');
    expect(outbox.getStats().deadLetter).toBe(1);
  });

  it('retries dead-letter events from the beginning', () => {
    const outbox = new ReservationOutbox(1);
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CANCELLED',
      reservationId: 'reservation-1',
      actor: 'system',
      status: 'cancelled',
    });
    outbox.markFailed(event.id, 'broker unavailable');

    expect(outbox.retry(event.id)).toBe(true);
    expect(outbox.find(event.id)).toMatchObject({
      outboxStatus: 'pending',
      attempts: 0,
      lastError: undefined,
    });
  });

  it('hash-chains events and detects an invalid sequence', () => {
    const outbox = new ReservationOutbox();
    const first = outbox.enqueue({
      eventType: 'RESERVATION_CREATED',
      reservationId: 'reservation-1',
      actor: 'system',
      status: 'pending',
    });
    const second = outbox.enqueue({
      eventType: 'RESERVATION_CONFIRMED',
      reservationId: 'reservation-1',
      actor: 'operator',
      status: 'confirmed',
    });

    expect(second.previousHash).toBe(first.integrityHash);
    expect(outbox.verifyChain()).toBe(true);
    expect(outbox.verifyEvent({ ...first, status: 'cancelled' })).toBe(false);
  });
});
