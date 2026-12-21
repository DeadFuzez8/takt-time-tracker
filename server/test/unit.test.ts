import assert from 'node:assert/strict';
import test from 'node:test';
import { analyticsSchema, dayAfter, HttpError, registerSchema, timerTransition } from '../src/domain';

test('таймер не учитывает паузу и сохраняет миллисекунды между переходами', () => {
  const started = { resumedAt: new Date(1000), stoppedAt: null, elapsedMs: 0n };
  const paused = timerTransition(started, 'pause', new Date(3500));
  assert.equal(paused.elapsedMs, 2500n);
  assert.equal(paused.resumedAt, null);
  const resumed = timerTransition(paused, 'resume', new Date(6500));
  const stopped = timerTransition(resumed, 'stop', new Date(8000));
  assert.equal(stopped.elapsedMs, 4000n);
  assert.equal(stopped.stoppedAt?.getTime(), 8000);
});

test('недопустимый переход возвращает 409', () => {
  assert.throws(() => timerTransition({ resumedAt: null, elapsedMs: 0n, stoppedAt: null }, 'pause', new Date()),
    (error: unknown) => error instanceof HttpError && error.status === 409);
});

test('валидация аналитики проверяет сортировку, страницу и порядок дат', () => {
  assert.equal(analyticsSchema.parse({ page: '2' }).page, 2);
  assert.equal(analyticsSchema.safeParse({ sort: 'unsupported', page: '0' }).success, false);
  assert.equal(analyticsSchema.safeParse({ from: '2026-12-07', to: '2026-12-06' }).success, false);
  assert.equal(dayAfter('2026-12-31').toISOString(), '2027-01-01T00:00:00.000Z');
});

test('почта нормализуется, пароль длиннее лимита bcrypt отклоняется', () => {
  const body = { name: 'Тест', email: ' DEMO@example.com ', password: 'valid-123' };
  assert.equal(registerSchema.parse(body).email, 'demo@example.com');
  assert.equal(registerSchema.safeParse({ ...body, password: 'я'.repeat(37) }).success, false);
});
