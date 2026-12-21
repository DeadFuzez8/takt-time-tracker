import { Router } from 'express';
import bcrypt from 'bcrypt';
import type { RequestHandler } from 'express';
import type { PrismaClient } from '@prisma/client';
import { publicUser, type SignToken } from '../auth';
import { HttpError, loginSchema, registerSchema } from '../domain';

export function authRoutes(db: PrismaClient, signToken: SignToken, authLimit: RequestHandler) {
  const router = Router();
  router.post('/auth/register', authLimit, async (req, res) => {
    const { password, ...profile } = registerSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await db.user.create({ data: { ...profile, passwordHash }, select: publicUser });
    res.status(201).json({ user, token: signToken(user.id, 0) });
  });

  router.post('/auth/login', authLimit, async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await db.user.findUnique({ where: { email } });
    if (!user || !await bcrypt.compare(password, user.passwordHash)) {
      throw new HttpError(401, 'Неверная почта или пароль');
    }
    res.json({ user: { id: user.id, name: user.name, email }, token: signToken(user.id, user.tokenVersion) });
  });
  return router;
}
