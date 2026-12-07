import { cookies } from 'next/headers';
import { readSession, SESSION_COOKIE } from '@/lib/adminAuth';
import { readGuests } from '@/lib/guestStore';
import type { Guest } from '@/lib/guestTypes';
import { GuestManager } from './GuestManager';
import { LoginForm } from './LoginForm';

// Guest list manager. Login: user name Chandula, password Navod (set in src/lib/adminAuth.ts).
// The list itself is saved as a JSON file (see src/lib/guestStore.ts).
export default async function GuestsPage() {
  const user = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) return <LoginForm />;

  let guests: Guest[] = [];
  let storageError = '';
  try {
    guests = await readGuests();
  } catch (e) {
    storageError = e instanceof Error ? e.message : 'The guest list could not be loaded.';
  }
  return <GuestManager user={user} initialGuests={guests} storageError={storageError} />;
}
