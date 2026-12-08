import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { ValidationPipe } from '@nestjs/common';
import { initOtel } from '../../../libs/shared/src/observability/otel';
import { ReservationModule } from './reservation.module';

async function bootstrap() {
  await initOtel();

  const app = await NestFactory.create(ReservationModule, {
    logger: ['log', 'error', 'warn'],
  });
  app.use(helmet());
  app.enableCors({
    origin: false,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      forbidUnknownValues: true,
    }),
  );
  app.enableShutdownHooks();
  app.setGlobalPrefix('api');

  await app.listen(3002);
  console.log(`Reservation Service listening on ${await app.getUrl()}`);
}

void bootstrap();
