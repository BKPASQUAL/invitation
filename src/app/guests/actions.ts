'use server';

import { cookies } from 'next/headers';
import { checkLogin, makeSession, SESSION_COOKIE, SESSION_DAYS } from '@/lib/adminAuth';

export type LoginState = { error?: string } | undefined;

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const user = checkLogin(String(form.get('name') ?? ''), String(form.get('password') ?? ''));
  if (!user) return { error: 'Wrong user name or password. Please try again.' };

  (await cookies()).set(SESSION_COOKIE, makeSession(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/guests',
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function logout() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: '/guests' });
}
