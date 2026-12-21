import { Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import { Button, DatePicker, EmptyState, ErrorMessage, Input, Loader, Modal, Pagination, Select, Table } from '../components/ui';
import { useDebounce, useModal } from '../hooks';
import { resetFilters, setFilters, setPage, useAppDispatch, useAppSelector } from '../state';
import type { Analytics as AnalyticsData, Entry, Sort } from '../types';
import { clock, errorText, formatDateTime, formatDay } from '../utils';
import styles from '../app.module.scss';

function Charts({ data }: { data: AnalyticsData }) {
  const projects = data.projects.filter(project => project.ms > 0);
  return <div className={styles.charts}>
    <section className={styles.panel}>
      <h2>Время по дням</h2>
      <div className={styles.chart} role="img" aria-label="Столбчатая диаграмма рабочего времени по дням">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.days} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e6e9df" />
            <XAxis dataKey="date" tickFormatter={formatDay} tickLine={false} axisLine={false} />
            <YAxis width={53} tickFormatter={value => `${Math.round(Number(value) / 60000 * 10) / 10} м`}
              tickLine={false} axisLine={false} />
            <Tooltip formatter={value => [clock(Number(value)), 'Время']} labelFormatter={label => typeof label === 'string' ? formatDay(label) : label} />
            <Bar dataKey="ms" fill="#607b42" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
    <section className={styles.panel}>
      <h2>Распределение по проектам</h2>
      {projects.length > 0 && <div className={styles.chart} role="img" aria-label="Круговая диаграмма распределения времени по проектам">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={projects} dataKey="ms" nameKey="name" innerRadius="54%" outerRadius="82%">
              {projects.map(project => <Cell key={project.id} fill={project.color} />)}
            </Pie>
            <Tooltip formatter={value => clock(Number(value))} />
          </PieChart>
        </ResponsiveContainer>
      </div>}
      <ul className={styles.legend}>{data.projects.map(project => <li key={project.id}>
        <span className={styles.dot} style={{ backgroundColor: project.color }} />{project.name}<strong>{clock(project.ms)}</strong>
      </li>)}</ul>
    </section>
  </div>;
}

export function Analytics() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector(state => state.analytics);
  const search = useDebounce(filters.search, 300);
  const invalidDate = Boolean(filters.from && filters.to && filters.from > filters.to);
  const projects = api.useProjectsQuery();
  const report = api.useAnalyticsQuery({ ...filters, search }, { skip: invalidDate });
  const [remove, removal] = api.useDeleteEntryMutation();
  const modal = useModal<Entry>();
  const data = invalidDate ? undefined : report.currentData;
  async function confirmDelete() {
    if (!modal.item) return;
    try {
      await remove(modal.item.id).unwrap();
      if (data?.entries.length === 1 && data.page > 1) dispatch(setPage(data.page - 1));
      modal.close();
    } catch { /* Ошибка остаётся в диалоге. */ }
  }

  return <>
    <header className={styles.heading}><div><h1>Аналитика</h1><p>Изучайте рабочее время по дням и проектам. Даты указаны в UTC.</p></div></header>
    <section className={`${styles.panel} ${styles.stack}`} aria-label="Фильтры">
      <div className={styles.filters}>
        <Input label="Поиск" type="search" placeholder="Проект или описание" maxLength={120} value={filters.search}
          onChange={event => dispatch(setFilters({ search: event.target.value }))} />
        <Select label="Проект" value={filters.projectId} onChange={event => dispatch(setFilters({ projectId: event.target.value }))}>
          <option value="">Все проекты</option>
          {projects.data?.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
        </Select>
        <DatePicker label="С даты" value={filters.from} onChange={event => dispatch(setFilters({ from: event.target.value }))} />
        <DatePicker label="По дату" value={filters.to} onChange={event => dispatch(setFilters({ to: event.target.value }))} />
        <Select label="Сортировка" value={filters.sort} onChange={event => dispatch(setFilters({ sort: event.target.value as Sort }))}>
          <option value="newest">Сначала новые</option><option value="oldest">Сначала старые</option>
          <option value="longest">Самые длинные</option><option value="shortest">Самые короткие</option>
        </Select>
      </div>
      <div className={styles.actions}><Button variant="secondary" onClick={() => dispatch(resetFilters())}>Сбросить фильтры</Button></div>
      {projects.isFetching && <Loader>Загрузка проектов…</Loader>}
      {projects.error && <ErrorMessage retry={projects.refetch}>{errorText(projects.error)}</ErrorMessage>}
      {invalidDate && <ErrorMessage>Дата начала должна быть не позже даты окончания.</ErrorMessage>}
    </section>
    {!invalidDate && report.isFetching && <Loader>Загрузка отчёта…</Loader>}
    {!invalidDate && report.error && <ErrorMessage retry={report.refetch}>{errorText(report.error)}</ErrorMessage>}
    {data && <>
      <div className={styles.metrics}>
        <div className={styles.panel}><span>Всего времени</span><strong>{clock(data.totalMs)}</strong></div>
        <div className={styles.panel}><span>Сессии</span><strong>{data.total}</strong></div>
        <div className={styles.panel}><span>Проекты с записями</span><strong>{data.projects.length}</strong></div>
      </div>
      {data.total > 0 && <Charts data={data} />}
      <section className={styles.panel}>
        <h2>Записи времени</h2>
        {data.total === 0 ? <EmptyState>По выбранным условиям записей нет.</EmptyState> :
          <Table headings={['Проект', 'Описание', 'Начало', 'Длительность', 'Действие']}>
            {data.entries.map(entry => <tr key={entry.id}>
              <td><span className={styles.dot} style={{ backgroundColor: entry.project.color }} />{entry.project.name}</td>
              <td>{entry.description || '—'}</td><td>{formatDateTime(entry.startedAt)}</td><td>{clock(entry.elapsedMs)}</td>
              <td><Button variant="secondary" aria-label={`Удалить запись проекта ${entry.project.name} от ${formatDateTime(entry.startedAt)}`}
                onClick={() => { removal.reset(); modal.open(entry); }}><Trash2 size={16} /></Button></td>
            </tr>)}
          </Table>}
        <Pagination page={data.page} pages={data.pages} busy={report.isFetching || search !== filters.search}
          onChange={page => dispatch(setPage(page))} />
      </section>
    </>}
    {modal.item && <Modal title="Удалить запись?" close={modal.close} busy={removal.isLoading}>
      <p>Сессия проекта «{modal.item.project.name}» будет удалена из истории и статистики.</p>
      {removal.error && <ErrorMessage>{errorText(removal.error)}</ErrorMessage>}
      <div className={styles.dialogActions}>
        <Button variant="secondary" disabled={removal.isLoading} onClick={modal.close}>Отмена</Button>
        <Button variant="danger" busy={removal.isLoading} onClick={confirmDelete}>Удалить</Button>
      </div>
    </Modal>}
  </>;
}
