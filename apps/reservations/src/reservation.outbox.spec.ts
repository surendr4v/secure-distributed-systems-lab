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
    expect(outbox.list()).toEqual([created]);
  });

  it('returns a copy of the event list', () => {
    const outbox = new ReservationOutbox();
    const events = outbox.list();
    events.push({
      eventType: 'RESERVATION_CANCELLED',
      reservationId: 'reservation-1',
      actor: 'system',
      status: 'cancelled',
      createdAt: new Date().toISOString(),
    });

    expect(outbox.list()).toHaveLength(0);
  });
});
