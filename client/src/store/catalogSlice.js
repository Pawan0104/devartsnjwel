import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { catalogApi } from '../api/endpoints.js';

export const loadNavigation = createAsyncThunk('catalog/nav', () => catalogApi.nav());
export const loadPublicSettings = createAsyncThunk('catalog/settings', () => catalogApi.settings());

const slice = createSlice({
  name: 'catalog',
  initialState: { nav: null, settings: null, filters: {}, searchOpen: false },
  reducers: {
    setFilters(state, action) { state.filters = { ...state.filters, ...action.payload }; },
    clearFilters(state) { state.filters = {}; },
    setSearchOpen(state, action) { state.searchOpen = action.payload; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadNavigation.fulfilled, (s, a) => { s.nav = a.payload; })
      .addCase(loadPublicSettings.fulfilled, (s, a) => { s.settings = a.payload; });
  },
});

export const { setFilters, clearFilters, setSearchOpen } = slice.actions;
export default slice.reducer;
