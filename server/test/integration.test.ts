import 'dotenv/config';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app';

test('REST API: аккаунт, проекты, устойчивый таймер, аналитика и права доступа', async t => {
  const database = process.env.TEST_DATABASE_URL;
  assert.ok(database, 'Укажите TEST_DATABASE_URL для отдельной мигрированной тестовой базы');
  assert.match(new URL(database).pathname, /_test$/, 'Имя тестовой базы должно оканчиваться на _test');
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: database }) });
  const server = createApp(db, 'test-only-secret-' + randomUUID()).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  type Session = { user: { id: string }; token: string };
  type Project = { id: string; name: string };
  type Timer = { id: string; revision: number; resumedAt: string | null; elapsedMs: number };
  type Report = { total: number; totalMs: number; entries: { id: string; description: string }[]; page: number; pages: number };
  const id = randomUUID();
  const email = `first-${id}@example.test`;
  const otherEmail = `second-${id}@example.test`;
  const updatedEmail = `updated-${id}@example.test`;
  t.after(async () => {
    try { await db.user.deleteMany({ where: { email: { in: [email, otherEmail, updatedEmail] } } }); }
    finally {
      await db.$disconnect();
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  });

  async function send<T>(method: string, route: string, status: number, token?: string, body?: unknown) {
    const response = await fetch(`http://127.0.0.1:${address && typeof address !== 'string' ? address.port : 0}/api${route}`, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    assert.equal(response.status, status, `${method} ${route}: ${text}`);
    return (text ? JSON.parse(text) : undefined) as T;
  }

  await send('GET', '/health', 200);
  await send('GET', '/projects', 401);
  const credentials = { email, password: 'valid-test123' };
  const first = await send<Session>('POST', '/auth/register', 201, undefined, { ...credentials, name: 'Первый' });
  await send('POST', '/auth/register', 409, undefined, { ...credentials, name: 'Дубликат' });
  const second = await send<Session>('POST', '/auth/register', 201, undefined,
    { ...credentials, email: otherEmail, name: 'Второй' });
  await send('POST', '/auth/login', 401, undefined, { ...credentials, password: 'wrong-password' });
  await send('POST', '/auth/login', 200, undefined, credentials);

  const data = { name: 'Видео', description: 'Пробный проект', color: '#526b36' };
  const project = await send<Project>('POST', '/projects', 201, first.token, data);
  const route = `/projects/${project.id}`;
  assert.equal((await send<Project>('GET', route, 200, first.token)).name, data.name);
  assert.deepEqual(await send<Project[]>('GET', '/projects', 200, second.token), []);
  await send('GET', route, 404, second.token);
  await send('PATCH', route, 404, second.token, data);
  await send('DELETE', route, 404, second.token);
  const edited = await send<Project>('PATCH', route, 200, first.token, { ...data, name: 'Монтаж' });
  assert.equal(edited.name, 'Монтаж');

  const session = { projectId: project.id, description: 'Сборка ролика' };
  await send('POST', '/timer', 404, second.token, session);
  const active = await send<Timer>('POST', '/timer', 201, first.token, session);
  await send('POST', '/timer', 409, first.token, session);
  assert.equal((await send<Timer>('GET', '/timer', 200, first.token)).id, active.id);
  assert.equal(await send('GET', '/timer', 200, second.token), null);
  const timerRoute = `/timer/${active.id}`;
  await send('PATCH', timerRoute, 404, second.token, { action: 'stop', revision: active.revision });
  const paused = await send<Timer>('PATCH', timerRoute, 200, first.token, { action: 'pause', revision: active.revision });
  assert.equal(paused.resumedAt, null);
  assert.equal((await send<Timer>('GET', '/timer', 200, first.token)).elapsedMs, paused.elapsedMs);
  await send('PATCH', timerRoute, 409, first.token, { action: 'resume', revision: active.revision });
  const resumed = await send<Timer>('PATCH', timerRoute, 200, first.token, { action: 'resume', revision: paused.revision });
  await send('PATCH', timerRoute, 200, first.token, { action: 'stop', revision: resumed.revision });
  assert.equal(await send('GET', '/timer', 200, first.token), null);

  const start = new Date('2026-02-10T12:00:00Z');
  await db.timeEntry.createMany({ data: Array.from({ length: 11 }, (_, i) => ({
    ...session, userId: first.user.id, startedAt: start, stoppedAt: new Date(start.getTime() + i * 1000),
    elapsedMs: BigInt(i * 1000), description: 'Пакет ' + i,
  })) });
  const report = await send<Report>('GET', '/entries?search=Пакет&from=2026-02-10&to=2026-02-10&sort=shortest&page=2', 200, first.token);
  assert.equal(report.total, 11);
  assert.equal(report.totalMs, 55000);
  assert.equal(report.pages, 2);
  assert.equal(report.page, 2);
  assert.equal(report.entries[0].description, 'Пакет 10');
  const entryRoute = `/entries/${report.entries[0].id}`;
  assert.equal((await send<Report>('GET', '/entries', 200, second.token)).total, 0);
  await send('DELETE', entryRoute, 404, second.token);
  await send('DELETE', entryRoute, 204, first.token);
  assert.equal((await send<Report>('GET', '/entries?search=Пакет&page=2', 200, first.token)).page, 1);

  await send('PATCH', '/account', 409, first.token, { name: 'Новое имя', email: otherEmail });
  await send('PATCH', '/account', 200, first.token, { name: 'Новое имя', email: updatedEmail });
  await send('PATCH', '/account/password', 400, first.token, { currentPassword: 'wrong-password', newPassword: 'new-test-1234' });
  const { token } = await send<{ token: string }>('PATCH', '/account/password', 200, first.token,
    { currentPassword: credentials.password, newPassword: 'new-test-1234' });
  await send('GET', '/account', 401, first.token);
  await send('GET', '/account', 200, token);
  await send('POST', '/auth/login', 200, undefined, { email: updatedEmail, password: 'new-test-1234' });

  await send('DELETE', route, 204, token);
  await send('GET', route, 404, token);
  assert.equal((await send<Report>('GET', '/entries', 200, token)).total, 0);
});
