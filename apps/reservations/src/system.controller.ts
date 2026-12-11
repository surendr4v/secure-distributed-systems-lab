import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from '../../transactions/src/security/public.decorator';
import { ReservationOutbox } from './reservation.outbox';

@Controller()
export class SystemController {
  constructor(private readonly outbox: ReservationOutbox) {}

  @Public()
  @Get('health')
  health() {
    return {
      service: 'reservation-service',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('ready')
  ready() {
    const stats = this.outbox.getStats();
    if (stats.deadLetter > 0) {
      throw new ServiceUnavailableException({
        service: 'reservation-service',
        status: 'not_ready',
        outbox: stats,
      });
    }
    return {
      service: 'reservation-service',
      status: 'ready',
      outbox: stats,
      timestamp: new Date().toISOString(),
    };
  }
}
