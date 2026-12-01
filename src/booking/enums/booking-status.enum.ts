import { registerEnumType } from '@nestjs/graphql';

/** Ciclo de vida: PENDING → CONFIRMED → COMPLETED, o CANCELLED antes de completar. */
export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

registerEnumType(BookingStatus, {
  name: 'BookingStatus',
  description: 'Estado de una reserva de tutoría',
});
