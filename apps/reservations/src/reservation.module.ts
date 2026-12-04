import { Module } from '@nestjs/common';
import { ResilienceModule } from '../../../libs/shared/src/resilience/resilience.module';
import { ReservationController } from './reservation.controller';
import { ReservationOutbox } from './reservation.outbox';
import { ReservationRepository } from './reservation.repository';
import { ReservationService } from './reservation.service';
import { ReservationResilienceController } from './resilience.controller';
import { SystemController } from './system.controller';

@Module({
  imports: [ResilienceModule],
  controllers: [
    ReservationController,
    ReservationResilienceController,
    SystemController,
  ],
  providers: [ReservationService, ReservationRepository, ReservationOutbox],
  exports: [ReservationService],
})
export class ReservationModule {}
