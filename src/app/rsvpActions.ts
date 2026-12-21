'use server';

import { nameToSlug } from '@/lib/guestLink';
import { changeGuests } from '@/lib/guestStore';
import { MAX_NAME, MAX_WISHES, type Guest, type Reply } from '@/lib/guestTypes';

// Anyone with an invitation can call this (guests don't log in), so it only ever saves a reply
// and never sends back anything from the guest list.

const RSVP_FORM = 'RSVP form';
// Stops someone filling the list with made-up names
const MAX_UNLISTED = 300;

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const key = (name: string) => nameToSlug(name).toLowerCase();

// linkName is the name in the guest's link (/Bawantha), name is what they typed in the form.
export async function saveReply(input: { linkName: string; name: string; attending: boolean; message: string }): Promise<{ ok: boolean }> {
  const linkName = text(input?.linkName, MAX_NAME);
  const name = text(input?.name, MAX_NAME);
  if (!name || typeof input.attending !== 'boolean') return { ok: false };

  const reply: Reply = { attending: input.attending, message: text(input.message, MAX_WISHES) || undefined, at: Date.now() };

  try {
    await changeGuests((list) => {
      const find = (n: string) => (n ? list.find((g) => key(g.name) === key(n)) : undefined);
      const guest = find(linkName) ?? find(name);
      if (guest) {
        // Keep the typed name when it's different, e.g. "Bawantha & family"
        const saved: Reply = { ...reply, name: key(name) === key(guest.name) ? undefined : name };
        return list.map((g) => (g === guest ? { ...g, reply: saved } : g));
      }
      // Not on the list (e.g. opened a forwarded link): add them, so no reply is lost
      if (list.filter((g) => g.addedBy === RSVP_FORM).length >= MAX_UNLISTED) throw new Error('Too many replies from people not on the list.');
      const added: Guest = { id: crypto.randomUUID(), name, phone: '', addedBy: RSVP_FORM, reply };
      return [added, ...list];
    });
    return { ok: true };
  } catch (e) {
    console.error('RSVP could not be saved', e);
    return { ok: false };
  }
}
