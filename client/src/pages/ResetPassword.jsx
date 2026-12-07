import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { authApi } from '../api/endpoints.js';
import { toast } from '../store/uiSlice.js';
import { errorMessage } from '../utils/format.js';
import { Button, Field, Input } from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const schema = z.object({
  email: z.string().min(1, 'Enter your email').regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters').max(72),
  confirmPassword: z.string().min(1, 'Confirm your password'),
}).refine((data) => data.password === data.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export default function ResetPassword() {
  const { token } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });

  const submit = async (values) => {
    try {
      await authApi.resetPassword(token, values.email, values.password);
      setDone(true);
      dispatch(toast({ message: 'Password updated. Please sign in.' }));
      navigate('/login', { replace: true });
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    }
  };

  return (
    <>
      <SEO title="Choose a new password" description="Set a new password for your Devartsnjewels account." path={`/reset-password/${token}`} noindex />
      <div className="container-aurelia py-16">
        <div className="mx-auto w-full max-w-md">
          <span className="grid h-12 w-12 place-items-center border border-line bg-white"><LockKeyhole className="h-5 w-5 text-gold" /></span>
          <h1 className="mt-7 text-4xl sm:text-5xl">Choose a new password</h1>
          <p className="mt-4 text-sm leading-7 text-muted">Enter the email on your account and a new password of at least 8 characters.</p>
          {done ? <p className="mt-8 text-sm">Your password has been updated.</p> : (
            <form onSubmit={handleSubmit(submit)} className="mt-8 space-y-6" noValidate>
              <Field label="Email" required error={errors.email?.message}><Input type="email" autoComplete="email" placeholder="your@email.com" {...register('email')} /></Field>
              <Field label="New password" required error={errors.password?.message}>
                <div className="relative">
                  <Input type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 8 characters" className="pr-12" {...register('password')} />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <Field label="Confirm new password" required error={errors.confirmPassword?.message}><Input type={showPassword ? 'text' : 'password'} autoComplete="new-password" {...register('confirmPassword')} /></Field>
              <Button type="submit" loading={isSubmitting} className="w-full">Update password</Button>
            </form>
          )}
          <p className="mt-7 text-sm text-muted"><Link to="/login" className="link-underline text-ink">Back to sign in</Link></p>
        </div>
      </div>
    </>
  );
}
