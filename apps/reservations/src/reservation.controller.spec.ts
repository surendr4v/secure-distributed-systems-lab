import { ReservationController } from './reservation.controller';
import { CreateReservationDto } from './reservation.dto';
import { ReservationOutbox } from './reservation.outbox';
import { ReservationRepository } from './reservation.repository';
import { ReservationService } from './reservation.service';

describe('ReservationController', () => {
  const dto: CreateReservationDto = {
    guestId: '00000000-0000-4000-8000-000000000001',
    roomId: '00000000-0000-4000-8000-000000000010',
    checkIn: '2026-12-10T15:00:00.000Z',
    checkOut: '2026-12-12T11:00:00.000Z',
    amount: 250,
    currency: 'USD',
  };

  let controller: ReservationController;

  beforeEach(() => {
    const service = new ReservationService(
      new ReservationRepository(),
      new ReservationOutbox(),
    );
    controller = new ReservationController(service);
  });

  it('creates and retrieves a reservation', () => {
    const created = controller.create(dto, 'booking-1', {
      user: { sub: 'guest-1' },
    });

    expect(controller.find(created.id).id).toBe(created.id);
  });

  it('lists reservations and filters by room', () => {
    controller.create(dto, undefined, {});

    expect(controller.findAll(dto.roomId)).toHaveLength(1);
  });

  it('uses principal actors for confirmation and cancellation', () => {
    const created = controller.create(dto, undefined, {});
    const confirmed = controller.confirm(
      created.id,
      {},
      {
        servicePrincipal: { service: 'reservation-engine' },
      },
    );

    expect(confirmed.status).toBe('confirmed');
    expect(controller.cancel(confirmed.id, {}, {}).status).toBe('cancelled');
  });

  it('reports health status', () => {
    expect(controller.health().status).toBe('ok');
  });
});
