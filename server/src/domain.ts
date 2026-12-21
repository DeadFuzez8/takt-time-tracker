import { z } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const email = z.string().trim().email('Введите корректную почту').max(254).toLowerCase();
const name = z.string().trim().min(2, 'Введите минимум 2 символа').max(80);
const passwordInput = z.string().min(1).refine(value => Buffer.byteLength(value) <= 72,
  'Пароль должен занимать не больше 72 байт');
const newPassword = passwordInput.refine(value => value.length >= 8, 'Минимум 8 символов');

export const idSchema = z.string().uuid();
export const loginSchema = z.object({ email, password: passwordInput });
export const profileSchema = z.object({ name, email });
export const registerSchema = profileSchema.extend({ password: newPassword });
export const passwordSchema = z.object({ currentPassword: passwordInput, newPassword });
export const projectSchema = z.object({
  name: z.string().trim().min(2, 'Введите название проекта').max(80),
  description: z.string().trim().max(500),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Выберите цвет'),
});
export const startSchema = z.object({
  projectId: idSchema,
  description: z.string().trim().max(500),
});
export const transitionSchema = z.object({
  action: z.enum(['pause', 'resume', 'stop']),
  revision: z.number().int().nonnegative(),
});
export const analyticsSchema = z.object({
  projectId: idSchema.optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(['newest', 'oldest', 'longest', 'shortest']).default('newest'),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
}).refine(value => !value.from || !value.to || value.from <= value.to,
  'Дата начала должна быть раньше даты окончания');

type TimerFields = { resumedAt: Date | null; stoppedAt: Date | null; elapsedMs: bigint };

export function timerTransition(timer: TimerFields, action: z.infer<typeof transitionSchema>['action'], now: Date) {
  if (timer.stoppedAt || (action === 'resume' && timer.resumedAt) || (action === 'pause' && !timer.resumedAt)) {
    throw new HttpError(409, 'Состояние таймера изменилось. Повторите действие.');
  }
  const elapsedMs = timer.elapsedMs + (timer.resumedAt
    ? BigInt(Math.max(0, now.getTime() - timer.resumedAt.getTime())) : 0n);
  return {
    elapsedMs,
    resumedAt: action === 'resume' ? now : null,
    stoppedAt: action === 'stop' ? now : null,
    revision: { increment: 1 },
  };
}

export function dayAfter(date: string) {
  const end = new Date(date);
  end.setUTCDate(end.getUTCDate() + 1);
  return end;
}
