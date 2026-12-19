import { configureStore } from '@reduxjs/toolkit';
import { loadDb, saveDb } from './persist';
import authReducer from './slices/authSlice';
import dbReducer from './slices/dbSlice';
import uiReducer from './slices/uiSlice';

export const makeStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
      db: dbReducer,
    },
    preloadedState: { db: loadDb() },
    // The data tables are large; skip the dev-only deep checks that walk them on every action.
    middleware: (getDefault) => getDefault({ immutableCheck: false, serializableCheck: false }),
  });

export const store = makeStore();

// Save the data after each change (batched to one write per frame).
let lastDb = store.getState().db;
let pending = false;
store.subscribe(() => {
  const db = store.getState().db;
  if (db === lastDb || pending) return;
  pending = true;
  queueMicrotask(() => {
    pending = false;
    lastDb = store.getState().db;
    saveDb(lastDb);
  });
});

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
