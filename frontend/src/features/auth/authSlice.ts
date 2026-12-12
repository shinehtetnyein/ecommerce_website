import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { setAuthToken } from '../../services/storage/tokenStorage';
import type { AdminUser, User } from '../../types';
import { authService } from './services/authService';
import type { AuthState } from './types';

const initialState: AuthState = {
  user: null,
  authLoading: true,
  admin: null,
  adminLoading: false,
};

export const fetchCurrentUser = createAsyncThunk('auth/fetchCurrentUser', async () => {
  try {
    const data = await authService.me();
    return data.user;
  } catch {
    return null;
  }
});

export const logoutCurrentUser = createAsyncThunk('auth/logoutCurrentUser', async () => {
  await authService.logout();
  setAuthToken(null);
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User | null>) {
      state.user = action.payload;
      state.authLoading = false;
    },
    setAuthLoading(state, action: PayloadAction<boolean>) {
      state.authLoading = action.payload;
    },
    setAdmin(state, action: PayloadAction<AdminUser | null>) {
      state.admin = action.payload
        ? { ...action.payload, permissions: [...action.payload.permissions] }
        : null;
      state.adminLoading = false;
    },
    setAdminLoading(state, action: PayloadAction<boolean>) {
      state.adminLoading = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.authLoading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.authLoading = false;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.authLoading = false;
      })
      .addCase(logoutCurrentUser.fulfilled, (state) => {
        state.user = null;
        state.authLoading = false;
      });
  },
});

export const { setUser, setAuthLoading, setAdmin, setAdminLoading } = authSlice.actions;
export default authSlice.reducer;
