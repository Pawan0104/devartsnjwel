import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cartApi } from '../api/endpoints.js';

const msg = (e) => e.response?.data?.error?.message || 'Request failed';

export const fetchCart = createAsyncThunk('cart/fetch', (_, { rejectWithValue }) => cartApi.get().catch((e) => rejectWithValue(msg(e))));
export const addToCart = createAsyncThunk('cart/add', (payload, { rejectWithValue }) => cartApi.add(payload.productId, payload.configuration, payload.quantity).catch((e) => rejectWithValue(msg(e))));
export const updateCartItem = createAsyncThunk('cart/update', ({ id, quantity }, { rejectWithValue }) => cartApi.update(id, quantity).catch((e) => rejectWithValue(msg(e))));
export const removeCartItem = createAsyncThunk('cart/remove', (id, { rejectWithValue }) => cartApi.remove(id).catch((e) => rejectWithValue(msg(e))));
export const applyCoupon = createAsyncThunk('cart/coupon', (code, { rejectWithValue }) => cartApi.applyCoupon(code).catch((e) => rejectWithValue(msg(e))));
export const removeCoupon = createAsyncThunk('cart/removeCoupon', (_, { rejectWithValue }) => cartApi.removeCoupon().catch((e) => rejectWithValue(msg(e))));

const slice = createSlice({
  name: 'cart',
  initialState: { items: [], pricing: null, coupon: null, itemCount: 0, status: 'idle', error: null, drawerOpen: false },
  reducers: {
    openCartDrawer(state) { state.drawerOpen = true; },
    closeCartDrawer(state) { state.drawerOpen = false; },
    clearCart(state) { state.items = []; state.itemCount = 0; state.pricing = null; state.coupon = null; },
  },
  extraReducers: (builder) => {
    const pending = (s) => { s.status = 'loading'; s.error = null; };
    const fulfilled = (s, a) => { s.status = 'idle'; Object.assign(s, a.payload); };
    const rejected = (s, a) => { s.status = 'error'; s.error = a.payload; };
    builder
      .addCase(fetchCart.pending, pending).addCase(fetchCart.fulfilled, fulfilled).addCase(fetchCart.rejected, rejected)
      .addCase(addToCart.pending, pending).addCase(addToCart.fulfilled, (s, a) => { fulfilled(s, a); s.drawerOpen = true; }).addCase(addToCart.rejected, rejected)
      .addCase(updateCartItem.pending, pending).addCase(updateCartItem.fulfilled, fulfilled).addCase(updateCartItem.rejected, rejected)
      .addCase(removeCartItem.pending, pending).addCase(removeCartItem.fulfilled, fulfilled).addCase(removeCartItem.rejected, rejected)
      .addCase(applyCoupon.pending, pending).addCase(applyCoupon.fulfilled, fulfilled).addCase(applyCoupon.rejected, rejected)
      .addCase(removeCoupon.fulfilled, fulfilled);
  },
});

export const { openCartDrawer, closeCartDrawer, clearCart } = slice.actions;
export default slice.reducer;
