import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { registerUser } from '../store/authSlice.js';
import { toast } from '../store/uiSlice.js';
import { errorMessage } from '../utils/format.js';
import { Button, Field, Input } from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const schema = z.object({
  name: z.string().min(2, 'Enter your name').max(80),
  email: z.string().min(1, 'Enter your email').regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email'),
  phone: z.string().refine((v) => !v || (v.length >= 8 && v.length <= 20), 'Enter a valid phone number'),
  password: z.string().min(8, 'Use at least 8 characters').max(72),
  confirmPassword: z.string().min(1, 'Confirm your password'),
}).refine((data) => data.password === data.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const submit = async (values) => {
    const { confirmPassword: _confirmPassword, ...payload } = values;
    if (!payload.phone) delete payload.phone;
    try {
      await dispatch(registerUser(payload)).unwrap();
      dispatch(toast({ message: 'Your account is ready. Welcome to Devartsnjewels.' }));
      navigate(location.state?.from || '/account', { replace: true });
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    }
  };

  return (
    <>
      <SEO title="Create an account" description="Join Devartsnjewels to save favourites and track orders." path="/register" noindex />
      <div className="container-aurelia py-14">
        <div className="mx-auto w-full max-w-xl">
          <p className="eyebrow mb-3">Join the atelier</p>
          <h1 className="text-4xl sm:text-5xl">Create your account</h1>
          <p className="mt-4 text-sm leading-7 text-muted">Keep your wishlist, addresses and order history in one place.</p>
          <form onSubmit={handleSubmit(submit)} className="mt-9 space-y-6" noValidate>
            <Field label="Full name" required error={errors.name?.message}>
              <Input autoComplete="name" placeholder="Your name" {...register('name')} />
            </Field>
            <Field label="Email" required error={errors.email?.message}>
              <Input type="email" autoComplete="email" placeholder="your@email.com" {...register('email')} />
            </Field>
            <Field label="Phone (optional)" error={errors.phone?.message}>
              <Input type="tel" autoComplete="tel" placeholder="+91 98765 43210" {...register('phone')} />
            </Field>
            <Field label="Password" required hint="At least 8 characters" error={errors.password?.message}>
              <div className="relative">
                <Input type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Create a password" className="pr-12" {...register('password')} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Field label="Confirm password" required error={errors.confirmPassword?.message}>
              <Input type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Repeat your password" {...register('confirmPassword')} />
            </Field>
            <Button type="submit" loading={isSubmitting} className="w-full">Create account</Button>
          </form>
          <p className="mt-7 text-sm text-muted">Already have an account? <Link to="/login" state={location.state} className="link-underline text-ink">Sign in</Link></p>
        </div>
      </div>
    </>
  );
}
