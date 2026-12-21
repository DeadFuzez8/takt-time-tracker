import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: { token: '' },
  reducers: {
    setToken: (state, action: PayloadAction<string>) => { state.token = action.payload; },
    clearSession: state => { state.token = ''; },
  },
});

export const { setToken, clearSession } = authSlice.actions;
export const authReducer = authSlice.reducer;
