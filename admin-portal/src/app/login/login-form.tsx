'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { z } from 'zod';
import type { Messages } from '@/lib/i18n';

const credentialsSchema = z.object({
  email: z.string().trim().min(3).max(254).email(),
  password: z.string().min(1).max(256),
});

type Status = 'idle' | 'submitting' | 'error';

export function LoginForm({ messages }: { messages: Messages }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [errorText, setErrorText] = useState<string | null>(null);
  const m = messages.login;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = credentialsSchema.safeParse({ email, password });
    if (!parsed.success) {
      setStatus('error');
      setErrorText(m.invalidInput);
      return;
    }
    setStatus('submitting');
    setErrorText(null);
    try {
      const res = await fetch('/admin/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      if (res.ok) {
        router.replace('/');
        router.refresh();
        return;
      }
      setStatus('error');
      setErrorText(res.status === 429 ? m.tooMany : m.invalidCredentials);
      setPassword('');
    } catch {
      setStatus('error');
      setErrorText(m.network);
    }
  };

  const busy = status === 'submitting';

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-describedby={errorText ? 'login-error' : undefined}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-email" className="text-sm font-medium text-foreground">
          {m.email}
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          spellCheck={false}
          placeholder={m.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
          className="h-11 rounded-lg border border-border bg-surface px-3 text-foreground placeholder:text-muted"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-password" className="text-sm font-medium text-foreground">
          {m.password}
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
            className="h-11 w-full rounded-lg border border-border bg-surface ps-3 pe-11 text-foreground"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            aria-label={showPassword ? m.hide : m.show}
            className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-muted hover:text-foreground"
          >
            {showPassword ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div role="alert" aria-live="assertive" id="login-error" className="min-h-5 text-sm text-danger">
        {errorText}
      </div>

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {busy ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
        {busy ? m.submitting : m.submit}
      </button>
    </form>
  );
}
