'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  Download,
  Eye,
  Heart,
  ImageIcon,
  Loader2,
  LogOut,
  Pencil,
  RotateCcw,
  Search,
  Send,
  Share2,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { wedding } from '@/data/wedding';
import { buttonOutline, buttonSolid, FallingHearts } from '@/components/ui';
import { CoupleArt } from '@/components/CoupleArt';
import { drawInviteCard } from '@/lib/inviteCard';
import { guestPath } from '@/lib/guestLink';
import type { Guest } from '@/lib/guestTypes';
import {
  addGuest,
  editGuest,
  importGuests,
  loadGuests,
  logout,
  markGuestNotSent,
  markGuestSent,
  removeGuest,
} from './actions';

// The guest list is saved on the server as a JSON file, so it's the same on every device.

type Filter = 'all' | 'todo' | 'sent' | 'yes' | 'no' | 'waiting';

const inFilter: Record<Filter, (g: Guest) => boolean> = {
  all: () => true,
  todo: (g) => !g.sentAt,
  sent: (g) => !!g.sentAt,
  yes: (g) => g.reply?.attending === true,
  no: (g) => g.reply?.attending === false,
  waiting: (g) => !g.reply,
};

const SAVE_ERROR = 'Could not save. Please check your internet and try again. If it keeps happening, log out and log in again.';

/* ---------- The old browser-only list (before the list was saved online) ---------- */

const OLD_KEY = 'invite-guest-list';
const OLD_EVENT = 'old-guest-list-change';

const subscribeOld = (cb: () => void) => {
  window.addEventListener(OLD_EVENT, cb);
  return () => window.removeEventListener(OLD_EVENT, cb);
};

const readOldRaw = () => {
  try {
    return localStorage.getItem(OLD_KEY) ?? '[]';
  } catch {
    return '[]';
  }
};

const clearOld = () => {
  try {
    localStorage.removeItem(OLD_KEY);
  } catch {
    // Nothing to clear
  }
  window.dispatchEvent(new Event(OLD_EVENT));
};

const parseOld = (raw: string): Guest[] => {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((g) => g && typeof g.name === 'string') : [];
  } catch {
    return [];
  }
};

const noSubscribe = () => () => {};

// Only call in the browser (clicks), never while rendering
const linkFor = (g: Guest) => `${window.location.origin}${guestPath(g.name)}`;

const messageFor = (g: Guest) =>
  `Dear ${g.name},\n\nWith great joy, we invite you to be a part of our special day.\n\nKindly find your invitation through the link below.\n\n${linkFor(g)}\n\n${wedding.bride.name} & ${wedding.groom.name}`;

// WhatsApp needs digits with country code, e.g. 0771234567 -> 94771234567
const waNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
};

// Not wa.me: that short link turns emoji (the heart) into a broken character
const waUrl = (g: Guest) =>
  `https://api.whatsapp.com/send?${g.phone ? `phone=${waNumber(g.phone)}&` : ''}text=${encodeURIComponent(messageFor(g))}`;

// WhatsApp opens in this same tab: pop-up blockers and ad-block extensions can stop new tabs,
// but never this. On phones the WhatsApp app opens; on computers press Back to return to the list.
const openWhatsApp = (g: Guest) => {
  window.location.href = waUrl(g);
};

// Props for a "send on WhatsApp" link: first saves "sent", then opens WhatsApp.
// The address is filled in once the page runs in the browser (inBrowser).
const waLink = (g: Guest, inBrowser: boolean, beforeOpen: () => Promise<unknown>) => ({
  href: inBrowser ? waUrl(g) : undefined,
  rel: 'noreferrer',
  onClick: async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    await beforeOpen();
    openWhatsApp(g);
  },
});

const fileName = (g: Guest) =>
  `invitation-${g.name.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'guest'}.png`;

const downloadBlob = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

// Guests type names and wishes themselves: keep each on one line, and stop a spreadsheet
// from running text that starts like a formula
const typedText = (v: string) => v.replace(/\s*[\r\n]+\s*/g, ' ').replace(/^(?=[=+\-@])/, "'");

const shortDate = (t: number) =>
  new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const field =
  'w-full rounded-xl border border-blush-200 bg-white px-4 py-3 text-ink outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-100';
const iconBtn =
  'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-blush-200 bg-white text-ink transition hover:-translate-y-0.5 hover:bg-blush-50 hover:shadow-sm';
