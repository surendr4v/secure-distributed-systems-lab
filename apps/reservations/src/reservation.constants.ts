export const RESERVATION_ROLES = {
  write: 'reservations:write',
  read: 'reservations:read',
  manage: 'reservations:manage',
  outboxRead: 'reservations:outbox:read',
  outboxManage: 'reservations:outbox:manage',
} as const;

export const RESERVATION_EVENT_TYPES = {
  created: 'RESERVATION_CREATED',
  confirmed: 'RESERVATION_CONFIRMED',
  cancelled: 'RESERVATION_CANCELLED',
} as const;

export const RESERVATION_OUTBOX_STATUS = {
  pending: 'pending',
  sent: 'sent',
  deadLetter: 'dead_letter',
} as const;
