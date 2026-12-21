import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Clock3, Pause, Play, Square } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Button, EmptyState, ErrorMessage, Loader, Select, Textarea } from '../components/ui';
import { timerForm } from '../forms';
import { useTimer } from '../hooks';
import { setTimerDraft, useAppDispatch, useAppSelector } from '../state';
import type { Project, Timer, TimerAction, TimerInput } from '../types';
import { clock, errorText, runningTime } from '../utils';
import styles from '../app.module.scss';

function TimerDraft({ projects, start, disabled }: {
  projects: Project[]; start: (values: TimerInput) => Promise<void>; disabled: boolean;
}) {
  const dispatch = useAppDispatch();
  const draft = useAppSelector(state => state.timer);
  const form = useForm<TimerInput>({
    resolver: zodResolver(timerForm),
    defaultValues: { ...draft, projectId: projects.some(p => p.id === draft.projectId) ? draft.projectId : '' },
  });
  const errors = form.formState.errors;
  return <form className={styles.stack} onSubmit={form.handleSubmit(start)}
    onChange={() => dispatch(setTimerDraft(form.getValues()))}>
    <Select label="Проект" error={errors.projectId?.message} {...form.register('projectId')}>
      <option value="">Выберите проект</option>
      {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
    </Select>
    <Textarea label="Описание работы" placeholder="Например, подготовка макетов" error={errors.description?.message}
      {...form.register('description')} />
    <div className={styles.actions}><Button type="submit" disabled={disabled} busy={form.formState.isSubmitting}>
      <Play size={16} />Запустить
    </Button></div>
  </form>;
}

export function Home() {
  const projects = api.useProjectsQuery();
  const active = api.useTimerQuery(undefined, { refetchOnMountOrArgChange: true });
  const history = api.useAnalyticsQuery({ projectId: '', from: '', to: '', search: '', sort: 'newest', page: 1 });
  const [start, starting] = api.useStartTimerMutation();
  const [change, changing] = api.useChangeTimerMutation();
  const dispatch = useAppDispatch();
  const timer = active.data;
  const now = useTimer(timer);
  const busy = starting.isLoading || changing.isLoading || active.isFetching;
  const project = projects.data?.find(item => item.id === timer?.projectId);

  const updateTimer = (value: Timer | null) =>
    dispatch(api.util.updateQueryData('timer', undefined, () => value));
  async function begin(values: TimerInput) {
    changing.reset();
    try { updateTimer(await start(values).unwrap()); }
    catch { /* Ошибка отображается в карточке. */ }
  }
  async function transition(action: TimerAction) {
    if (!timer) return;
    starting.reset();
    try { updateTimer(await change({ id: timer.id, revision: timer.revision, action }).unwrap()); }
    catch { /* Ошибка отображается в карточке. */ }
  }
  return <>
    <header className={styles.heading}><div><h1>Таймер</h1><p>Засекайте время по проектам и сохраняйте рабочие сессии.</p></div></header>
    <div className={styles.homeGrid}>
      <section className={`${styles.panel} ${styles.stack}`} aria-label="Рабочий таймер">
        <div className={styles.timerHeader}><div className={styles.sectionIcon}><Clock3 size={21} /></div>
          <div className={styles.status} data-running={Boolean(timer?.resumedAt)}>
            <span />{timer ? timer.resumedAt ? 'В работе' : 'На паузе' : active.isFetching ? 'Загрузка' : active.isError ? 'Недоступен' : 'Готов к запуску'}
          </div>
        </div>
        <div className={styles.clock} role="timer" aria-label="Прошедшее время">{clock(runningTime(timer, now))}</div>
        {active.isFetching && <Loader>Синхронизация таймера…</Loader>}
        {active.error && <ErrorMessage retry={active.refetch}>{errorText(active.error)}</ErrorMessage>}
        {(starting.error || changing.error) && <ErrorMessage>{errorText(starting.error ?? changing.error)}</ErrorMessage>}
        {projects.isFetching && <Loader>Загрузка проектов…</Loader>}
        {projects.error && <ErrorMessage retry={projects.refetch}>{errorText(projects.error)}</ErrorMessage>}
        {timer && <div className={styles.stack}>
          <div><h2>{project?.name ?? 'Рабочая сессия'}</h2><p>{timer.description || 'Без описания'}</p></div>
          <div className={styles.actions}>
            <Button disabled={busy || active.isError} onClick={() => transition(timer.resumedAt ? 'pause' : 'resume')}>
              {timer.resumedAt ? <><Pause size={16} />Пауза</> : <><Play size={16} />Продолжить</>}
            </Button>
            <Button variant="secondary" disabled={busy || active.isError} onClick={() => transition('stop')}><Square size={15} />Остановить</Button>
          </div>
          {changing.isLoading && <Loader>Сохранение…</Loader>}
        </div>}
        {timer === null && !!projects.data?.length && <TimerDraft projects={projects.data} start={begin} disabled={busy || active.isError} />}
        {timer === null && projects.data?.length === 0 && <EmptyState action={<Link to="/projects/create">Создать проект</Link>}>
          Для запуска таймера нужен проект.
        </EmptyState>}
      </section>
      <section className={styles.panel}>
        <div className={styles.sectionHeading}><h2>Последние записи</h2><Link to="/analytics" aria-label="Вся аналитика"><ArrowRight size={19} /></Link></div>
        {history.isFetching && <Loader />}
        {history.error && <ErrorMessage retry={history.refetch}>{errorText(history.error)}</ErrorMessage>}
        {history.data?.entries.length === 0 && <EmptyState>Здесь появятся завершённые сессии.</EmptyState>}
        <ul className={styles.recent}>
          {history.data?.entries.slice(0, 5).map(entry => <li key={entry.id}>
            <div><strong>{entry.project.name}</strong><small>{entry.description || 'Без описания'}</small></div>
            <span>{clock(entry.elapsedMs)}</span>
          </li>)}
        </ul>
      </section>
    </div>
  </>;
}
