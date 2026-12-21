import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { clearSession } from './authState';
import type { Analytics, Filters, Project, ProjectInput, Session, Timer, TimerAction, TimerInput, User } from './types';

type AuthState = { auth: { token: string } };
const request = fetchBaseQuery({
  baseUrl: '/api',
  timeout: 15_000,
  prepareHeaders: (headers, { getState }) => {
    const { token } = (getState() as AuthState).auth;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, context, options) => {
  const { token } = (context.getState() as AuthState).auth;
  const result = await request(args, context, options);
  if (result.error?.status === 401 && token && token === (context.getState() as AuthState).auth.token) {
    context.dispatch(clearSession());
  }
  return result;
};

function withClockAnchor(timer: Omit<Timer, 'receivedAt'>): Timer {
  return { ...timer, receivedAt: performance.now() };
}

export const api = createApi({
  reducerPath: 'api', baseQuery, tagTypes: ['Account', 'Projects', 'Timer', 'Analytics'],
  endpoints: build => ({
    login: build.mutation<Session, { email: string; password: string }>({
      query: body => ({ url: '/auth/login', method: 'POST', body }),
    }),
    register: build.mutation<Session, { name: string; email: string; password: string }>({
      query: body => ({ url: '/auth/register', method: 'POST', body }),
    }),
    account: build.query<User, void>({ query: () => '/account', providesTags: ['Account'] }),
    updateAccount: build.mutation<User, Omit<User, 'id'>>({
      query: body => ({ url: '/account', method: 'PATCH', body }),
      invalidatesTags: (_result, error) => error ? [] : ['Account'],
    }),
    updatePassword: build.mutation<{ token: string }, { currentPassword: string; newPassword: string }>({
      query: body => ({ url: '/account/password', method: 'PATCH', body }),
    }),
    projects: build.query<Project[], void>({ query: () => '/projects', providesTags: ['Projects'] }),
    project: build.query<Project, string>({
      query: id => `/projects/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Projects', id }],
    }),
    createProject: build.mutation<Project, ProjectInput>({
      query: body => ({ url: '/projects', method: 'POST', body }),
      invalidatesTags: (_result, error) => error ? [] : ['Projects'],
    }),
    updateProject: build.mutation<Project, ProjectInput & { id: string }>({
      query: ({ id, ...body }) => ({ url: `/projects/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, error) => error ? [] : ['Projects', 'Analytics'],
    }),
    deleteProject: build.mutation<void, string>({
      query: id => ({ url: `/projects/${id}`, method: 'DELETE' }),
      invalidatesTags: (_result, error) => error ? [] : ['Projects', 'Analytics', 'Timer'],
    }),
    timer: build.query<Timer | null, void>({
      query: () => '/timer', providesTags: ['Timer'],
      transformResponse: (timer: Omit<Timer, 'receivedAt'> | null) => timer && withClockAnchor(timer),
    }),
    startTimer: build.mutation<Timer, TimerInput>({
      query: body => ({ url: '/timer', method: 'POST', body }),
      transformResponse: withClockAnchor,
      invalidatesTags: ['Timer'],
    }),
    changeTimer: build.mutation<Timer | null, { id: string; action: TimerAction; revision: number }>({
      query: ({ id, ...body }) => ({ url: `/timer/${id}`, method: 'PATCH', body }),
      transformResponse: (timer: Omit<Timer, 'receivedAt'> | null) => timer && withClockAnchor(timer),
      invalidatesTags: (_result, _error, { action }) => action === 'stop' ? ['Timer', 'Analytics'] : ['Timer'],
    }),
    analytics: build.query<Analytics, Filters>({
      query: filters => ({
        url: '/entries', params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '')),
      }),
      providesTags: ['Analytics'],
    }),
    deleteEntry: build.mutation<void, string>({
      query: id => ({ url: `/entries/${id}`, method: 'DELETE' }),
      invalidatesTags: (_result, error) => error ? [] : ['Analytics'],
    }),
  }),
});
