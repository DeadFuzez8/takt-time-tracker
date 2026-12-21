import { z } from 'zod';

const name = z.string().trim().min(2, 'Введите минимум 2 символа').max(80, 'Максимум 80 символов');
const email = z.string().trim().email('Введите корректную почту').max(254).toLowerCase();
const password = z.string().min(1, 'Введите пароль')
  .refine(value => new TextEncoder().encode(value).length <= 72, 'Максимум 72 байта');
const newPassword = password.refine(value => value.length >= 8, 'Минимум 8 символов');
export const loginForm = z.object({ email, password });
export const profileForm = z.object({ name, email });
export const registerForm = profileForm.extend({ password: newPassword });
export const passwordForm = z.object({ currentPassword: password, newPassword });
export const projectForm = z.object({
  name,
  description: z.string().trim().max(500, 'Максимум 500 символов'),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Выберите цвет'),
});
export const timerForm = z.object({
  projectId: z.string().uuid('Выберите проект'),
  description: z.string().trim().max(500, 'Максимум 500 символов'),
});
