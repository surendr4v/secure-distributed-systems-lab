import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ReservationEventBroker } from './reservation.event-broker';
import { ReservationOutbox } from './reservation.outbox';

const PUBLISH_INTERVAL_MS = 1000;

export interface ReservationEventDrainResult {
  attempted: number;
  sent: number;
  failed: number;
  integrityValid: boolean;
}

@Injectable()
export class ReservationEventPublisher
  implements OnModuleInit, OnModuleDestroy
{
  private timer?: NodeJS.Timeout;
  private draining = false;

  constructor(
    private readonly outbox: ReservationOutbox,
    private readonly broker: ReservationEventBroker,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => void this.drain(), PUBLISH_INTERVAL_MS);
    this.timer.unref();
    void this.drain();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async drain(): Promise<ReservationEventDrainResult> {
    if (this.draining) {
      return {
        attempted: 0,
        sent: 0,
        failed: 0,
        integrityValid: this.outbox.verifyChain(),
      };
    }
    this.draining = true;
    const result: ReservationEventDrainResult = {
      attempted: 0,
      sent: 0,
      failed: 0,
      integrityValid: this.outbox.verifyChain(),
    };

    try {
      if (!result.integrityValid) return result;

      for (const event of this.outbox.listDue()) {
        result.attempted += 1;
        try {
          await this.broker.publish(event);
          if (this.outbox.markSent(event.id)) result.sent += 1;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Delivery failed';
          if (this.outbox.markFailed(event.id, message)) result.failed += 1;
        }
      }
      return result;
    } finally {
      this.draining = false;
    }
  }

  getIntegrityStatus() {
    return {
      chainValid: this.outbox.verifyChain(),
      broker: this.broker.getStats(),
    };
  }
}
