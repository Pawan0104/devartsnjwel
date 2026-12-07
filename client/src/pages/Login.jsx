import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Gem } from 'lucide-react';
import { loginUser } from '../store/authSlice.js';
import { toast } from '../store/uiSlice.js';
import { errorMessage } from '../utils/format.js';
import { Button, Field, Input } from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const schema = z.object({
  email: z.string().min(1, 'Enter your email').regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
});

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  const submit = async (values) => {
    try {
      await dispatch(loginUser(values)).unwrap();
      dispatch(toast({ message: 'Welcome back to Devartsnjewels.' }));
      navigate(location.state?.from || '/account', { replace: true });
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    }
  };

  return (
    <>
      <SEO title="Sign in" description="Sign in to your Devartsnjewels account." path="/login" noindex />
      <div className="container-aurelia grid min-h-[70vh] items-center gap-12 py-14 lg:grid-cols-2">
        <div className="hidden bg-[#F3EDE4] p-12 lg:block">
          <Gem className="h-10 w-10 text-gold" strokeWidth={1.1} />
          <h2 className="mt-10 text-4xl leading-tight">Your pieces, your story.</h2>
          <p className="mt-5 max-w-sm text-sm leading-8 text-muted">Save your favourites, track orders and keep your addresses ready for the next special piece.</p>
        </div>
        <div className="mx-auto w-full max-w-md">
          <p className="eyebrow mb-3">Welcome back</p>
          <h1 className="text-4xl sm:text-5xl">Sign in</h1>
          <form onSubmit={handleSubmit(submit)} className="mt-9 space-y-6" noValidate>
            <Field label="Email" required error={errors.email?.message}>
              <Input type="email" autoComplete="email" placeholder="your@email.com" {...register('email')} />
            </Field>
            <Field label="Password" required error={errors.password?.message}>
              <div className="relative">
                <Input type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" className="pr-12" {...register('password')} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <div className="flex items-center justify-between text-xs">
              <Link to="/forgot-password" state={{ from: location.state?.from }} className="link-underline text-muted">Forgot your password?</Link>
            </div>
            <Button type="submit" loading={isSubmitting} className="w-full">Sign in</Button>
          </form>
          <p className="mt-7 text-sm text-muted">New to Devartsnjewels? <Link to="/register" state={location.state} className="link-underline text-ink">Create an account</Link></p>
          <p className="mt-3 text-sm text-muted">Just browsing? <Link to="/shop" className="link-underline text-ink">Explore the collection</Link></p>
        </div>
      </div>
    </>
  );
}
