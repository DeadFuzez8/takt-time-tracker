import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Folder, Pencil, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { Button, EmptyState, ErrorMessage, Input, Loader, Modal, Textarea } from '../components/ui';
import { projectForm } from '../forms';
import { useModal } from '../hooks';
import type { Project, ProjectInput } from '../types';
import { errorText } from '../utils';
import styles from '../app.module.scss';

export function Projects() {
  const list = api.useProjectsQuery();
  const [remove, removal] = api.useDeleteProjectMutation();
  const modal = useModal<Project>();
  async function confirmDelete() {
    if (!modal.item) return;
    try { await remove(modal.item.id).unwrap(); modal.close(); }
    catch { /* Ошибка остаётся в диалоге. */ }
  }
  return <>
    <header className={styles.heading}>
      <div><h1>Проекты</h1><p>Организуйте учёт времени по проектам.</p></div>
      <Link className={styles.actionLink} to="/projects/create"><Plus size={18} />Новый проект</Link>
    </header>
    {list.isFetching && <Loader />}
    {list.error && <ErrorMessage retry={list.refetch}>{errorText(list.error)}</ErrorMessage>}
    {list.data?.length === 0 && <section className={styles.panel}>
      <EmptyState action={<Link to="/projects/create">Создать первый проект</Link>}>У вас пока нет проектов.</EmptyState>
    </section>}
    <div className={styles.projectGrid}>
      {list.data?.map(project => <article className={styles.panel} key={project.id}>
        <div className={styles.projectTop}><span style={{ color: project.color }}><Folder size={22} /></span>
          <div className={styles.actions}>
            <Link aria-label={`Редактировать ${project.name}`} className={styles.iconLink} to={`/projects/${project.id}/edit`}><Pencil size={17} /></Link>
            <Button variant="secondary" aria-label={`Удалить ${project.name}`} onClick={() => {
              removal.reset();
              modal.open(project);
            }}><Trash2 size={17} /></Button>
          </div>
        </div>
        <h2>{project.name}</h2>
        <p>{project.description || 'Без описания'}</p>
      </article>)}
    </div>
    {modal.item && <Modal title="Удалить проект?" close={modal.close} busy={removal.isLoading}>
      <p>Проект «{modal.item.name}», его записи времени и активный таймер будут удалены.</p>
      {removal.error && <ErrorMessage>{errorText(removal.error)}</ErrorMessage>}
      <div className={styles.dialogActions}>
        <Button variant="secondary" disabled={removal.isLoading} onClick={modal.close}>Отмена</Button>
        <Button variant="danger" busy={removal.isLoading} onClick={confirmDelete}>Удалить</Button>
      </div>
    </Modal>}
  </>;
}

const defaults: ProjectInput = { name: '', description: '', color: '#526b36' };

function ProjectForm({ project }: { project?: Project }) {
  const navigate = useNavigate();
  const [create, creation] = api.useCreateProjectMutation();
  const [update, updating] = api.useUpdateProjectMutation();
  const form = useForm<ProjectInput>({ defaultValues: project ?? defaults, resolver: zodResolver(projectForm) });
  const { errors, isSubmitting } = form.formState;
  const submit = form.handleSubmit(async values => {
    try {
      if (project) await update({ ...values, id: project.id }).unwrap();
      else await create(values).unwrap();
      navigate('/projects');
    } catch { /* Ошибка отображается под формой. */ }
  });
  const error = creation.error ?? updating.error;
  return <form className={`${styles.panel} ${styles.stack} ${styles.narrow}`} onSubmit={submit} noValidate>
    <Input label="Название" error={errors.name?.message} {...form.register('name')} />
    <Textarea label="Описание" error={errors.description?.message} {...form.register('description')} />
    <Input type="color" label="Цвет проекта" error={errors.color?.message} {...form.register('color')} />
    {error && <ErrorMessage>{errorText(error)}</ErrorMessage>}
    <div className={styles.actions}><Button type="submit" busy={isSubmitting}>{project ? 'Сохранить' : 'Создать проект'}</Button></div>
  </form>;
}

export function ProjectEditor() {
  const { id } = useParams();
  const project = api.useProjectQuery(id ?? '', { skip: !id, refetchOnMountOrArgChange: true });
  return <>
    <Link className={styles.back} to="/projects"><ArrowLeft size={17} />Все проекты</Link>
    <header className={styles.heading}><h1>{id ? 'Редактировать проект' : 'Новый проект'}</h1></header>
    {project.isFetching && <Loader />}
    {project.error && <ErrorMessage retry={project.refetch}>{errorText(project.error)}</ErrorMessage>}
    {!id && <ProjectForm key="new" />}
    {id && project.currentData && <ProjectForm key={id} project={project.currentData} />}
  </>;
}
