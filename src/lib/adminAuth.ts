import { createHmac, timingSafeEqual } from 'node:crypto';

// Login for the guest list page (/guests). Server-only: never import this in a client file.
// Change the user name or password here, or set ADMIN_PASSWORD on the server.
export const ADMIN_USERS = [{ name: 'Chandula', password: process.env.ADMIN_PASSWORD || 'Navod' }] as const;

export const SESSION_COOKIE = 'guest-admin';
export const SESSION_DAYS = 30;

// Set ADMIN_SECRET on the server so the login cookie can't be faked.
const SECRET = process.env.ADMIN_SECRET || 'chandula-navod-wedding-2027-change-me';

const sign = (value: string) => createHmac('sha256', SECRET).update(value).digest('base64url');

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export const checkLogin = (name: string, password: string) => {
  const user = ADMIN_USERS.find((u) => u.name.toLowerCase() === name.trim().toLowerCase());
  return user && same(user.password, password) ? user.name : null;
};

// Cookie value: name.expiry.signature
export const makeSession = (name: string) => {
  const value = `${name}.${Date.now() + SESSION_DAYS * 864e5}`;
  return `${value}.${sign(value)}`;
};

export const readSession = (cookie: string | undefined) => {
  const [name, expires, sig] = cookie?.split('.') ?? [];
  if (!name || !expires || !sig) return null;
  if (!same(sig, sign(`${name}.${expires}`)) || Number(expires) < Date.now()) return null;
  return ADMIN_USERS.some((u) => u.name === name) ? name : null;
};
