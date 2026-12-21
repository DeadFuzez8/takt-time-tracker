import { Router } from 'express';
import bcrypt from 'bcrypt';
import type { RequestHandler } from 'express';
import type { PrismaClient } from '@prisma/client';
import { publicUser, type SignToken } from '../auth';
import { HttpError, passwordSchema, profileSchema } from '../domain';

export function accountRoutes(db: PrismaClient, signToken: SignToken, authLimit: RequestHandler) {
  const router = Router();
  router.get('/account', (_req, res) => {
    const { id, name, email } = res.locals.user;
    res.json({ id, name, email });
  });

  router.patch('/account', async (req, res) => {
    const user = await db.user.update({
      where: { id: res.locals.user.id }, data: profileSchema.parse(req.body), select: publicUser,
    });
    res.json(user);
  });

  router.patch('/account/password', authLimit, async (req, res) => {
    const { currentPassword, newPassword } = passwordSchema.parse(req.body);
    const { id, tokenVersion } = res.locals.user;
    const user = await db.user.findUniqueOrThrow({ where: { id } });
    if (!await bcrypt.compare(currentPassword, user.passwordHash)) throw new HttpError(400, 'Текущий пароль неверен');
    const passwordHash = await bcrypt.hash(newPassword, 12);
    const updated = await db.user.update({
      where: { id, tokenVersion }, data: { passwordHash, tokenVersion: { increment: 1 } },
      select: { tokenVersion: true },
    });
    res.json({ token: signToken(id, updated.tokenVersion) });
  });
  return router;
}
