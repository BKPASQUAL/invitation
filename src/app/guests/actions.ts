'use server';

import { cookies } from 'next/headers';
import { checkLogin, makeSession, readSession, SESSION_COOKIE, SESSION_DAYS } from '@/lib/adminAuth';
import { changeGuests, readGuests } from '@/lib/guestStore';
import { MAX_NAME, MAX_WISHES, type Guest, type Reply } from '@/lib/guestTypes';

/* ---------- Login ---------- */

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

/* ---------- Guest list (only for logged-in users) ---------- */

async function signedInUser() {
  const user = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) throw new Error('Please log in again.');
  return user;
}

const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const nameOf = (v: unknown) => text(v, MAX_NAME);
const phoneOf = (v: unknown) => text(v, 30);

const sent = (g: Guest, user: string): Guest => ({
  ...g,
  sentAt: Date.now(),
  sentBy: user,
  sentTimes: (g.sentTimes ?? 0) + 1,
});

export async function loadGuests() {
  await signedInUser();
  return readGuests();
}

export async function addGuest(input: { name: string; phone: string; send?: boolean }) {
  const user = await signedInUser();
  const name = nameOf(input.name);
  if (!name) throw new Error('Please type a name.');
  let guest: Guest = { id: crypto.randomUUID(), name, phone: phoneOf(input.phone), addedBy: user };
  if (input.send) guest = sent(guest, user);
  const guests = await changeGuests((list) => [guest, ...list]);
  return { guests, guest };
}

export async function editGuest(id: string, input: { name: string; phone: string }) {
  await signedInUser();
  const name = nameOf(input.name);
  if (!name) throw new Error('Please type a name.');
  return changeGuests((list) => list.map((g) => (g.id === id ? { ...g, name, phone: phoneOf(input.phone) } : g)));
}

export async function markGuestSent(id: string) {
  const user = await signedInUser();
  return changeGuests((list) => list.map((g) => (g.id === id ? sent(g, user) : g)));
}

export async function markGuestNotSent(id: string) {
  await signedInUser();
  return changeGuests((list) =>
    list.map((g) => (g.id === id ? { ...g, sentAt: undefined, sentBy: undefined, sentTimes: undefined } : g)),
  );
}

export async function removeGuest(id: string) {
  await signedInUser();
  return changeGuests((list) => list.filter((g) => g.id !== id));
}

const replyOf = (r: Partial<Reply> | undefined): Reply | undefined =>
  r && typeof r.attending === 'boolean'
    ? {
        attending: r.attending,
        message: text(r.message, MAX_WISHES) || undefined,
        name: nameOf(r.name) || undefined,
        at: Number(r.at) > 0 ? Number(r.at) : Date.now(),
      }
    : undefined;

// Adds guests from a downloaded CSV or from the old browser-only list. Names already on the list are skipped.
export async function importGuests(input: Partial<Guest>[]) {
  const user = await signedInUser();
  const incoming: Guest[] = (Array.isArray(input) ? input : [])
    .slice(0, 2000)
    .map((g) => {
      const sentAt = Number(g.sentAt);
      const has = Number.isFinite(sentAt) && sentAt > 0;
      return {
        id: crypto.randomUUID(),
        name: nameOf(g.name),
        phone: phoneOf(g.phone),
        addedBy: text(g.addedBy, 30) || user,
        sentAt: has ? sentAt : undefined,
        sentBy: has ? text(g.sentBy, 30) || undefined : undefined,
        sentTimes: has ? Math.max(1, Math.min(999, Number(g.sentTimes) || 1)) : undefined,
        reply: replyOf(g.reply),
      };
    })
    .filter((g) => g.name);

  return changeGuests((list) => {
    const known = new Set(list.map((g) => g.name.toLowerCase()));
    const fresh = incoming.filter((g) => {
      const key = g.name.toLowerCase();
      if (known.has(key)) return false;
      known.add(key);
      return true;
    });
    return [...list, ...fresh];
  });
}
