import { Controller, Get } from '@nestjs/common';
import { Public } from '../../transactions/src/security/public.decorator';

@Controller()
export class SystemController {
  @Public()
  @Get('health')
  health() {
    return {
      service: 'reservation-service',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
