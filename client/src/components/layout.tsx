import { BarChart3, Folder, LogOut, Settings, Timer } from 'lucide-react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks';
import { Button, ErrorMessage, Loader } from './ui';
import { errorText } from '../utils';
import styles from '../app.module.scss';

export function Brand() {
  return <div className={styles.brand}><span><Timer size={22} strokeWidth={2.2} /></span>Такт</div>;
}

export function PrivateRoute() {
  const { token, account, logout } = useAuth();
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (account.isLoading || !account.data && account.isFetching) return <div className={styles.center}><Loader>Проверяем сессию…</Loader></div>;
  if (account.isError && !account.data) return <div className={styles.center}>
    <ErrorMessage retry={account.refetch}>{errorText(account.error)}</ErrorMessage>
    <Button variant="secondary" onClick={logout}>Выйти</Button>
  </div>;
  return <Outlet />;
}

const navigation = [
  { to: '/', label: 'Таймер', icon: Timer },
  { to: '/projects', label: 'Проекты', icon: Folder },
  { to: '/analytics', label: 'Аналитика', icon: BarChart3 },
  { to: '/settings', label: 'Настройки', icon: Settings },
];

export function Layout() {
  const { account, logout } = useAuth();
  const user = account.data;
  return <div className={styles.shell}>
    <aside className={styles.sidebar}>
      <Link to="/" aria-label="Такт, главная"><Brand /></Link>
      <nav className={styles.nav} aria-label="Основное меню">
        {navigation.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'}
          className={({ isActive }) => isActive ? styles.active : undefined}><Icon size={18} />{label}</NavLink>)}
      </nav>
      <div className={styles.user}>
        <div className={styles.avatar}>{user?.name.slice(0, 1).toUpperCase()}</div>
        <div className={styles.userText}><strong>{user?.name}</strong><small>{user?.email}</small></div>
        <button type="button" aria-label="Выйти" title="Выйти" onClick={logout}><LogOut size={18} /></button>
      </div>
    </aside>
    <main className={styles.main}><Outlet /></main>
  </div>;
}
