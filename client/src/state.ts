import { configureStore, createSlice, createListenerMiddleware, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { api } from './api';
import { clearSession, setToken, authReducer } from './authState';
import type { Filters, TimerInput } from './types';

const timerSlice = createSlice({
  name: 'timer',
  initialState: { projectId: '', description: '' } as TimerInput,
  reducers: { setTimerDraft: (_state, action: PayloadAction<TimerInput>) => action.payload },
  extraReducers: builder => builder.addCase(clearSession, () => ({ projectId: '', description: '' })),
});

const initialFilters: Filters = { projectId: '', from: '', to: '', search: '', sort: 'newest', page: 1 };
const analyticsSlice = createSlice({
  name: 'analytics',
  initialState: initialFilters,
  reducers: {
    setFilters: (state, action: PayloadAction<Partial<Omit<Filters, 'page'>>>) => {
      Object.assign(state, action.payload, { page: 1 });
    },
    setPage: (state, action: PayloadAction<number>) => { state.page = action.payload; },
    resetFilters: () => initialFilters,
  },
  extraReducers: builder => builder.addCase(clearSession, () => initialFilters),
});

const listener = createListenerMiddleware();
listener.startListening({
  actionCreator: clearSession,
  effect: (_action, { dispatch }) => {
    localStorage.removeItem('takt.session');
    dispatch(api.util.resetApiState());
  },
});
listener.startListening({
  actionCreator: setToken,
  effect: ({ payload }) => localStorage.setItem('takt.session', payload),
});

export const { setTimerDraft } = timerSlice.actions;
export const { setFilters, setPage, resetFilters } = analyticsSlice.actions;
export const store = configureStore({
  reducer: { auth: authReducer, timer: timerSlice.reducer, analytics: analyticsSlice.reducer,
    [api.reducerPath]: api.reducer },
  middleware: getDefault => getDefault().prepend(listener.middleware).concat(api.middleware),
});
export type RootState = ReturnType<typeof store.getState>;
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
