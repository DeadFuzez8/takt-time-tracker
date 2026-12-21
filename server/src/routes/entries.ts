import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { getAnalytics } from '../analytics';
import { idSchema } from '../domain';

export function entryRoutes(db: PrismaClient) {
  const router = Router();
  router.get('/entries', async (req, res) => {
    res.json(await getAnalytics(db, res.locals.user.id, req.query));
  });

  router.delete('/entries/:id', async (req, res) => {
    await db.timeEntry.delete({
      where: { id: idSchema.parse(req.params.id), userId: res.locals.user.id, stoppedAt: { not: null } },
    });
    res.status(204).end();
  });
  return router;
}
