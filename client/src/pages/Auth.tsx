import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { setToken } from '../authState';
import { Brand } from '../components/layout';
import { Button, ErrorMessage, Input } from '../components/ui';
import { loginForm, registerForm } from '../forms';
import { useAppDispatch, useAppSelector } from '../state';
import { errorText } from '../utils';
import styles from '../app.module.scss';

type Values = { name?: string; email: string; password: string };
export function Auth({ registerMode }: { registerMode: boolean }) {
  const dispatch = useAppDispatch();
  const token = useAppSelector(state => state.auth.token);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const destination = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/';
  const [login, loginState] = api.useLoginMutation();
  const [registerAccount, registerState] = api.useRegisterMutation();
  const form = useForm<Values>({ resolver: zodResolver(registerMode ? registerForm : loginForm) });
  const errors = form.formState.errors;
  const error = registerMode ? registerState.error : loginState.error;
  const busy = form.formState.isSubmitting;

  if (token) return <Navigate to={destination} replace />;
  const submit = form.handleSubmit(async ({ name, email, password }) => {
    try {
      const session = registerMode ? await registerAccount({ name: name ?? '', email, password }).unwrap()
        : await login({ email, password }).unwrap();
      dispatch(api.util.upsertQueryEntries([{ endpointName: 'account', arg: undefined, value: session.user }]));
      dispatch(setToken(session.token));
      navigate(destination, { replace: true });
    } catch { /* Ошибка отображается под формой. */ }
  });

  return <main className={styles.auth}>
    <div className={styles.authIntro}>
      <Brand />
      <div><h1>Рабочее время<br />под контролем</h1>
        <p>Запускайте таймер, ведите проекты и смотрите, куда уходят часы.</p></div>
    </div>
    <div className={styles.authForm}>
      <form className={styles.stack} onSubmit={submit} noValidate>
        <div><h2>{registerMode ? 'Создать аккаунт' : 'Войти в аккаунт'}</h2>
          <p>{registerMode ? 'Начните отслеживать рабочее время.' : 'Войдите, чтобы продолжить работу.'}</p></div>
        {registerMode && <Input label="Имя" autoComplete="name" error={errors.name?.message} {...form.register('name')} />}
        <Input label="Электронная почта" type="email" autoComplete="email" error={errors.email?.message} {...form.register('email')} />
        <Input label="Пароль" type="password" autoComplete={registerMode ? 'new-password' : 'current-password'}
          error={errors.password?.message} {...form.register('password')} />
        {error && <ErrorMessage>{errorText(error)}</ErrorMessage>}
        <Button type="submit" busy={busy}>{registerMode ? 'Зарегистрироваться' : 'Войти'}<ArrowRight size={17} /></Button>
        <p>{registerMode ? 'Уже есть аккаунт? ' : 'Впервые в Такте? '}
          <Link to={registerMode ? '/login' : '/register'} state={location.state}>{registerMode ? 'Войти' : 'Создать аккаунт'}</Link>
        </p>
      </form>
    </div>
  </main>;
}
