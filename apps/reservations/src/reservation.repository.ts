import { Injectable } from '@nestjs/common';
import { Reservation } from './reservation.types';

@Injectable()
export class ReservationRepository {
  private readonly records = new Map<string, Reservation>();

  save(record: Reservation): Reservation {
    this.records.set(record.id, record);
    return record;
  }

  findById(id: string): Reservation | undefined {
    return this.records.get(id);
  }

  findAll(roomId?: string): Reservation[] {
    return [...this.records.values()].filter(
      (record) => !roomId || record.roomId === roomId,
    );
  }

  delete(id: string): boolean {
    return this.records.delete(id);
  }
}
