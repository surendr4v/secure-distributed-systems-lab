import { Controller, Get, Header, Res } from '@nestjs/common';
import { Public } from '../../transactions/src/security/public.decorator';
import { Response } from 'express';
import { metricsRegistry } from '../../../libs/shared/src/observability/metrics.registry';

@Controller()
export class ObservabilityController {
  @Public()
  @Get('metrics')
  @Header('Cache-Control', 'no-store')
  async metrics(@Res() res: Response): Promise<void> {
    res.setHeader('Content-Type', metricsRegistry.contentType);
    res.send(await metricsRegistry.metrics());
  }
}
