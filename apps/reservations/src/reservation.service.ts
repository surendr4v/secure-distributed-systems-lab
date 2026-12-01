import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { v4 as uuid } from 'uuid';
import { RESERVATION_EVENT_TYPES } from './reservation.constants';
import {
  CreateReservationDto,
  TransitionReservationDto,
} from './reservation.dto';
import {
  ReservationOverlapError,
  ReservationStateError,
} from './reservation.errors';
import { ReservationOutbox } from './reservation.outbox';
import { ReservationRepository } from './reservation.repository';
import { Reservation } from './reservation.types';

interface IdempotencyEntry {
  reservationId: string;
  payloadHash: string;
}

@Injectable()
export class ReservationService {
  private readonly idempotencyIndex = new Map<string, IdempotencyEntry>();

  constructor(
    private readonly repository: ReservationRepository,
    private readonly outbox: ReservationOutbox,
  ) {}

  create(
    dto: CreateReservationDto,
    idempotencyKey?: string,
    createdBy?: string,
  ): Reservation {
    this.validateDates(dto.checkIn, dto.checkOut);

    const normalizedKey = this.normalizeIdempotencyKey(idempotencyKey);
    if (normalizedKey) {
      const existing = this.findByIdempotencyKey(normalizedKey);
      const hash = this.hashPayload(dto);
      const entry = this.idempotencyIndex.get(normalizedKey);
      if (existing) {
        if (entry?.payloadHash !== hash) {
          throw new ConflictException(
            'Idempotency key was used with different reservation data',
          );
        }
        return existing;
      }
    }

    if (this.hasOverlap(dto.roomId, dto.checkIn, dto.checkOut)) {
      throw new ConflictException(new ReservationOverlapError().message);
    }

    const now = new Date().toISOString();
    const reservation: Reservation = {
      id: uuid(),
      guestId: dto.guestId,
      roomId: dto.roomId,
      checkIn: dto.checkIn,
      checkOut: dto.checkOut,
      amount: dto.amount,
      currency: dto.currency,
      status: 'pending',
      version: 1,
      createdAt: now,
      updatedAt: now,
      idempotencyKey: normalizedKey,
      createdBy: createdBy?.trim() || undefined,
    };

    this.repository.save(reservation);
    if (normalizedKey) {
      this.idempotencyIndex.set(normalizedKey, {
        reservationId: reservation.id,
        payloadHash: this.hashPayload(dto),
      });
    }

    this.outbox.enqueue({
      eventType: RESERVATION_EVENT_TYPES.created,
      reservationId: reservation.id,
      actor: createdBy || 'system',
      status: reservation.status,
    });

    return reservation;
  }

  find(id: string): Reservation {
    const reservation = this.repository.findById(id);
    if (!reservation) {
      throw new NotFoundException(`Reservation ${id} not found`);
    }
    return reservation;
  }

  findAll(roomId?: string): Reservation[] {
    return this.repository.findAll(roomId);
  }

  confirm(
    id: string,
    dto: TransitionReservationDto = {},
    actor = 'system',
  ): Reservation {
    const reservation = this.find(id);
    this.assertVersion(reservation, dto.expectedVersion);

    if (reservation.status !== 'pending') {
      throw new ConflictException(
        new ReservationStateError('Only pending reservations can be confirmed')
          .message,
      );
    }

    return this.transition(
      reservation,
      'confirmed',
      actor,
      RESERVATION_EVENT_TYPES.confirmed,
    );
  }

  cancel(
    id: string,
    dto: TransitionReservationDto = {},
    actor = 'system',
  ): Reservation {
    const reservation = this.find(id);
    this.assertVersion(reservation, dto.expectedVersion);

    if (reservation.status === 'cancelled') {
      throw new ConflictException(
        new ReservationStateError('Reservation is already cancelled').message,
      );
    }

    return this.transition(
      reservation,
      'cancelled',
      actor,
      RESERVATION_EVENT_TYPES.cancelled,
    );
  }

  private transition(
    reservation: Reservation,
    status: Reservation['status'],
    actor: string,
    eventType: string,
  ): Reservation {
    const updated: Reservation = {
      ...reservation,
      status,
      version: reservation.version + 1,
      updatedAt: new Date().toISOString(),
    };
    this.repository.save(updated);
    this.outbox.enqueue({
      eventType,
      reservationId: updated.id,
      actor,
      status,
    });
    return updated;
  }

  private validateDates(checkIn: string, checkOut: string): void {
    const start = new Date(checkIn).getTime();
    const end = new Date(checkOut).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      throw new BadRequestException('checkOut must be later than checkIn');
    }
  }

  private hasOverlap(
    roomId: string,
    checkIn: string,
    checkOut: string,
  ): boolean {
    const start = new Date(checkIn).getTime();
    const end = new Date(checkOut).getTime();

    return this.repository.findAll(roomId).some((reservation) => {
      if (reservation.status === 'cancelled') return false;
      const existingStart = new Date(reservation.checkIn).getTime();
      const existingEnd = new Date(reservation.checkOut).getTime();
      return start < existingEnd && end > existingStart;
    });
  }

  private normalizeIdempotencyKey(key?: string): string | undefined {
    const normalized = key?.trim();
    if (!normalized) return undefined;
    if (normalized.length > 128) {
      throw new BadRequestException('Idempotency key exceeds 128 characters');
    }
    if (!/^[-A-Za-z0-9._:]+$/.test(normalized)) {
      throw new BadRequestException(
        'Idempotency key contains invalid characters',
      );
    }
    return normalized;
  }

  private findByIdempotencyKey(key: string): Reservation | undefined {
    const entry = this.idempotencyIndex.get(key);
    return entry ? this.repository.findById(entry.reservationId) : undefined;
  }

  private hashPayload(dto: CreateReservationDto): string {
    const canonical = {
      guestId: dto.guestId,
      roomId: dto.roomId,
      checkIn: dto.checkIn,
      checkOut: dto.checkOut,
      amount: dto.amount,
      currency: dto.currency,
    };
    return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
  }

  private assertVersion(
    reservation: Reservation,
    expectedVersion?: number,
  ): void {
    if (
      expectedVersion !== undefined &&
      expectedVersion !== reservation.version
    ) {
      throw new ConflictException(
        `Reservation state changed. Expected version ${expectedVersion}, current version ${reservation.version}`,
      );
    }
  }
}
