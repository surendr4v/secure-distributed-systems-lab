import { ConflictException, NotFoundException } from '@nestjs/common';
import { CreateReservationDto } from './reservation.dto';
import { ReservationOutbox } from './reservation.outbox';
import { ReservationRepository } from './reservation.repository';
import { ReservationService } from './reservation.service';

describe('ReservationService', () => {
  const dto: CreateReservationDto = {
    guestId: '00000000-0000-4000-8000-000000000001',
    roomId: '00000000-0000-4000-8000-000000000010',
    checkIn: '2026-12-10T15:00:00.000Z',
    checkOut: '2026-12-12T11:00:00.000Z',
    amount: 250,
    currency: 'USD',
  };

  let service: ReservationService;
  let outbox: ReservationOutbox;

  beforeEach(() => {
    outbox = new ReservationOutbox();
    service = new ReservationService(new ReservationRepository(), outbox);
  });

  it('creates a pending reservation and emits an outbox event', () => {
    const record = service.create(dto, 'booking-1', 'guest-1');

    expect(record.status).toBe('pending');
    expect(record.createdBy).toBe('guest-1');
    expect(outbox.list()).toHaveLength(1);
  });

  it('replays an identical idempotent request', () => {
    const first = service.create(dto, 'booking-replay', 'guest-1');
    const replay = service.create(dto, 'booking-replay', 'guest-2');

    expect(replay.id).toBe(first.id);
  });

  it('rejects idempotency reuse with different data', () => {
    service.create(dto, 'booking-conflict');

    expect(() =>
      service.create({ ...dto, amount: 300 }, 'booking-conflict'),
    ).toThrow(ConflictException);
  });

  it('rejects overlapping room stays', () => {
    service.create(dto);

    expect(() =>
      service.create({
        ...dto,
        guestId: '00000000-0000-4000-8000-000000000002',
        checkIn: '2026-12-11T15:00:00.000Z',
        checkOut: '2026-12-13T11:00:00.000Z',
      }),
    ).toThrow(ConflictException);
  });

  it('allows a stay after a cancelled reservation', () => {
    const first = service.create(dto);
    service.cancel(first.id);

    expect(() =>
      service.create({
        ...dto,
        guestId: '00000000-0000-4000-8000-000000000002',
      }),
    ).not.toThrow();
  });

  it('confirms and cancels reservations with version updates', () => {
    const record = service.create(dto);
    const confirmed = service.confirm(
      record.id,
      { expectedVersion: 1 },
      'manager-1',
    );

    expect(confirmed.status).toBe('confirmed');
    expect(confirmed.version).toBe(2);

    const cancelled = service.cancel(
      confirmed.id,
      { expectedVersion: 2 },
      'manager-1',
    );
    expect(cancelled.status).toBe('cancelled');
  });

  it('rejects stale transitions and repeated cancellation', () => {
    const record = service.create(dto);

    expect(() => service.confirm(record.id, { expectedVersion: 99 })).toThrow(
      ConflictException,
    );
    service.cancel(record.id);
    expect(() => service.cancel(record.id)).toThrow(ConflictException);
  });

  it('validates date order and unknown records', () => {
    expect(() => service.create({ ...dto, checkOut: dto.checkIn })).toThrow();
    expect(() => service.find('missing')).toThrow(NotFoundException);
  });

  it('filters reservations by room', () => {
    service.create(dto);
    expect(service.findAll(dto.roomId)).toHaveLength(1);
    expect(
      service.findAll('00000000-0000-4000-8000-000000000099'),
    ).toHaveLength(0);
  });
});
