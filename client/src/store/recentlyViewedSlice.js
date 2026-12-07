import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'aurelia_recently_viewed';
const read = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
};

const slice = createSlice({
  name: 'recentlyViewed',
  initialState: { items: read() },
  reducers: {
    viewProduct(state, action) {
      const item = action.payload;
      state.items = [item, ...state.items.filter((i) => i.slug !== item.slug)].slice(0, 12);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    },
    clearRecentlyViewed(state) {
      state.items = [];
      localStorage.removeItem(STORAGE_KEY);
    },
  },
});

export const { viewProduct, clearRecentlyViewed } = slice.actions;
export default slice.reducer;
