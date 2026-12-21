import type { Timer } from './types';

export function clock(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}

export function runningTime(timer: Timer | null | undefined, now: number) {
  if (!timer) return 0;
  return timer.elapsedMs + (timer.resumedAt ? Math.max(0, now - Date.parse(timer.resumedAt)) : 0);
}

export function errorText(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error &&
      error.data && typeof error.data === 'object' && 'message' in error.data &&
      typeof error.data.message === 'string') return error.data.message;
  return 'Не удалось выполнить запрос. Попробуйте ещё раз.';
}

const utcDateTime = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC',
});
export const formatDateTime = (date: string) => utcDateTime.format(new Date(date));
export const formatDay = (date: string) => date.slice(8, 10) + '.' + date.slice(5, 7);
