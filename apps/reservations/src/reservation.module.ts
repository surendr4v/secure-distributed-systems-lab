import { Module } from '@nestjs/common';
import { ReservationController } from './reservation.controller';
import { ReservationOutbox } from './reservation.outbox';
import { ReservationRepository } from './reservation.repository';
import { ReservationService } from './reservation.service';
import { SystemController } from './system.controller';

@Module({
  controllers: [ReservationController, SystemController],
  providers: [ReservationService, ReservationRepository, ReservationOutbox],
  exports: [ReservationService],
})
export class ReservationModule {}
