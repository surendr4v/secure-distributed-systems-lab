import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
} from '@nestjs/common';
import { Roles } from '../../transactions/src/security/roles.decorator';
import { RESERVATION_ROLES } from './reservation.constants';
import { ReservationOutbox } from './reservation.outbox';
import { ReservationEventPublisher } from './reservation.event-publisher';

@Controller('outbox')
export class ReservationOutboxController {
  constructor(
    private readonly outbox: ReservationOutbox,
    private readonly publisher: ReservationEventPublisher,
  ) {}

  @Get('events')
  @Roles(RESERVATION_ROLES.outboxRead)
  list() {
    return this.outbox.list();
  }

  @Get('stats')
  @Roles(RESERVATION_ROLES.outboxRead)
  stats() {
    return this.outbox.getStats();
  }

  @Get('integrity')
  @Roles(RESERVATION_ROLES.outboxRead)
  integrity() {
    return this.publisher.getIntegrityStatus();
  }

  @Get('events/:id')
  @Roles(RESERVATION_ROLES.outboxRead)
  find(@Param('id') id: string) {
    const event = this.outbox.find(id);
    if (!event) throw new NotFoundException(`Outbox event ${id} not found`);
    return event;
  }

  @Patch('events/:id/retry')
  @Roles(RESERVATION_ROLES.outboxManage)
  retry(@Param('id') id: string) {
    const retried = this.outbox.retry(id);
    if (!retried) throw new NotFoundException(`Outbox event ${id} not found`);
    return { id, retried };
  }
}
