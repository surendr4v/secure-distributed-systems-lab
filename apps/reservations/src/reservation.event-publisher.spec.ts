import { ReservationEventBroker } from './reservation.event-broker';
import { ReservationEventPublisher } from './reservation.event-publisher';
import { ReservationOutbox } from './reservation.outbox';

describe('ReservationEventPublisher', () => {
  it('publishes verified events and invokes subscribers once', async () => {
    const outbox = new ReservationOutbox();
    const broker = new ReservationEventBroker();
    const publisher = new ReservationEventPublisher(outbox, broker);
    const handler = jest.fn();
    broker.subscribe(handler);
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CREATED',
      reservationId: 'reservation-1',
      actor: 'system',
      status: 'pending',
    });

    await expect(publisher.drain()).resolves.toMatchObject({
      attempted: 1,
      sent: 1,
      failed: 0,
      integrityValid: true,
    });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(outbox.find(event.id)?.outboxStatus).toBe('sent');
    expect(broker.getStats().accepted).toBe(1);
    await expect(broker.publish(event)).resolves.toBe(false);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('retries failed handlers and does not acknowledge the event', async () => {
    const outbox = new ReservationOutbox();
    const broker = new ReservationEventBroker();
    const publisher = new ReservationEventPublisher(outbox, broker);
    broker.subscribe(() => {
      throw new Error('consumer unavailable');
    });
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CONFIRMED',
      reservationId: 'reservation-2',
      actor: 'operator',
      status: 'confirmed',
    });

    await expect(publisher.drain()).resolves.toMatchObject({
      failed: 1,
      sent: 0,
    });
    expect(outbox.find(event.id)).toMatchObject({
      outboxStatus: 'pending',
      attempts: 1,
      lastError: 'consumer unavailable',
    });
  });

  it('does not repeat consumers that acknowledged before a later failure', async () => {
    const outbox = new ReservationOutbox();
    const broker = new ReservationEventBroker();
    const publisher = new ReservationEventPublisher(outbox, broker);
    const firstConsumer = jest.fn();
    let shouldFail = true;
    broker.subscribe(firstConsumer);
    broker.subscribe(() => {
      if (shouldFail) throw new Error('temporary failure');
    });
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CREATED',
      reservationId: 'reservation-4',
      actor: 'system',
      status: 'pending',
    });

    await publisher.drain();
    shouldFail = false;
    await new Promise((resolve) => setTimeout(resolve, 110));
    await publisher.drain();

    expect(firstConsumer).toHaveBeenCalledTimes(1);
    expect(outbox.find(event.id)?.outboxStatus).toBe('sent');
  });

  it('rejects tampered payloads and exposes broker integrity status', async () => {
    const outbox = new ReservationOutbox();
    const broker = new ReservationEventBroker();
    const publisher = new ReservationEventPublisher(outbox, broker);
    const event = outbox.enqueue({
      eventType: 'RESERVATION_CANCELLED',
      reservationId: 'reservation-3',
      actor: 'system',
      status: 'cancelled',
    });
    const tampered = { ...event, status: 'confirmed' };

    await expect(broker.publish(tampered)).rejects.toThrow(
      'Integrity check failed',
    );
    expect(publisher.getIntegrityStatus()).toEqual({
      chainValid: true,
      broker: { accepted: 0, subscribers: 0 },
    });
  });
});
