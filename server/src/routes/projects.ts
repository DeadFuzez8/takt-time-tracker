import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { HttpError, idSchema, projectSchema } from '../domain';

export function projectRoutes(db: PrismaClient) {
  const router = Router();
  router.get('/projects', async (_req, res) => {
    res.json(await db.project.findMany({ where: { userId: res.locals.user.id }, orderBy: { createdAt: 'desc' } }));
  });

  router.post('/projects', async (req, res) => {
    res.status(201).json(await db.project.create({
      data: { ...projectSchema.parse(req.body), userId: res.locals.user.id },
    }));
  });

  router.get('/projects/:id', async (req, res) => {
    const project = await db.project.findUnique({
      where: { id: idSchema.parse(req.params.id), userId: res.locals.user.id },
    });
    if (!project) throw new HttpError(404, 'Проект не найден');
    res.json(project);
  });

  router.patch('/projects/:id', async (req, res) => {
    res.json(await db.project.update({
      where: { id: idSchema.parse(req.params.id), userId: res.locals.user.id },
      data: projectSchema.parse(req.body),
    }));
  });

  router.delete('/projects/:id', async (req, res) => {
    await db.project.delete({ where: { id: idSchema.parse(req.params.id), userId: res.locals.user.id } });
    res.status(204).end();
  });
  return router;
}
