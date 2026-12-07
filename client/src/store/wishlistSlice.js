import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { userApi } from '../api/endpoints.js';

export const fetchWishlist = createAsyncThunk('wishlist/fetch', (_, { rejectWithValue }) => userApi.wishlist().catch((e) => rejectWithValue(e.response?.data?.error?.message)));
export const toggleWishlist = createAsyncThunk('wishlist/toggle', async (productId, { dispatch, rejectWithValue }) => {
  try {
    const result = await userApi.toggleWishlist(productId);
    await dispatch(fetchWishlist()).unwrap();
    return result;
  } catch (e) { return rejectWithValue(e.response?.data?.error?.message || 'Please sign in to save items'); }
});

const slice = createSlice({
  name: 'wishlist',
  initialState: { items: [], status: 'idle', error: null },
  reducers: {
    clearWishlist(state) { state.items = []; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.fulfilled, (s, a) => { s.items = a.payload; s.status = 'idle'; })
      .addCase(fetchWishlist.rejected, (s) => { s.status = 'error'; })
      .addCase(toggleWishlist.rejected, (s, a) => { s.error = a.payload; });
  },
});

export const { clearWishlist } = slice.actions;
export default slice.reducer;
