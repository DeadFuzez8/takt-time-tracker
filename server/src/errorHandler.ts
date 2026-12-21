import type { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { HttpError } from './domain';

export const handleError: ErrorRequestHandler = (error, req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message });
    return;
  }
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    res.status(400).json({ message: issue.message, field: issue.path.join('.') });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const message = req.path.includes('/timer') ? 'У вас уже есть активный таймер' : 'Эта почта уже используется';
      res.status(409).json({ message });
      return;
    }
    if (error.code === 'P2025' || error.code === 'P2003') {
      res.status(404).json({ message: 'Запись не найдена' });
      return;
    }
  }
  if (error.status === 400 || error.status === 413 || error.status === 404) {
    res.status(error.status).json({ message: 'Не удалось обработать запрос' });
    return;
  }
  console.error(error);
  res.status(500).json({ message: 'Ошибка сервера. Попробуйте позже.' });
};
