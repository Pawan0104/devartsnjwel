import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail } from 'lucide-react';
import { authApi } from '../api/endpoints.js';
import { toast } from '../store/uiSlice.js';
import { useDispatch } from 'react-redux';
import { errorMessage } from '../utils/format.js';
import { Button, Field, Input } from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const schema = z.object({ email: z.string().min(1, 'Enter your email').regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email') });

export default function ForgotPassword() {
  const dispatch = useDispatch();
  const location = useLocation();
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const submit = async (values) => {
    try {
      await authApi.forgotPassword(values.email);
      setSent(true);
      dispatch(toast({ message: 'If an account exists for that email, a reset link is on its way.' }));
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    }
  };

  return (
    <>
      <SEO title="Reset your password" description="Request a password reset link for your Devartsnjewels account." path="/forgot-password" noindex />
      <div className="container-aurelia py-16">
        <div className="mx-auto w-full max-w-md">
          <span className="grid h-12 w-12 place-items-center border border-line bg-white"><Mail className="h-5 w-5 text-gold" /></span>
          <h1 className="mt-7 text-4xl sm:text-5xl">Forgot your password?</h1>
          <p className="mt-4 text-sm leading-7 text-muted">Enter the email on your account. If we find a match, we’ll send a reset link that stays valid for 30 minutes.</p>
          {sent ? (
            <div className="mt-8 border border-line bg-white p-6">
              <p className="text-sm leading-7">If an account exists for that address, a reset link has been sent. Please check your inbox and spam folder.</p>
              <Link to="/login" state={location.state} className="btn-outline mt-6">Back to sign in</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(submit)} className="mt-8 space-y-6" noValidate>
              <Field label="Email" required error={errors.email?.message}><Input type="email" autoComplete="email" placeholder="your@email.com" {...register('email')} /></Field>
              <Button type="submit" loading={isSubmitting} className="w-full">Send reset link</Button>
            </form>
          )}
          <p className="mt-7 text-sm text-muted">Remembered it? <Link to="/login" state={location.state} className="link-underline text-ink">Sign in</Link></p>
        </div>
      </div>
    </>
  );
}
