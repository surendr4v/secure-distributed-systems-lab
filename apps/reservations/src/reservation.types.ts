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
