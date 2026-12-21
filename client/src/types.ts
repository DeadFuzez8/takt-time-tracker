export type User = { id: string; name: string; email: string };
export type Session = { user: User; token: string };
export type ProjectInput = { name: string; description: string; color: string };
export type Project = ProjectInput & { id: string; createdAt: string };
export type TimerInput = { projectId: string; description: string };
export type Timer = TimerInput & {
  id: string; startedAt: string; resumedAt: string | null; stoppedAt: string | null;
  elapsedMs: number; revision: number; serverNow: string; receivedAt: number;
};
export type TimerAction = 'pause' | 'resume' | 'stop';
export type Entry = TimerInput & { id: string; startedAt: string; stoppedAt: string; elapsedMs: number; project: Project };
export type Sort = 'newest' | 'oldest' | 'longest' | 'shortest';
export type Filters = { projectId: string; from: string; to: string; search: string; sort: Sort; page: number };
export type Analytics = {
  total: number; totalMs: number; page: number; pages: number; entries: Entry[];
  days: { date: string; ms: number }[];
  projects: { id: string; name: string; color: string; ms: number }[];
};
