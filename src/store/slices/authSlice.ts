import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { User } from '@/lib/types';

/**
 * `checking`  → restoring the session from the refresh cookie (first paint)
 * `signedIn`  → an admin is signed in
 * `signedOut` → no session, or it expired; the guard sends the admin to /login
 */
export type AuthStatus = 'checking' | 'signedIn' | 'signedOut';

export interface AuthState {
  user: User | null;
  status: AuthStatus;
  /** Why the last session ended, shown once on the login page. */
  notice: string | null;
}

const initialState: AuthState = {
  user: null,
  status: 'checking',
  notice: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      state.status = 'signedIn';
      state.notice = null;
    },
    signedOut: (state, action: PayloadAction<string | undefined>) => {
      state.user = null;
      state.status = 'signedOut';
      state.notice = action.payload ?? null;
    },
    userUpdated: (state, action: PayloadAction<User>) => {
      if (state.user?.id === action.payload.id) state.user = action.payload;
    },
    noticeShown: (state) => {
      state.notice = null;
    },
  },
});

export const { signedIn, signedOut, userUpdated, noticeShown } = authSlice.actions;
export default authSlice.reducer;
