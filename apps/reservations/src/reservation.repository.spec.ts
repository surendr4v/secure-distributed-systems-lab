import { ReservationRepository } from './reservation.repository';
import { Reservation } from './reservation.types';

describe('ReservationRepository', () => {
  const record: Reservation = {
    id: 'reservation-1',
    guestId: 'guest-1',
    roomId: 'room-1',
    checkIn: '2026-12-10T15:00:00.000Z',
    checkOut: '2026-12-12T11:00:00.000Z',
    amount: 250,
    currency: 'USD',
    status: 'pending',
    version: 1,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };

  it('saves, retrieves, lists, and deletes records', () => {
    const repository = new ReservationRepository();

    repository.save(record);

    expect(repository.findById(record.id)).toBe(record);
    expect(repository.findAll()).toEqual([record]);
    expect(repository.findAll(record.roomId)).toEqual([record]);
    expect(repository.findAll('other-room')).toEqual([]);
    expect(repository.delete(record.id)).toBe(true);
    expect(repository.findById(record.id)).toBeUndefined();
  });
});
