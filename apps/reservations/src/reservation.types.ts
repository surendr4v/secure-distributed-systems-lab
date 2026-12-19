export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled';

export interface Reservation {
  id: string;
  guestId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  amount: number;
  currency: string;
  status: ReservationStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  idempotencyKey?: string;
  createdBy?: string;
}

export type ReservationOutboxStatus = 'pending' | 'sent' | 'dead_letter';

export interface ReservationOutboxEvent {
  id: string;
  eventType: string;
  reservationId: string;
  actor: string;
  status: string;
  createdAt: string;
  previousHash: string;
  integrityHash: string;
  outboxStatus: ReservationOutboxStatus;
  attempts: number;
  nextAttemptAt: string;
  sentAt?: string;
  lastError?: string;
}

export interface ReservationOutboxStats {
  count: number;
  pending: number;
  sent: number;
  deadLetter: number;
}
