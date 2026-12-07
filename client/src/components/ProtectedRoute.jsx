import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loadUser } from '../store/authSlice.js';
import { Spinner } from './ui.jsx';

export function ProtectedRoute({ adminOnly = false }) {
  const dispatch = useDispatch();
  const location = useLocation();
  const { user, status } = useSelector((s) => s.auth);
  const token = localStorage.getItem('aurelia_token');

  useEffect(() => {
    if (token && !user && status !== 'loading') dispatch(loadUser());
  }, [dispatch, token, user, status]);

  if (token && !user) return <div className="grid min-h-[60vh] place-items-center"><Spinner /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname, admin: adminOnly }} replace />;
  if (adminOnly && !['admin', 'superadmin', 'staff'].includes(user.role)) return <Navigate to="/account" replace />;
  return <Outlet />;
}
