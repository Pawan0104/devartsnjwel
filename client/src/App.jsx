import React, { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { useDispatch } from 'react-redux';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { Spinner, Toaster } from './components/ui.jsx';
import { loadUser } from './store/authSlice.js';

const Home = lazy(() => import('./pages/Home.jsx'));
const Shop = lazy(() => import('./pages/Shop.jsx'));
const Category = lazy(() => import('./pages/Category.jsx'));
const Collection = lazy(() => import('./pages/Collection.jsx'));
const ProductDetail = lazy(() => import('./pages/ProductDetail.jsx'));
const Search = lazy(() => import('./pages/Search.jsx'));
const Cart = lazy(() => import('./pages/Cart.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'));
const AccountLayout = lazy(() => import('./pages/account/AccountLayout.jsx'));
const Overview = lazy(() => import('./pages/account/Overview.jsx'));
const Orders = lazy(() => import('./pages/account/Orders.jsx'));
const OrderDetail = lazy(() => import('./pages/account/OrderDetail.jsx'));
const Addresses = lazy(() => import('./pages/account/Addresses.jsx'));
const Wishlist = lazy(() => import('./pages/account/Wishlist.jsx'));
const Returns = lazy(() => import('./pages/account/Returns.jsx'));
const Reviews = lazy(() => import('./pages/account/Reviews.jsx'));
const ContentPage = lazy(() => import('./pages/ContentPage.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const AdminLayout = lazy(() => import('./admin/AdminLayout.jsx'));
const AdminDashboard = lazy(() => import('./admin/Dashboard.jsx'));
const ResourcePage = lazy(() => import('./admin/ResourcePage.jsx'));
const AdminReports = lazy(() => import('./admin/Reports.jsx'));
const AdminSettings = lazy(() => import('./admin/Settings.jsx'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

function Loader() {
  return <div className="grid min-h-[55vh] place-items-center"><Spinner /></div>;
}

export default function App() {
  const dispatch = useDispatch();
  useEffect(() => { if (localStorage.getItem('aurelia_token')) dispatch(loadUser()); }, [dispatch]);

  return (
    <HelmetProvider>
      <ScrollToTop />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path=":resource" element={<ResourcePage />} />
          </Route>

          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="c/:slug" element={<Category />} />
            <Route path="collection/:slug" element={<Collection />} />
            <Route path="p/:slug" element={<ProductDetail />} />
            <Route path="search" element={<Search />} />
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="order/:id" element={<OrderConfirmation />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password/:token" element={<ResetPassword />} />

            <Route path="account" element={<ProtectedRoute><AccountLayout /></ProtectedRoute>}>
              <Route index element={<Overview />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:id" element={<OrderDetail />} />
              <Route path="addresses" element={<Addresses />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="returns" element={<Returns />} />
              <Route path="reviews" element={<Reviews />} />
            </Route>

            <Route path=":page" element={<ContentPage />} />
            <Route path="content/:key" element={<ContentPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </HelmetProvider>
  );
}
