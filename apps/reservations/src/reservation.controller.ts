import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Public } from '../../transactions/src/security/public.decorator';
import { Roles } from '../../transactions/src/security/roles.decorator';
import { RESERVATION_ROLES } from './reservation.constants';
import {
  CreateReservationDto,
  TransitionReservationDto,
} from './reservation.dto';
import { Reservation } from './reservation.types';
import { ReservationService } from './reservation.service';

@Controller('reservations')
export class ReservationController {
  constructor(private readonly service: ReservationService) {}

  @Get('health')
  @Public()
  health() {
    return {
      service: 'reservation-service',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Post()
  @Roles(RESERVATION_ROLES.write)
  create(
    @Body() dto: CreateReservationDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() req: any,
  ): Reservation {
    const actor =
      req.user?.sub || req.user?.email || req.servicePrincipal?.service;
    return this.service.create(dto, idempotencyKey, actor);
  }

  @Get()
  @Roles(RESERVATION_ROLES.read)
  findAll(@Query('roomId') roomId?: string): Reservation[] {
    return this.service.findAll(roomId);
  }

  @Get(':id')
  @Roles(RESERVATION_ROLES.read)
  find(@Param('id') id: string): Reservation {
    return this.service.find(id);
  }

  @Patch(':id/confirm')
  @Roles(RESERVATION_ROLES.manage)
  confirm(
    @Param('id') id: string,
    @Body() dto: TransitionReservationDto,
    @Req() req: any,
  ): Reservation {
    const actor =
      req.user?.sub || req.user?.email || req.servicePrincipal?.service;
    return this.service.confirm(id, dto, actor);
  }

  @Patch(':id/cancel')
  @Roles(RESERVATION_ROLES.manage)
  cancel(
    @Param('id') id: string,
    @Body() dto: TransitionReservationDto,
    @Req() req: any,
  ): Reservation {
    const actor =
      req.user?.sub || req.user?.email || req.servicePrincipal?.service;
    return this.service.cancel(id, dto, actor);
  }
}
