import { createSlice } from '@reduxjs/toolkit';

let toastId = 0;

const slice = createSlice({
  name: 'ui',
  initialState: { toasts: [], mobileMenuOpen: false, filterDrawerOpen: false },
  reducers: {
    toast(state, action) {
      state.toasts.push({ id: ++toastId, type: action.payload.type || 'success', message: action.payload.message });
    },
    dismissToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    setMobileMenu(state, action) { state.mobileMenuOpen = action.payload; },
    setFilterDrawer(state, action) { state.filterDrawerOpen = action.payload; },
  },
});

export const { toast, dismissToast, setMobileMenu, setFilterDrawer } = slice.actions;
export default slice.reducer;
