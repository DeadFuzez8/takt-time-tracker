import type { RequestHandler } from 'express';
import type { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { HttpError, idSchema } from './domain';

export const publicUser = { id: true, name: true, email: true } as const;
export type SignToken = (id: string, version: number) => string;

export function createAuth(db: PrismaClient, secret: string) {
  const signToken = (id: string, version: number) =>
    jwt.sign({ version }, secret, { subject: id, expiresIn: '7d', algorithm: 'HS256' });

  const requireUser: RequestHandler = async (req, res, next) => {
    const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    let payload: jwt.JwtPayload | string;
    try {
      if (!token) throw new Error();
      payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch {
      throw new HttpError(401, 'Войдите в аккаунт');
    }
    if (typeof payload === 'string' || !idSchema.safeParse(payload.sub).success || typeof payload.sub !== 'string') {
      throw new HttpError(401, 'Войдите в аккаунт');
    }
    const user = await db.user.findUnique({
      where: { id: payload.sub }, select: { ...publicUser, tokenVersion: true },
    });
    if (!user || user.tokenVersion !== payload.version) throw new HttpError(401, 'Сессия истекла');
    res.locals.user = user;
    next();
  };

  return { signToken, requireUser };
}
