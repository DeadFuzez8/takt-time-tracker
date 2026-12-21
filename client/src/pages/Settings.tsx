import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '../api';
import { setToken } from '../authState';
import { Button, ErrorMessage, Input, Loader } from '../components/ui';
import { passwordForm, profileForm } from '../forms';
import { useAuth } from '../hooks';
import { useAppDispatch } from '../state';
import type { User } from '../types';
import { errorText } from '../utils';
import styles from '../app.module.scss';

function Profile({ user }: { user: User }) {
  const dispatch = useAppDispatch();
  const [save, request] = api.useUpdateAccountMutation();
  const [saved, setSaved] = useState(false);
  const form = useForm<Omit<User, 'id'>>({ defaultValues: user, resolver: zodResolver(profileForm) });
  const { errors, isSubmitting } = form.formState;
  const submit = form.handleSubmit(async input => {
    setSaved(false);
    try {
      const updated = await save(input).unwrap();
      dispatch(api.util.updateQueryData('account', undefined, () => updated));
      form.reset(updated);
      setSaved(true);
    } catch { /* Ошибка отображается под формой. */ }
  });
  return <form className={`${styles.panel} ${styles.stack}`} onSubmit={submit} onChange={() => setSaved(false)} noValidate>
    <h2>Профиль</h2>
    <Input label="Имя" autoComplete="name" error={errors.name?.message} {...form.register('name')} />
    <Input label="Электронная почта" type="email" autoComplete="email" error={errors.email?.message} {...form.register('email')} />
    {request.error && <ErrorMessage>{errorText(request.error)}</ErrorMessage>}
    {saved && <p role="status">Профиль сохранён.</p>}
    <div className={styles.actions}><Button type="submit" busy={isSubmitting}>Сохранить профиль</Button></div>
  </form>;
}

function Password() {
  const dispatch = useAppDispatch();
  const [save, request] = api.useUpdatePasswordMutation();
  const [saved, setSaved] = useState(false);
  const form = useForm<{ currentPassword: string; newPassword: string }>({ resolver: zodResolver(passwordForm) });
  const { errors, isSubmitting } = form.formState;
  const submit = form.handleSubmit(async values => {
    setSaved(false);
    try {
      const session = await save(values).unwrap();
      dispatch(setToken(session.token));
      form.reset();
      setSaved(true);
    } catch { /* Ошибка отображается под формой. */ }
  });
  return <form className={`${styles.panel} ${styles.stack}`} onSubmit={submit} onChange={() => setSaved(false)} noValidate>
    <h2>Пароль</h2>
    <Input label="Текущий пароль" type="password" autoComplete="current-password"
      error={errors.currentPassword?.message} {...form.register('currentPassword')} />
    <Input label="Новый пароль" type="password" autoComplete="new-password"
      error={errors.newPassword?.message} {...form.register('newPassword')} />
    {request.error && <ErrorMessage>{errorText(request.error)}</ErrorMessage>}
    {saved && <p role="status">Пароль изменён.</p>}
    <div className={styles.actions}><Button type="submit" busy={isSubmitting}>Обновить пароль</Button></div>
  </form>;
}

export function Settings() {
  const { account } = useAuth();
  return <>
    <header className={styles.heading}><div><h1>Настройки</h1><p>Управляйте профилем и доступом к аккаунту.</p></div></header>
    {account.isFetching && <Loader />}
    {account.error && <ErrorMessage retry={account.refetch}>{errorText(account.error)}</ErrorMessage>}
    <div className={styles.settingsGrid}>{account.data && <Profile key={account.data.id} user={account.data} />}<Password /></div>
  </>;
}
