'use client';

import React, { useActionState } from 'react';
import { Heart, Loader2, LockKeyhole, UserRound } from 'lucide-react';
import { buttonSolid, FallingHearts } from '@/components/ui';
import { CoupleArt } from '@/components/CoupleArt';
import { login } from './actions';

const input =
  'w-full rounded-xl border border-blush-200 bg-white py-3 pl-11 pr-4 text-ink outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-100';
const icon = 'pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-blush-400';

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-linear-to-b from-blush-100 via-white to-blush-100 px-4 py-12">
      <FallingHearts className="absolute" />

      <form
        action={action}
        className="relative z-40 w-full max-w-sm rounded-[2rem] border border-blush-200 bg-white/90 p-7 text-center shadow-2xl shadow-blush-200 backdrop-blur"
      >
        <div className="soft-float mx-auto -mt-2 h-32 w-28">
          <CoupleArt />
        </div>
        <p className="mt-2 text-[11px] uppercase tracking-[0.35em] text-blush-500">Guest list</p>
        <h1 className="mt-1 font-script text-4xl text-ink">Welcome back</h1>
        <p className="mt-1 text-sm text-ink-soft">Log in to send your invitations</p>

        <label className="mt-6 block text-left text-xs tracking-wider text-ink-soft">
          User name
          <div className="relative mt-1.5">
            <UserRound className={icon} />
            <input name="name" required autoComplete="username" autoCapitalize="words" className={input} />
          </div>
        </label>

        <label className="mt-4 block text-left text-xs tracking-wider text-ink-soft">
          Password
          <div className="relative mt-1.5">
            <LockKeyhole className={icon} />
            <input type="password" name="password" required autoComplete="current-password" className={input} />
          </div>
        </label>

        {state?.error && <p className="mt-3 text-sm text-blush-600" role="alert">{state.error}</p>}

        <button type="submit" disabled={pending} className={`${buttonSolid} mt-6 w-full disabled:opacity-60`}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4 fill-current" />}
          Open guest list
        </button>
      </form>
    </main>
  );
}
