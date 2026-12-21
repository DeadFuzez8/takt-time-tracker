import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { createApp } from './app';

const config = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  HOST: z.string().min(1).default('127.0.0.1'),
  TRUST_PROXY: z.coerce.number().int().min(0).max(1).default(0),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
}).parse(process.env);

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.DATABASE_URL }) });
db.$connect().then(() => {
  const app = createApp(db, config.JWT_SECRET, config.TRUST_PROXY);
  const server = app.listen(config.PORT, config.HOST, error => {
    if (error) {
      console.error('Не удалось запустить HTTP-сервер:', error.message);
      process.exitCode = 1;
      void db.$disconnect();
      return;
    }
    console.log(`Time Tracker: http://${config.HOST}:${config.PORT}`);
  });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => server.close(() => void db.$disconnect()));
  }
}).catch(error => {
  console.error('Не удалось подключиться к PostgreSQL:', error.message);
  process.exitCode = 1;
});
