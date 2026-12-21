import express from 'express';
import { rateLimit } from 'express-rate-limit';
import type { PrismaClient } from '@prisma/client';
import { createAuth } from './auth';
import { HttpError } from './domain';
import { handleError } from './errorHandler';
import { accountRoutes } from './routes/account';
import { authRoutes } from './routes/auth';
import { entryRoutes } from './routes/entries';
import { healthRoutes } from './routes/health';
import { projectRoutes } from './routes/projects';
import { timerRoutes } from './routes/timer';
import { webRoutes } from './routes/web';

export function createApp(db: PrismaClient, secret: string, trustProxy = 0) {
  const app = express();
  app.set('trust proxy', trustProxy);
  const api = express.Router();
  const { signToken, requireUser } = createAuth(db, secret);
  const authLimit = rateLimit({
    windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { message: 'Слишком много попыток. Попробуйте позже.' },
  });

  api.use(healthRoutes(db), authRoutes(db, signToken, authLimit));
  api.use(requireUser, accountRoutes(db, signToken, authLimit), projectRoutes(db), timerRoutes(db), entryRoutes(db));
  api.use((_req, _res, next) => next(new HttpError(404, 'Маршрут API не найден')));

  app.disable('x-powered-by');
  app.use('/api', express.json({ limit: '16kb' }), api);
  app.use(webRoutes());
  app.use(handleError);
  return app;
}
