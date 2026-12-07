import { configureStore } from '@reduxjs/toolkit';
import auth from './authSlice.js';
import cart from './cartSlice.js';
import wishlist from './wishlistSlice.js';
import catalog from './catalogSlice.js';
import ui from './uiSlice.js';
import recentlyViewed from './recentlyViewedSlice.js';

export const store = configureStore({
  reducer: { auth, cart, wishlist, catalog, ui, recentlyViewed },
  middleware: (getDefault) => getDefault({ serializableCheck: { ignoredActions: ['wishlist/toggle/fulfilled'] } }),
});
