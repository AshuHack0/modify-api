import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpErrorFilter } from './common/http-error.filter';
import { requestId } from './common/request-id.middleware';
import { env } from './config/env';

async function bootstrap() {
  const config = env();
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');
  app.use(helmet());
  app.use(requestId);
  app.enableCors({ origin: config.CORS_ORIGINS });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new HttpErrorFilter());

  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('MODIFIED API').setVersion('1.0.0').addBearerAuth().build(),
  );
  SwaggerModule.setup('docs', app, doc, { jsonDocumentUrl: 'docs/openapi.json' });

  await app.listen(config.PORT);
  Logger.log(`API on http://localhost:${config.PORT}/api/v1 · docs on http://localhost:${config.PORT}/docs`);
}

bootstrap();
