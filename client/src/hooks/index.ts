import { useEffect, useState } from 'react';
import { api } from '../api';
import { clearSession } from '../authState';
import { useAppDispatch, useAppSelector } from '../state';
import type { Timer } from '../types';

export function useAuth() {
  const dispatch = useAppDispatch();
  const token = useAppSelector(state => state.auth.token);
  const account = api.useAccountQuery(undefined, { skip: !token });
  return { token, account, logout: () => dispatch(clearSession()) };
}

export function useTimer(timer: Timer | null | undefined) {
  const [, tick] = useState(0);
  const running = Boolean(timer?.resumedAt);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => tick(value => value + 1), 250);
    return () => window.clearInterval(id);
  }, [running]);
  return timer ? Date.parse(timer.serverNow) + performance.now() - timer.receivedAt : 0;
}

export function useDebounce<T>(value: T, delay: number) {
  const [delayed, setDelayed] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDelayed(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return delayed;
}

export function useModal<T>() {
  const [item, open] = useState<T | null>(null);
  return { item, open, close: () => open(null) };
}
