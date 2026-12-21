import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { setToken } from './authState';
import { Layout, PrivateRoute } from './components/layout';
import { Loader } from './components/ui';
import { Auth } from './pages/Auth';
import { Home } from './pages/Home';
import { ProjectEditor, Projects } from './pages/Projects';
import { Settings } from './pages/Settings';
import { store } from './state';
import styles from './app.module.scss';

const Analytics = lazy(() => import('./pages/Analytics').then(module => ({ default: module.Analytics })));

const token = localStorage.getItem('takt.session');
if (token) store.dispatch(setToken(token));

createRoot(document.getElementById('root')!).render(
  <StrictMode><Provider store={store}><BrowserRouter>
    <Routes>
      <Route path="/login" element={<Auth key="login" registerMode={false} />} />
      <Route path="/register" element={<Auth key="register" registerMode />} />
      <Route element={<PrivateRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/create" element={<ProjectEditor />} />
          <Route path="/projects/:id/edit" element={<ProjectEditor />} />
          <Route path="/analytics" element={<Suspense fallback={<Loader />}><Analytics /></Suspense>} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<div className={styles.center}><h1>Страница не найдена</h1><Link to="/">К таймеру</Link></div>} />
        </Route>
      </Route>
    </Routes>
  </BrowserRouter></Provider></StrictMode>,
);