const waBtn =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-white shadow-md transition hover:-translate-y-0.5';

/* ---------- Small pieces ---------- */

const Modal: React.FC<{ label: string; onClose: () => void; children: React.ReactNode }> = ({ label, onClose, children }) => {
  // Esc closes the window
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div
        className="relative flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-ink shadow"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>
  );
};

// Asks before taking a guest off the list
const ConfirmRemove: React.FC<{ guest: Guest; saving: boolean; onConfirm: () => void; onClose: () => void }> = ({
  guest,
  saving,
  onConfirm,
  onClose,
}) => (
  <Modal label={`Remove ${guest.name}?`} onClose={onClose}>
    <div className="p-7 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blush-100 ring-8 ring-blush-50">
        <Trash2 className="h-7 w-7 text-blush-600" />
      </div>
      <h2 className="mt-5 font-script text-4xl text-ink">Remove guest?</h2>
      <p className="mt-2 text-sm text-ink-soft">
        <span className="font-serif text-lg text-ink">{guest.name}</span> will be taken off your guest list.
        {guest.sentAt && ' If they already have the link, it will still open.'}
        {guest.reply && ' Their reply will be removed too.'}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" autoFocus onClick={onClose} className={buttonOutline}>
          <Heart className="h-4 w-4 text-blush-500" /> Keep
        </button>
        <button type="button" onClick={onConfirm} disabled={saving} className={`${buttonSolid} disabled:opacity-60`}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Remove
        </button>
      </div>
    </div>
  </Modal>
);

const Stat: React.FC<{ label: string; value: number; tone: string }> = ({ label, value, tone }) => (
  <div className="rounded-2xl border border-blush-200 bg-white/80 px-4 py-3 text-center shadow-sm backdrop-blur">
    <p className={`font-serif text-3xl ${tone}`}>{value}</p>
    <p className="text-[10px] uppercase tracking-[0.2em] text-ink-soft">{label}</p>
  </div>
);

const Avatar: React.FC<{ name: string }> = ({ name }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blush-200 to-blush-400 font-serif text-lg text-white shadow-sm">
    {name.trim()[0]?.toUpperCase() ?? '?'}
  </span>
);

const StatusPill: React.FC<{ g: Guest }> = ({ g }) =>
  g.sentAt ? (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-medium text-green-700 ring-1 ring-green-200"
      title={`Sent ${shortDate(g.sentAt)}${g.sentBy ? ` by ${g.sentBy}` : ''}`}
    >
      <CheckCheck className="h-3.5 w-3.5" /> Sent{(g.sentTimes ?? 1) > 1 ? ` ×${g.sentTimes}` : ''}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
      <Heart className="h-3 w-3" /> To send
    </span>
  );

