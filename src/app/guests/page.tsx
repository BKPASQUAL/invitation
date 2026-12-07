import { cookies } from 'next/headers';
import { readSession, SESSION_COOKIE } from '@/lib/adminAuth';
import { GuestManager } from './GuestManager';
import { LoginForm } from './LoginForm';

// Guest list manager. Login: user name Chandula, password Navod (set in src/lib/adminAuth.ts).
export default async function GuestsPage() {
  const user = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  return user ? <GuestManager user={user} /> : <LoginForm />;
}
