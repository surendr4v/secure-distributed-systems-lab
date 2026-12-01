import {
  IsISO8601,
  IsISO4217CurrencyCode,
  IsNumber,
  IsOptional,
  IsPositive,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateReservationDto {
  @IsUUID()
  guestId!: string;

  @IsUUID()
  roomId!: string;

  @IsISO8601({ strict: true })
  checkIn!: string;

  @IsISO8601({ strict: true })
  checkOut!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @IsISO4217CurrencyCode()
  currency!: string;
}

export class TransitionReservationDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  expectedVersion?: number;
}
