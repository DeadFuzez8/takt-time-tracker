import assert from 'node:assert/strict';
import test from 'node:test';
import type { Timer } from '../src/types';
import { clock, runningTime } from '../src/utils';
import { timerForm } from '../src/forms';

const timer: Timer = {
  id: 'timer', projectId: 'project', description: 'Макет', startedAt: new Date(0).toISOString(),
  resumedAt: new Date(5000).toISOString(), stoppedAt: null,
  serverNow: new Date(8000).toISOString(), elapsedMs: 2000, revision: 2, receivedAt: 0,
};

test('после загрузки активный таймер складывает сохранённое время и текущий интервал', () => {
  assert.equal(clock(runningTime(timer, Date.parse(timer.serverNow))), '00:00:05');
});
test('на паузе не добавляются прошедшие секунды', () => {
  assert.equal(runningTime({ ...timer, resumedAt: null }, 100000), 2000);
});
test('длительность больше суток не сбрасывается', () => {
  assert.equal(clock(90_061_000), '25:01:01');
});
test('запуск требует выбора проекта', () => {
  assert.equal(timerForm.safeParse({ projectId: '', description: '' }).success, false);
});
