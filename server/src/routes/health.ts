import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';

export function healthRoutes(db: PrismaClient) {
  const router = Router();
  router.get('/health', async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  });
  return router;
}
