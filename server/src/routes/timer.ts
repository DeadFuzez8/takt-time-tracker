import { Router } from 'express';
import { Prisma, type PrismaClient } from '@prisma/client';
import { HttpError, idSchema, startSchema, timerTransition, transitionSchema } from '../domain';

export function timerRoutes(db: PrismaClient) {
  const router = Router();
  const serializeTimer = <T extends { elapsedMs: bigint }>(entry: T) =>
    ({ ...entry, elapsedMs: Number(entry.elapsedMs), serverNow: new Date().toISOString() });

  router.get('/timer', async (_req, res) => {
    const timer = await db.timeEntry.findFirst({ where: { userId: res.locals.user.id, stoppedAt: null } });
    res.json(timer ? serializeTimer(timer) : null);
  });

  router.post('/timer', async (req, res) => {
    const input = startSchema.parse(req.body);
    const userId: string = res.locals.user.id;
    const project = await db.project.findUnique({ where: { id: input.projectId, userId }, select: { id: true } });
    if (!project) throw new HttpError(404, 'Проект не найден');
    const now = new Date();
    const timer = await db.timeEntry.create({ data: { ...input, userId, startedAt: now, resumedAt: now } });
    res.status(201).json(serializeTimer(timer));
  });

  router.patch('/timer/:id', async (req, res) => {
    const { action, revision } = transitionSchema.parse(req.body);
    const where = { id: idSchema.parse(req.params.id), userId: res.locals.user.id };
    const timer = await db.timeEntry.findUnique({ where });
    if (!timer) throw new HttpError(404, 'Таймер не найден');
    if (timer.revision !== revision) throw new HttpError(409, 'Таймер изменился. Повторите действие.');
    const updated = await db.timeEntry.update({
      where: { ...where, revision, stoppedAt: null },
      data: timerTransition(timer, action, new Date()),
    }).catch(error => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new HttpError(409, 'Таймер изменился. Повторите действие.');
      }
      throw error;
    });
    res.json(action === 'stop' ? null : serializeTimer(updated));
  });
  return router;
}
