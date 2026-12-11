import { NotFoundException } from '@nestjs/common';
import { ReservationOutboxController } from './outbox.controller';
import { ReservationOutbox } from './reservation.outbox';

describe('ReservationOutboxController', () => {
  it('lists events and returns outbox statistics', () => {
    const outbox = new ReservationOutbox();
    const controller = new ReservationOutboxController(outbox);
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CREATED',
      reservationId: 'reservation-1',
      actor: 'system',
      status: 'pending',
    });

    expect(controller.list()).toEqual([event]);
    expect(controller.stats()).toEqual({
      count: 1,
      pending: 1,
      sent: 0,
      deadLetter: 0,
    });
  });

  it('retries an event and rejects unknown IDs', () => {
    const outbox = new ReservationOutbox();
    const controller = new ReservationOutboxController(outbox);
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CANCELLED',
      reservationId: 'reservation-1',
      actor: 'system',
      status: 'cancelled',
    });
    outbox.markFailed(event.id, 'broker unavailable');

    expect(controller.retry(event.id)).toEqual({ id: event.id, retried: true });
    expect(outbox.find(event.id)?.attempts).toBe(0);
    expect(() => controller.find('missing')).toThrow(NotFoundException);
  });
});
