import { Module } from '@nestjs/common';
import { ObservabilityModule } from '../../../libs/shared/src/observability/observability.module';
import { ResilienceModule } from '../../../libs/shared/src/resilience/resilience.module';
import { ObservabilityController } from './observability.controller';
import { ReservationOutboxController } from './outbox.controller';
import { ReservationController } from './reservation.controller';
import { ReservationOutbox } from './reservation.outbox';
import { ReservationRepository } from './reservation.repository';
import { ReservationService } from './reservation.service';
import { ReservationEventBroker } from './reservation.event-broker';
import { ReservationEventPublisher } from './reservation.event-publisher';
import { ReservationResilienceController } from './resilience.controller';
import { SystemController } from './system.controller';

@Module({
  imports: [ResilienceModule, ObservabilityModule],
  controllers: [
    ReservationController,
    ReservationOutboxController,
    ReservationResilienceController,
    ObservabilityController,
    SystemController,
  ],
  providers: [
    ReservationService,
    ReservationRepository,
    ReservationOutbox,
    ReservationEventBroker,
    ReservationEventPublisher,
  ],
  exports: [ReservationService],
})
export class ReservationModule {}
