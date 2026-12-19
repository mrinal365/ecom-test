import { createSlice } from '@reduxjs/toolkit';

export interface UiState {
  /** Sidebar drawer on small screens. */
  isSidebarOpen: boolean;
}

const initialState: UiState = {
  isSidebarOpen: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    openSidebar: (state) => {
      state.isSidebarOpen = true;
    },
    closeSidebar: (state) => {
      state.isSidebarOpen = false;
    },
  },
});

export const { openSidebar, closeSidebar } = uiSlice.actions;
export default uiSlice.reducer;