// What the guest answered on the invitation
const ReplyPill: React.FC<{ g: Guest }> = ({ g }) => {
  if (!g.reply) return <span className="whitespace-nowrap text-[11px] text-ink-soft">No reply yet</span>;
  const yes = g.reply.attending;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ${
        yes ? 'bg-green-50 text-green-700 ring-green-200' : 'bg-red-50 text-red-700 ring-red-200'
      }`}
    >
      {yes ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />} {yes ? 'Coming' : 'Not coming'}
    </span>
  );
};

const ReplyDetails: React.FC<{ g: Guest }> = ({ g }) =>
  g.reply ? (
    <div className="mt-1 space-y-1 text-[11px] text-ink-soft">
      <p>{shortDate(g.reply.at)}</p>
      {g.reply.name && <p className="wrap-anywhere">Replied as {g.reply.name}</p>}
      {g.reply.message && <p className="whitespace-pre-line wrap-anywhere text-xs text-ink">“{g.reply.message}”</p>}
    </div>
  ) : null;

/* ---------- Card preview & share ---------- */

const CardDialog: React.FC<{ guest: Guest; blob: Blob | null; onClose: () => void; onSent: () => Promise<unknown> }> = ({
  guest,
  blob,
  onClose,
  onSent,
}) => {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : ''), [blob]);
  const [note, setNote] = useState('');

  const share = async () => {
    if (!blob) return;
    const file = new File([blob], fileName(guest), { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: messageFor(guest) });
        await onSent();
      } catch {
        // Share cancelled
      }
    } else {
      // Computers usually can't share pictures to WhatsApp directly
      downloadBlob(blob, fileName(guest));
      setNote('The card was downloaded. Attach it in the WhatsApp chat that opens now.');
      await onSent();
      openWhatsApp(guest);
    }
  };

  return (
    <Modal label={`Invitation card for ${guest.name}`} onClose={onClose}>
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-blush-50 p-4">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={`Invitation card for ${guest.name}`} className="max-h-[60vh] w-auto rounded-xl shadow-lg" />
        ) : (
          <div className="flex h-72 items-center gap-2 text-sm text-ink-soft">
            <Loader2 className="h-4 w-4 animate-spin" /> Making the card…
          </div>
        )}
      </div>
      <div className="space-y-2 p-4">
        <button type="button" onClick={share} disabled={!blob} className={`${buttonSolid} w-full disabled:opacity-50`}>
          <Share2 className="h-4 w-4" /> Share card
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => blob && downloadBlob(blob, fileName(guest))}
            disabled={!blob}
            className={`${buttonOutline} disabled:opacity-50`}
          >
            <Download className="h-4 w-4 text-blush-500" /> Download
          </button>
          <a {...waLink(guest, true, onSent)} className={buttonOutline}>
            <Send className="h-4 w-4 text-green-600" /> Send link
          </a>
        </div>
        {note && <p className="pt-1 text-center text-xs text-ink-soft">{note}</p>}
      </div>
    </Modal>
  );
};

/* ---------- Edit a guest ---------- */

const EditDialog: React.FC<{ guest: Guest; saving: boolean; onSave: (g: Guest) => void; onClose: () => void }> = ({
  guest,
  saving,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(guest.name);
  const [phone, setPhone] = useState(guest.phone);

  return (
    <Modal label={`Edit ${guest.name}`} onClose={onClose}>
      <form
        className="space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onSave({ ...guest, name: name.trim(), phone: phone.trim() });
        }}
      >
        <h2 className="font-script text-3xl text-ink">Edit guest</h2>
        <label className="block text-xs tracking-wider text-ink-soft">
          Guest name
          <input required autoFocus value={name} onChange={(e) => setName(e.target.value)} className={`${field} mt-1.5`} />
        </label>
        <label className="block text-xs tracking-wider text-ink-soft">
          WhatsApp
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="077 123 4567" inputMode="tel" className={`${field} mt-1.5`} />
        </label>
        {name.trim() !== guest.name && guest.sentAt && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">
            Changing the name changes the link. Resend it so {name.trim() || 'the guest'} gets the new one.
          </p>
        )}
        <button type="submit" disabled={saving} className={`${buttonSolid} w-full disabled:opacity-60`}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save
        </button>
      </form>
    </Modal>
  );
};

/* ---------- Page ---------- */

export function GuestManager({
  user,
  initialGuests,
  storageError,
}: {
  user: string;
  initialGuests: Guest[];
  storageError: string;
}) {
  const [guests, setGuests] = useState(initialGuests);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState(storageError);
  const host = useSyncExternalStore(noSubscribe, () => window.location.host, () => '');
  const oldRaw = useSyncExternalStore(subscribeOld, readOldRaw, () => '[]');
  const oldGuests = useMemo(() => parseOld(oldRaw), [oldRaw]);

  // Saves a change on the server, then shows the saved list. Returns false if it failed.
  const run = async (key: string, change: () => Promise<Guest[]>) => {
    setBusy(key);
    setError('');
    try {
      setGuests(await change());
      return true;
    } catch {
      setError(SAVE_ERROR);
      return false;
    } finally {
      setBusy(null);
    }
  };

  // Show changes made on another phone or computer when coming back to this page
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') loadGuests().then(setGuests).catch(() => {});
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [copied, setCopied] = useState<string | null>(null);
  const [card, setCard] = useState<{ guest: Guest; blob: Blob | null } | null>(null);
  const [editing, setEditing] = useState<Guest | null>(null);
  const [removing, setRemoving] = useState<Guest | null>(null);
  const artRef = useRef<HTMLDivElement>(null);

  const sentCount = guests.filter((g) => g.sentAt).length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guests
      .map((g, i) => ({ g, no: guests.length - i }))
      .filter(({ g }) => inFilter[filter](g))
      .filter(({ g }) => !q || g.name.toLowerCase().includes(q) || g.phone.replace(/\D/g, '').includes(q.replace(/\D/g, '') || '\0'));
  }, [guests, query, filter]);

  const markSent = (g: Guest) => run(g.id, () => markGuestSent(g.id));
  const markNotSent = (g: Guest) => run(g.id, () => markGuestNotSent(g.id));

  const add = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const send = submitter?.value === 'send';
    setBusy(send ? 'add-send' : 'add');
    setError('');
    try {
      const saved = await addGuest({ name: trimmed, phone, send });
      setGuests(saved.guests);
      setName('');
      setPhone('');
      if (send) openWhatsApp(saved.guest);
    } catch {
      setError(SAVE_ERROR);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (g: Guest) => {
    if (await run(g.id, () => removeGuest(g.id))) setRemoving(null);
  };

  const moveOldList = async () => {
    if (await run('import', () => importGuests(oldGuests))) clearOld();
  };

  const copy = async (g: Guest) => {
    try {
      await navigator.clipboard.writeText(linkFor(g));
      setCopied(g.id);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      prompt('Copy this link:', linkFor(g));
    }
  };

  const showCard = async (g: Guest) => {
    setCard({ guest: g, blob: null });
    try {
      const blob = await drawInviteCard({
        guestName: g.name,
        art: artRef.current?.querySelector('svg') ?? null,
      });
      setCard((c) => (c?.guest.id === g.id ? { guest: g, blob } : c));
    } catch {
      alert('Sorry, the card could not be made in this browser.');
      setCard(null);
    }
  };

  const download = () => {
    const rows = [
      ['Name', 'Phone', 'Link', 'Added by', 'Sent', 'Sent by', 'Reply', 'Wishes', 'Replied', 'Replied as'],
      ...guests.map((g) => [
        typedText(g.name),
        g.phone,
        linkFor(g),
        g.addedBy ?? '',
        g.sentAt ? new Date(g.sentAt).toISOString() : '',
        g.sentBy ?? '',
        g.reply ? (g.reply.attending ? 'Coming' : 'Not coming') : '',
        typedText(g.reply?.message ?? ''),
        g.reply ? new Date(g.reply.at).toISOString() : '',
        typedText(g.reply?.name ?? ''),
      ]),
    ];
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
    downloadBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), 'guest-list.csv');
  };

  // Load a list saved earlier with "Download list"
  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const [first, ...lines] = (await file.text()).replace(/^﻿/, '').split(/\r?\n/);
    const cells = (line: string) =>
      [...line.matchAll(/"((?:[^"]|"")*)"|([^,]+)/g)].map((m) => (m[1] ?? m[2] ?? '').replace(/""/g, '"').replace(/^'(?=[=+\-@])/, ''));
    const header = cells(first ?? '');
    const loaded: Partial<Guest>[] = lines
      .map(cells)
      .filter((c) => c[0]?.trim())
      .map((c) => {
        // Older lists had a "Guests" column after the name
        const old = /guests/i.test(header[1] ?? '');
        const [phone, , addedBy, sent, sentBy, reply, message, replied, repliedAs] = old ? c.slice(2) : c.slice(1);
        const sentAt = sent ? Date.parse(sent) : NaN;
        return {
          name: c[0].trim(),
          phone: phone ?? '',
          addedBy: addedBy || undefined,
          sentAt: Number.isFinite(sentAt) ? sentAt : undefined,
          sentBy: sentBy || undefined,
          reply: reply ? { attending: reply === 'Coming', message, name: repliedAs, at: Date.parse(replied) || Date.now() } : undefined,
        };
      });
    // Names already on the list are skipped
    await run('import', () => importGuests(loaded));
  };

  // The guest's link with a Copy button (shown short, copied in full)
  const linkBox = (g: Guest) => (
    <div className="flex items-center gap-2">
      <input
        readOnly
        value={`${host}${decodeURI(guestPath(g.name))}`}
        title={`${host}${decodeURI(guestPath(g.name))}`}
        onFocus={(e) => e.target.select()}
        aria-label={`Invitation link for ${g.name}`}
        className="w-full min-w-0 flex-1 truncate rounded-lg border border-blush-200 bg-blush-50 px-3 py-2 text-xs text-ink outline-none focus:border-blush-400"
      />
      <button type="button" onClick={() => copy(g)} className={iconBtn} aria-label={`Copy link for ${g.name}`} title="Copy link">
        {copied === g.id ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4 text-blush-500" />}
      </button>
    </div>
  );

  const sendButton = (g: Guest) => {
    const saving = busy === g.id;
    const SendIcon = saving ? Loader2 : g.sentAt ? RotateCcw : Send;
    return (
      <a
        {...waLink(g, !!host, () => markSent(g))}
        aria-busy={saving}
        className={`${waBtn} bg-linear-to-r ${
          g.sentAt ? 'from-blush-400 to-blush-600 shadow-blush-200' : 'from-green-500 to-green-600 shadow-green-200'
        } ${saving ? 'pointer-events-none opacity-70' : ''}`}
        title={g.sentAt ? 'Send the link again on WhatsApp' : 'Send the link on WhatsApp'}
      >
        <SendIcon className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} /> {g.sentAt ? 'Resend' : 'Send'}
      </a>
    );
  };

  const tools = (g: Guest) => (
    <div className="flex gap-1.5">
      <button type="button" onClick={() => showCard(g)} className={iconBtn} aria-label={`Invitation card for ${g.name}`} title="Card picture">
        <ImageIcon className="h-4 w-4 text-blush-500" />
      </button>
      <a href={guestPath(g.name)} target="_blank" rel="noreferrer" className={iconBtn} aria-label={`Preview invitation for ${g.name}`} title="Preview">
        <Eye className="h-4 w-4" />
      </a>
      <button type="button" onClick={() => setEditing(g)} className={iconBtn} aria-label={`Edit ${g.name}`} title="Edit">
        <Pencil className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => setRemoving(g)} className={iconBtn} aria-label={`Remove ${g.name}`} title="Remove">
        <Trash2 className="h-4 w-4 text-blush-600" />
      </button>
    </div>
  );

  const statusInfo = (g: Guest) => (
    <div className="space-y-0.5">
      <StatusPill g={g} />
      {g.sentAt && (
        <p className="text-[11px] text-ink-soft">
          {shortDate(g.sentAt)}
          {g.sentBy && <> · {g.sentBy}</>}
        </p>
      )}
      <button
        type="button"
        disabled={busy === g.id}
        onClick={() => (g.sentAt ? markNotSent(g) : markSent(g))}
        className="cursor-pointer text-[11px] text-blush-500 underline-offset-2 hover:underline"
      >
        {g.sentAt ? 'Mark not sent' : 'Mark as sent'}
      </button>
    </div>
  );

  const count = (id: Filter) => guests.filter(inFilter[id]).length;
  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'todo', label: 'To send' },
    { id: 'sent', label: 'Sent' },
    { id: 'yes', label: 'Coming' },
    { id: 'no', label: 'Not coming' },
    { id: 'waiting', label: 'No reply' },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden bg-linear-to-b from-blush-100 via-white to-blush-50 px-4 py-10">
      <FallingHearts className="absolute" />

      {/* Drawing used inside the card picture */}
      <div ref={artRef} className="hidden" aria-hidden="true">
        <CoupleArt />
      </div>

      <div className="relative z-40 mx-auto max-w-6xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 rounded-full border border-blush-200 bg-white/80 py-1 pl-1 pr-4 text-sm text-ink shadow-sm backdrop-blur">
            <Avatar name={user} />
            Hi, <span className="font-medium">{user}</span>
            <Heart className="h-3.5 w-3.5 fill-blush-400 text-blush-400" />
          </p>
          <form action={logout}>
            <button type="submit" className={`${buttonOutline} px-4! py-2! text-xs!`}>
              <LogOut className="h-4 w-4 text-blush-500" /> Log out
            </button>
          </form>
        </div>

        <header className="mt-6 text-center">
          <div className="soft-float mx-auto h-28 w-24">
            <CoupleArt />
          </div>
          <p className="mt-2 text-[11px] uppercase tracking-[0.35em] text-blush-500">Our guest list</p>
          <h1 className="mt-1 font-script text-5xl text-ink sm:text-6xl">
            {wedding.bride.name} & {wedding.groom.name}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-ink-soft">
            Type a name, then send their personal invitation on WhatsApp. You can resend it anytime.
          </p>
        </header>

        {error && (
          <p role="alert" className="mx-auto mt-6 max-w-xl rounded-2xl bg-red-50 px-4 py-3 text-center text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </p>
        )}
        {oldGuests.length > 0 && !storageError && (
          <div className="mx-auto mt-6 flex max-w-xl flex-col items-center gap-3 rounded-2xl bg-white/90 px-4 py-4 text-center text-sm text-ink ring-1 ring-blush-200 sm:flex-row sm:text-left">
            <Upload className="h-5 w-5 shrink-0 text-blush-500" />
            <p className="flex-1">
              This browser still has <b>{oldGuests.length}</b> {oldGuests.length === 1 ? 'guest' : 'guests'} from the old
              list. Move them to the online list?
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={clearOld} className={`${buttonOutline} px-4! py-2! text-xs!`}>
                No
              </button>
              <button type="button" onClick={moveOldList} disabled={busy === 'import'} className={`${buttonSolid} px-4! py-2! text-xs! disabled:opacity-60`}>
                {busy === 'import' && <Loader2 className="h-4 w-4 animate-spin" />} Move them
              </button>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-3">
          <Stat label="Invitations" value={guests.length} tone="text-ink" />
          <Stat label="Sent" value={sentCount} tone="text-green-600" />
          <Stat label="To send" value={guests.length - sentCount} tone="text-amber-600" />
        </div>
        {guests.length > 0 && (
          <div className="mx-auto mt-3 h-2 max-w-xl overflow-hidden rounded-full bg-blush-200/60" title={`${sentCount} of ${guests.length} sent`}>
            <div
              className="h-full rounded-full bg-linear-to-r from-blush-400 to-green-500 transition-all duration-700"
              style={{ width: `${(sentCount / guests.length) * 100}%` }}
            />
          </div>
        )}

        <div className="mx-auto mt-4 grid max-w-xl grid-cols-3 gap-3">
          <Stat label="Coming" value={count('yes')} tone="text-green-600" />
          <Stat label="Not coming" value={count('no')} tone="text-red-600" />
          <Stat label="No reply" value={count('waiting')} tone="text-ink" />
        </div>

        {/* Add a guest */}
        <form
          onSubmit={add}
          className="mt-8 grid gap-3 rounded-[2rem] border border-blush-200 bg-white/90 p-5 shadow-xl shadow-blush-200/60 backdrop-blur md:grid-cols-[1fr_12rem_auto] md:items-end"
        >
          <label className="block text-xs tracking-wider text-ink-soft">
            Guest name
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bawantha" className={`${field} mt-1.5`} />
          </label>
          <label className="block text-xs tracking-wider text-ink-soft">
            WhatsApp (optional)
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="077 123 4567" inputMode="tel" className={`${field} mt-1.5`} />
          </label>
          <div className="grid grid-cols-2 gap-2 md:flex">
            <button type="submit" value="add" disabled={!!busy} className={`${buttonOutline} h-12.5 px-5! disabled:opacity-60`}>
              {busy === 'add' ? <Loader2 className="h-4 w-4 animate-spin text-blush-500" /> : <UserPlus className="h-4 w-4 text-blush-500" />} Add
            </button>
            <button
              type="submit"
              value="send"
              disabled={!!busy}
              className={`${buttonSolid} h-12.5 bg-linear-to-r! from-green-500 to-green-600 px-5! shadow-green-200!`}
            >
              {busy === 'add-send' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Add & send
            </button>
          </div>
        </form>

        {/* Search, filter, backup */}
        <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blush-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or number"
                aria-label="Search guests"
                className="w-full rounded-full border border-blush-200 bg-white py-2 pl-10 pr-4 text-sm text-ink outline-none focus:border-blush-400 focus:ring-2 focus:ring-blush-100 md:w-52"
              />
            </div>
            <div className="flex flex-wrap gap-1 rounded-3xl border border-blush-200 bg-white p-1 md:rounded-full" role="tablist" aria-label="Show">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`flex-1 cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition ${
                    filter === f.id ? 'bg-blush-500 text-white shadow' : 'text-ink-soft hover:bg-blush-50'
                  }`}
                >
                  {f.label} <span className="opacity-70">{count(f.id)}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <label className={`${buttonOutline} px-4! py-2! text-xs!`}>
              <Upload className="h-4 w-4 text-blush-500" /> Load list
              <input type="file" accept=".csv,text/csv" onChange={upload} className="hidden" />
            </label>
            <button
              type="button"
              onClick={download}
              disabled={!guests.length}
              className={`${buttonOutline} px-4! py-2! text-xs! disabled:opacity-40`}
            >
              <Download className="h-4 w-4 text-blush-500" /> Download list
            </button>
          </div>
        </div>

        {shown.length > 0 ? (
          <>
            {/* Computers and tablets: table */}
            <div className="mt-4 hidden overflow-hidden rounded-3xl border border-blush-200 bg-white/95 shadow-lg shadow-blush-100 lg:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-blush-100/70 text-[11px] uppercase tracking-[0.15em] text-ink-soft">
                  <tr>
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Guest</th>
                    <th className="px-4 py-3 font-medium">Invitation link</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Reply</th>
                    <th className="px-4 py-3 text-right font-medium">Send</th>
                    <th className="px-4 py-3 text-right font-medium">More</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blush-100">
                  {shown.map(({ g, no }) => (
                    <tr key={g.id} className={`transition hover:bg-blush-50/70 ${g.sentAt ? '' : 'bg-amber-50/20'}`}>
                      <td className="px-4 py-3 text-ink-soft">{no}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={g.name} />
                          <div className="min-w-0">
                            <p className="max-w-48 truncate font-serif text-lg leading-tight text-ink">{g.name}</p>
                            <p className="text-[11px] text-ink-soft">
                              {g.phone || 'No number'}
                              {g.addedBy && <> · added by {g.addedBy}</>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="w-52 px-4 py-3">{linkBox(g)}</td>
                      <td className="px-4 py-3">{statusInfo(g)}</td>
                      <td className="max-w-52 px-4 py-3">
                        <ReplyPill g={g} />
                        <ReplyDetails g={g} />
                      </td>
                      <td className="px-4 py-3 text-right">{sendButton(g)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">{tools(g)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones: one card per guest */}
            <ul className="mt-4 space-y-3 lg:hidden">
              {shown.map(({ g, no }) => (
                <li key={g.id} className="rounded-3xl border border-blush-200 bg-white/95 p-4 shadow-md shadow-blush-100">
                  <div className="flex items-start gap-3">
                    <Avatar name={g.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif text-xl leading-tight text-ink">
                        <span className="mr-1.5 text-sm text-ink-soft">{no}.</span>
                        {g.name}
                      </p>
                      <p className="text-xs text-ink-soft">
                        {g.phone || 'No number'}
                        {g.addedBy && <> · added by {g.addedBy}</>}
                      </p>
                    </div>
                    <StatusPill g={g} />
                  </div>
                  <div className="mt-3 rounded-2xl bg-blush-50 px-3 py-2">
                    <ReplyPill g={g} />
                    <ReplyDetails g={g} />
                  </div>
                  <div className="mt-3">{linkBox(g)}</div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    {sendButton(g)}
                    {tools(g)}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-ink-soft">
                    <span>
                      {g.sentAt ? `Sent ${shortDate(g.sentAt)}${g.sentBy ? ` by ${g.sentBy}` : ''}` : g.addedBy ? `Added by ${g.addedBy}` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={busy === g.id}
                      onClick={() => (g.sentAt ? markNotSent(g) : markSent(g))}
                      className="cursor-pointer text-blush-500 hover:underline"
                    >
                      {g.sentAt ? 'Mark not sent' : 'Mark as sent'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="mt-10 rounded-3xl border border-dashed border-blush-300 bg-white/70 px-6 py-12 text-center">
            <Heart className="mx-auto h-8 w-8 fill-blush-200 text-blush-300" />
            <p className="mt-3 text-sm text-ink-soft">
              {guests.length === 0 ? 'No guests yet. Type your first guest’s name above.' : 'No guests match this search.'}
            </p>
          </div>
        )}

        <p className="mt-12 text-center text-xs text-ink-soft">
          Saved online, so you see the same list on every phone and computer. “Download list” keeps a spreadsheet copy.
        </p>
      </div>

      {card && (
        <CardDialog guest={card.guest} blob={card.blob} onClose={() => setCard(null)} onSent={() => markSent(card.guest)} />
      )}
      {removing && (
        <ConfirmRemove guest={removing} saving={busy === removing.id} onConfirm={() => remove(removing)} onClose={() => setRemoving(null)} />
      )}
      {editing && (
        <EditDialog
          guest={editing}
          onClose={() => setEditing(null)}
          saving={busy === editing.id}
          onSave={async (g) => {
            if (await run(g.id, () => editGuest(g.id, { name: g.name, phone: g.phone }))) setEditing(null);
          }}
        />
      )}
    </main>
  );
}
