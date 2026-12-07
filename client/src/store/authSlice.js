import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../api/endpoints.js';

export const loginUser = createAsyncThunk('auth/login', (data, { rejectWithValue }) => authApi.login(data).catch((e) => rejectWithValue(e.response?.data?.error?.message || 'Login failed')));
export const registerUser = createAsyncThunk('auth/register', (data, { rejectWithValue }) => authApi.register(data).catch((e) => rejectWithValue(e.response?.data?.error?.message || 'Registration failed')));
export const loadUser = createAsyncThunk('auth/me', (_, { rejectWithValue }) => authApi.me().catch((e) => rejectWithValue(e.response?.data?.error?.message || 'Session expired')));
export const logoutUser = createAsyncThunk('auth/logout', () => authApi.logout().catch(() => null));

const slice = createSlice({
  name: 'auth',
  initialState: { user: null, status: 'idle', error: null },
  reducers: {
    setUser(state, action) { state.user = action.payload; },
    clearError(state) { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (s) => { s.status = 'loading'; s.error = null; })
      .addCase(loginUser.fulfilled, (s, a) => { s.status = 'authenticated'; s.user = a.payload.user; })
      .addCase(loginUser.rejected, (s, a) => { s.status = 'error'; s.error = a.payload; })
      .addCase(registerUser.pending, (s) => { s.status = 'loading'; s.error = null; })
      .addCase(registerUser.fulfilled, (s, a) => { s.status = 'authenticated'; s.user = a.payload.user; })
      .addCase(registerUser.rejected, (s, a) => { s.status = 'error'; s.error = a.payload; })
      .addCase(loadUser.pending, (s) => { s.status = 'loading'; })
      .addCase(loadUser.fulfilled, (s, a) => { s.status = 'authenticated'; s.user = a.payload; })
      .addCase(loadUser.rejected, (s) => { s.status = 'guest'; s.user = null; })
      .addCase(logoutUser.fulfilled, (s) => { s.status = 'guest'; s.user = null; });
  },
});

export const { setUser, clearError } = slice.actions;
export default slice.reducer;
