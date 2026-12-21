import type { Prisma, PrismaClient } from '@prisma/client';
import { analyticsSchema, dayAfter } from './domain';

export async function getAnalytics(db: PrismaClient, userId: string, input: unknown) {
  const filters = analyticsSchema.parse(input);
  const startedAt = {
    gte: filters.from ? new Date(filters.from) : undefined,
    lt: filters.to ? dayAfter(filters.to) : undefined,
  };
  const where: Prisma.TimeEntryWhereInput = {
    userId, stoppedAt: { not: null }, projectId: filters.projectId, startedAt,
    OR: filters.search ? [
      { description: { contains: filters.search, mode: 'insensitive' } },
      { project: { name: { contains: filters.search, mode: 'insensitive' } } },
    ] : undefined,
  };
  const order: Record<typeof filters.sort, Prisma.TimeEntryOrderByWithRelationInput> = {
    newest: { startedAt: 'desc' }, oldest: { startedAt: 'asc' },
    longest: { elapsedMs: 'desc' }, shortest: { elapsedMs: 'asc' },
  };
  const pageSize = 10;
  return db.$transaction(async tx => {
    const total = await tx.timeEntry.count({ where });
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(filters.page, pages);
    const entries = await tx.timeEntry.findMany({
      where, orderBy: [order[filters.sort], { id: 'asc' }],
      skip: (page - 1) * pageSize, take: pageSize, include: { project: true },
    });
    const summary = await tx.timeEntry.findMany({
      where, select: { startedAt: true, elapsedMs: true,
        project: { select: { id: true, name: true, color: true } } },
    });

    const days = new Map<string, number>();
    const projects = new Map<string, { id: string; name: string; color: string; ms: number }>();
    let totalMs = 0;
    for (const entry of summary) {
      const ms = Number(entry.elapsedMs);
      totalMs += ms;
      const date = entry.startedAt.toISOString().slice(0, 10);
      days.set(date, (days.get(date) ?? 0) + ms);
      const project = entry.project;
      projects.set(project.id, { ...project, ms: (projects.get(project.id)?.ms ?? 0) + ms });
    }

    return {
      total, totalMs, page, pages,
      entries: entries.map(entry => ({ ...entry, elapsedMs: Number(entry.elapsedMs) })),
      days: [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, ms]) => ({ date, ms })),
      projects: [...projects.values()].sort((a, b) => b.ms - a.ms),
    };
  }, { isolationLevel: 'RepeatableRead' });
}
